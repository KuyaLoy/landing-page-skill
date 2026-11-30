import { NextResponse, type NextRequest } from 'next/server';
import { leadForm, site } from '@/content/site';
import { attributionRows, cleanAttribution, formPage } from '@/lib/attribution-server';
import { autoReplyEmail, leadEmail } from '@/lib/lead-email';
import { fieldErrors, leadSchema } from '@/lib/lead-schema';
import { mailReady, sendMail } from '@/lib/mail';
import { clientIp, overLimit } from '@/lib/rate-limit';
import { verifyRecaptcha } from '@/lib/recaptcha';

// The lead form's endpoint (Node only: named route.node.ts so a static export leaves it out; there the form posts
// to the PHP mail handler, which answers the same way). The enhanced form asks for JSON; a plain post (no
// JavaScript) gets a 303 to the thank-you page or to /form-error/.

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_BYTES = 64 * 1024;
const CALL_US = `Please try again, or call us on ${site.phone}.`;

type Reply =
  | { ok: true; redirect: string }
  | { ok: false; message: string; errors?: Record<string, string> };

function reply(request: NextRequest, status: number, body: Reply): NextResponse {
  if ((request.headers.get('accept') || '').includes('application/json')) {
    return NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
  }
  // A relative Location: right behind any proxy, whatever host name the app itself sees.
  const location = body.ok ? site.thankYouPath : '/form-error/';
  return new NextResponse(null, { status: 303, headers: { Location: location, 'Cache-Control': 'no-store' } });
}

const text = (value: FormDataEntryValue | null) => (typeof value === 'string' ? value : '');

export async function POST(request: NextRequest) {
  if (Number(request.headers.get('content-length') || 0) > MAX_BYTES) {
    return reply(request, 413, { ok: false, message: CALL_US });
  }
  const ip = clientIp(request.headers);
  if (overLimit(ip)) {
    return reply(request, 429, { ok: false, message: `Too many attempts. ${CALL_US}` });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return reply(request, 400, { ok: false, message: CALL_US });
  }

  // Honeypot: a bot filled the hidden field. It sees the normal success; no email is sent.
  if (text(form.get('honeypot')).trim() !== '') {
    return reply(request, 200, { ok: true, redirect: site.thankYouPath });
  }

  const human = await verifyRecaptcha(text(form.get('token')), ip);
  if (!human.ok) {
    console.warn(`lead: reCAPTCHA ${human.reason}`);
    return reply(request, 400, { ok: false, message: `We could not confirm the form was sent by a person. ${CALL_US}` });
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
      message: 'Please check the highlighted fields.',
      errors: fieldErrors(parsed.error),
    });
  }

  const to = process.env.FORM_ADMIN_EMAIL || '';
  if (!to || !mailReady()) {
    console.error('lead: the form is not configured (FORM_ADMIN_EMAIL and SMTP_HOST are needed on live)');
    return reply(request, 500, { ok: false, message: `This form is not set up yet. ${CALL_US}` });
  }

  const referer = request.headers.get('referer');
  const page = formPage(referer);
  const posted: Record<string, string> = {};
  form.forEach((value, key) => {
    if (typeof value === 'string') posted[key] = value;
  });
  const rows = attributionRows(cleanAttribution(posted, page), page, site.timeZone);
  const domain = new URL(site.url).hostname.replace(/^www\./, '');
  const from = {
    name: process.env.SMTP_FROM_NAME || site.name,
    address: process.env.SMTP_FROM_EMAIL || `no-reply@${domain}`,
  };

  try {
    const lead = leadEmail(parsed.data, rows, page, new Date());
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
    return reply(request, 502, { ok: false, message: `Sorry, your enquiry could not be sent. ${CALL_US}` });
  }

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
