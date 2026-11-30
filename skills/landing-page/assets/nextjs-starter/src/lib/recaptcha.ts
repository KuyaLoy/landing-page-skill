import 'server-only';

// reCAPTCHA v3 on the server. Required on live, as the PHP landing boilerplate's handler: in production without
// RECAPTCHA_SECRET_KEY every lead is refused (not_configured), so a missing secret shows at the first live test lead
// instead of letting every bot through. Off locally (next dev) and in tests (MAIL_DRY_RUN=1). A failure to reach
// Google fails closed: the visitor is asked to call instead.
export type Verdict = { ok: boolean; reason: 'off' | 'not_configured' | 'missing' | 'failed' | 'score' | 'action' | 'unreachable' | 'passed' };

export async function verifyRecaptcha(token: string, ip: string): Promise<Verdict> {
  const secret = process.env.RECAPTCHA_SECRET_KEY;
  if (!secret) {
    const live = process.env.NODE_ENV === 'production' && process.env.MAIL_DRY_RUN !== '1';
    return live ? { ok: false, reason: 'not_configured' } : { ok: true, reason: 'off' };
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
