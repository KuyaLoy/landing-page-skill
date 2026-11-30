import 'server-only';

// reCAPTCHA v3 on the server. Off while RECAPTCHA_SECRET_KEY is empty (local work); the self-check fails a live
// build without it. A failure to reach Google fails closed: the visitor is asked to call instead.
export async function verifyRecaptcha(token: string, ip: string): Promise<{ ok: boolean; reason: string }> {
  const secret = process.env.RECAPTCHA_SECRET_KEY;
  if (!secret) return { ok: true, reason: 'off' };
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
