import 'server-only';

// reCAPTCHA v3 on the server. Off while RECAPTCHA_SECRET_KEY is empty: fine locally; on live the spam check is then
// off, so the server logs it once and the live check fails a page without a site key (scripts/live_check.py). A
// failure to reach Google fails closed: the visitor is asked to call instead.
let warned = false;

export async function verifyRecaptcha(token: string, ip: string): Promise<{ ok: boolean; reason: string }> {
  const secret = process.env.RECAPTCHA_SECRET_KEY;
  if (!secret) {
    if (process.env.NODE_ENV === 'production' && process.env.MAIL_DRY_RUN !== '1' && !warned) {
      warned = true;
      console.error('lead: RECAPTCHA_SECRET_KEY is empty, so the form has no spam check');
    }
    return { ok: true, reason: 'off' };
  }
  if (!token) return { ok: false, reason: 'missing' };
  try {
    const res = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret, response: token, remoteip: ip }),
      signal: AbortSignal.timeout(10_000),
    });
    const data = (await res.json()) as { success?: boolean; score?: number; action?: string };
    const min = Number(process.env.RECAPTCHA_MIN_SCORE || 0.5);
    if (!data.success) return { ok: false, reason: 'failed' };
    if (typeof data.score === 'number' && data.score < min) return { ok: false, reason: 'score' };
    if (data.action && data.action !== 'lead') return { ok: false, reason: 'action' };
    return { ok: true, reason: 'passed' };
  } catch {
    return { ok: false, reason: 'unreachable' };
  }
}
