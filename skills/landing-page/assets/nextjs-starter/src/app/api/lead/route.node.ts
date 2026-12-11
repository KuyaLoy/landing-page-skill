import { NextResponse, type NextRequest } from 'next/server';
import { leadForm, site } from '@/content/site';
import { attributionMessage, cleanAttribution, formPage, parseAttribution } from '@/lib/attribution-server';
import { autoReplyEmail, leadEmail } from '@/lib/lead-email';
import { fieldErrors, leadSchema } from '@/lib/lead-schema';
import { mailReady, sendMail } from '@/lib/mail';
import { clientIp, countSend, tooManyAttempts, tooManySends } from '@/lib/rate-limit';
import { verifyRecaptcha } from '@/lib/recaptcha';

// The lead form's endpoint (Node only: named route.node.ts so a static export leaves it out; there the form posts
// to the PHP landing boilerplate's handler, which answers the same way: the same JSON shape and codes). The
// enhanced form asks for JSON; a plain post (no JavaScript) gets a 303 to the thank-you page or to /form-error/.

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_BYTES = 64 * 1024;
const CALL_US = `Please try again, or call us on ${site.phone}.`;

type Code = 'invalid' | 'rate_limited' | 'verify_failed' | 'not_configured' | 'send_failed' | 'server_error';
type Reply =
  | { ok: true; redirect: string }
  | { ok: false; code: Code; message: string; errors?: Record<string, string> };

function reply(request: NextRequest, status: number, body: Reply): NextResponse {
  if ((request.headers.get('accept') || '').includes('application/json')) {
    return NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
  }
  // A relative Location: right behind any proxy, whatever host name the app itself sees.
  const location = body.ok ? site.thankYouPath : '/form-error/';
  return new NextResponse(null, { status: 303, headers: { Location: location, 'Cache-Control': 'no-store' } });
}

/** The posted form, read with a size cap (a chunked post has no Content-Length to check first). */
async function readForm(request: NextRequest): Promise<FormData | 'too_large' | 'bad'> {
  if (Number(request.headers.get('content-length') || 0) > MAX_BYTES) return 'too_large';
  if (!request.body) return 'bad';
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BYTES) {
      await reader.cancel();
      return 'too_large';
    }
    chunks.push(value);
  }
  const type = request.headers.get('content-type') || '';
  try {
    return await new Response(new Blob(chunks as BlobPart[]), { headers: { 'content-type': type } }).formData();
  } catch {
    return 'bad';
  }
}

const text = (value: FormDataEntryValue | null) => (typeof value === 'string' ? value : '');

export async function POST(request: NextRequest) {
  try {
    return await handle(request);
  } catch (error) {
    // Anything unexpected still answers in the contract's shape (JSON, or the no-JavaScript 303).
    console.error(`lead: ${error instanceof Error ? error.message : 'unknown error'}`);
    return reply(request, 500, { ok: false, code: 'server_error', message: `Sorry, your enquiry could not be sent. ${CALL_US}` });
  }
}

async function handle(request: NextRequest): Promise<NextResponse> {
  const ip = clientIp(request.headers);
  if (tooManyAttempts(ip)) {
    return reply(request, 429, { ok: false, code: 'rate_limited', message: `Too many attempts. ${CALL_US}` });
  }
  const form = await readForm(request);
  if (form === 'too_large') return reply(request, 413, { ok: false, code: 'invalid', message: CALL_US });
  if (form === 'bad') return reply(request, 400, { ok: false, code: 'invalid', message: CALL_US });

  // Honeypot: a bot filled the hidden field. It sees the normal success; no email is sent.
  if (text(form.get('honeypot')).trim() !== '') {
    return reply(request, 200, { ok: true, redirect: site.thankYouPath });
  }

  const human = await verifyRecaptcha(text(form.get('token')), ip);
  if (human.reason === 'not_configured') {
    console.error('lead: RECAPTCHA_SECRET_KEY is empty on live, so every lead is refused until it is set');
    return reply(request, 500, { ok: false, code: 'not_configured', message: `This form is not set up yet. ${CALL_US}` });
  }
  if (!human.ok) {
    console.warn(`lead: reCAPTCHA ${human.reason}`);
    return reply(request, 400, {
      ok: false,
      code: 'verify_failed',
      message: `We could not confirm the form was sent by a person. ${CALL_US}`,
    });
  }

  const parsed = leadSchema.safeParse({
    full_name: text(form.get('full_name')),
    contact_number: text(form.get('contact_number')),
    email: text(form.get('email')),
    notes: text(form.get('notes')),
  });
  if (!parsed.success) {
    return reply(request, 422, {
      ok: false,
      code: 'invalid',
      message: 'Please check the highlighted fields.',
      errors: fieldErrors(parsed.error),
    });
  }

  const to = process.env.FORM_ADMIN_EMAIL || '';
  if (!to || !mailReady()) {
    console.error('lead: the form is not configured (FORM_ADMIN_EMAIL and SMTP_HOST are needed on live)');
    return reply(request, 500, { ok: false, code: 'not_configured', message: `This form is not set up yet. ${CALL_US}` });
  }
  if (tooManySends(ip)) {
    return reply(request, 429, { ok: false, code: 'rate_limited', message: `Too many enquiries sent. ${CALL_US}` });
  }

  const page = formPage(request.headers.get('referer'));
  const posted: Record<string, string> = {};
  form.forEach((value, key) => {
    if (typeof value === 'string') posted[key] = value;
  });
  // Attribution: only the one "attribution" field (JSON) counts; a plain field of the same name is never read.
  const attribution = cleanAttribution(parseAttribution(posted.attribution ?? ''), page);
  const domain = new URL(site.url).hostname.replace(/^www\./, '');
  const from = {
    name: process.env.SMTP_FROM_NAME || site.name,
    address: process.env.SMTP_FROM_EMAIL || `no-reply@${domain}`,
  };

  try {
    const lead = leadEmail(parsed.data, { attribution, page, message: attributionMessage(posted), received: new Date() });
    await sendMail(
      {
        to,
        cc: process.env.FORM_CC_EMAIL,
        bcc: process.env.FORM_BCC_EMAIL,
        replyTo: lead.replyTo,
        subject: lead.subject,
        html: lead.html,
        text: lead.text,
      },
      from,
    );
  } catch (error) {
    console.error(`lead: sending failed: ${error instanceof Error ? error.message : 'unknown error'}`);
    return reply(request, 502, { ok: false, code: 'send_failed', message: `Sorry, your enquiry could not be sent. ${CALL_US}` });
  }
  countSend(ip);

  if (leadForm.autoReply.on) {
    try {
      const auto = autoReplyEmail(parsed.data);
      await sendMail({ to: parsed.data.email, replyTo: to.split(',')[0]?.trim(), ...auto }, from);
    } catch (error) {
      // The lead is already with the client: a failed auto-reply is logged, never shown to the visitor.
      console.error(`lead: auto-reply failed: ${error instanceof Error ? error.message : 'unknown error'}`);
    }
  }

  return reply(request, 200, { ok: true, redirect: site.thankYouPath });
}
