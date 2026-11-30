import 'server-only';

// A per-IP limit on the lead endpoint, in memory: RATE_LIMIT_MAX posts (default 5) per 10 minutes. Each server
// process keeps its own count: enough to stop a bot hammering one form, next to reCAPTCHA and the honeypot.
const WINDOW_MS = 10 * 60 * 1000;
const hits = new Map<string, number[]>();

/** The proxy in front (Apache or LiteSpeed on cPanel, Vercel) appends the real client address last. */
export function clientIp(headers: Headers): string {
  const forwarded = (headers.get('x-forwarded-for') || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return forwarded.at(-1) || headers.get('x-real-ip') || 'unknown';
}

export function overLimit(ip: string, now = Date.now()): boolean {
  const max = Number(process.env.RATE_LIMIT_MAX || 5);
  const recent = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) {
    for (const [key, times] of hits) if (times.every((t) => now - t >= WINDOW_MS)) hits.delete(key);
  }
  return recent.length > max;
}
