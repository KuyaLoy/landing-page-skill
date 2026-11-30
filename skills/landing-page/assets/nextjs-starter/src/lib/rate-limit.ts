import 'server-only';

// Per-IP limits on the lead endpoint, in memory, with the PHP landing boilerplate's names and defaults: every post
// counts toward FORM_RATE_ATTEMPTS (30) and every sent lead toward FORM_RATE_LIMIT (5), per FORM_RATE_WINDOW seconds
// (600). A visitor fixing typos is never locked out; a bot hammering one form is. Each server process keeps its own
// counts. Best effort next to reCAPTCHA and the honeypot: an unknown address is never limited (it would put every
// visitor in one bucket), and where the host does not set X-Forwarded-For itself a bot can choose its own key.

const attempts = new Map<string, number[]>();
const sends = new Map<string, number[]>();

const num = (name: string, fallback: number) => {
  const n = Number(process.env[name]);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};
const windowMs = () => num('FORM_RATE_WINDOW', 600) * 1000;

/** The proxy in front (Apache or LiteSpeed on cPanel, Vercel) appends the real client address last. */
export function clientIp(headers: Headers): string {
  const forwarded = (headers.get('x-forwarded-for') || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return forwarded.at(-1) || headers.get('x-real-ip') || '';
}

function recent(store: Map<string, number[]>, ip: string, now: number): number[] {
  const kept = (store.get(ip) || []).filter((t) => now - t < windowMs());
  store.set(ip, kept);
  if (store.size > 5000) {
    for (const [key, times] of store) if (times.every((t) => now - t >= windowMs())) store.delete(key);
  }
  return kept;
}

/** Counts this post; true when the address is over FORM_RATE_ATTEMPTS in the window. */
export function tooManyAttempts(ip: string, now = Date.now()): boolean {
  if (!ip) return false;
  const list = recent(attempts, ip, now);
  list.push(now);
  return list.length > num('FORM_RATE_ATTEMPTS', 30);
}

/** True when the address already sent FORM_RATE_LIMIT leads in the window. */
export function tooManySends(ip: string, now = Date.now()): boolean {
  return !!ip && recent(sends, ip, now).length >= num('FORM_RATE_LIMIT', 5);
}

/** Records a sent lead. */
export function countSend(ip: string, now = Date.now()): void {
  if (ip) recent(sends, ip, now).push(now);
}
