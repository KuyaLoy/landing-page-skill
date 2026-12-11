import 'server-only';

// Form attribution on the server: a port of convert-to-wordpress's includes/forms-attribution.php (the checks),
// forms-lead-source.php (the eleven values, dates in the site's time zone) and forms-lead-record.php (the lead
// record), 0.16.0 or later. The browser posts one field, "attribution" (JSON, attribution.ts); only that field is
// read, so a forged plain field (utm_source, lead_source, intent_score...) never counts. Reporting only: nothing here
// decides anything about a lead.

import { attribution as config, site } from '@/content/site';
import { COLUMNS, STANDARD, TOUCH, attributionFieldLimits, channelOf, hostIs, intentScore } from './attribution-fields';

/** Checked attribution values (only the non-empty ones). */
export type Clean = Record<string, string>;
type Touch = Record<string, string>;

const cap = (s: string, max: number) => Array.from(s).slice(0, max).join('');
const bare = (host: string) => host.toLowerCase().replace(/^www\./, '');
const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return '';
  }
};

/** Like WordPress sanitize_text_field: no tags, no octets, no line breaks or control characters, trimmed. */
function sanitizeText(value: string): string {
  return value
    .replace(/<[^>]*>?/g, '')
    .replace(/%[a-f0-9]{2}/gi, '')
    .replace(/[\r\n\t ]+/g, ' ')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim();
}

/** This site's own host (www or not); with ownOnly false, the referral exclusions count too. */
export function isInternal(host: string, ownOnly = false): boolean {
  if (host !== '' && bare(host) === bare(hostOf(site.url))) return true;
  return !ownOnly && hostIs(host.toLowerCase(), config.referralExclusions);
}

/**
 * An address as attribution keeps it: http or https, host, port, path (just "/" when it holds an email address) and
 * (with query) the query without personal values (a parameter named for a person's details or holding an "@"; the
 * ad platforms' ids are kept). Never the fragment. '' when it is not a web address.
 */
export function cleanUrl(url: string, query = false): string {
  let u: URL;
  try {
    u = new URL(url.trim());
  } catch {
    return '';
  }
  if (!['http:', 'https:'].includes(u.protocol) || !u.hostname) return '';
  const decode = (s: string) => {
    try {
      return decodeURIComponent(s.replace(/\+/g, ' '));
    } catch {
      return s; // malformed escape: judged as it is
    }
  };
  const keep = (query && u.search.length > 1 ? u.search.slice(1).split('&') : []).filter((pair) => {
    const [key, value = ''] = pair.split(/=(.*)/s).map(decode);
    const safe = /^(gad_|hsa_|gclid|gbraid|wbraid|fbclid|msclkid|ttclid|li_fat_id)/i.test(key);
    const personal = !safe && /e-?mail|phone|mobile|^tel$|name|surname|address|street|post_?code|zip|dob|birth|user|pass|token/i.test(key);
    return key !== '' && !personal && !value.includes('@');
  });
  const path = decode(u.pathname).includes('@') ? '/' : u.pathname || '/';
  return `${u.protocol}//${u.host}${path}${keep.length ? `?${keep.join('&')}` : ''}`;
}

/** One attribution value, checked by its name; '' when it is not valid. */
function checkValue(name: string, value: unknown): string {
  if (name === 'page_path' || name === 'previous_enquiries' || name === 'clicks') {
    const split = name === 'page_path' ? /\s*→\s*/u : /\s*,\s*/;
    const raw = Array.isArray(value) ? value : typeof value === 'string' ? value.split(split) : [];
    const items = raw.filter((v) => typeof v === 'string' || typeof v === 'number').map(String).filter(Boolean);
    if (name === 'previous_enquiries') return items.filter((v) => /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(v)).slice(-5).join(', ');
    const sep = name === 'clicks' ? ',' : '→'; // the list's own separator never inside an item
    const max = name === 'clicks' ? 40 : 60;
    const kept = items.map((n) => cap(sanitizeText(n.split(sep).join('-')), max)).filter((n) => n !== '' && !n.includes('@'));
    return name === 'clicks' ? [...new Set(kept)].slice(-10).join(', ') : kept.slice(-20).join(' → ');
  }
  const v = typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '';
  if (v === '') return '';
  if (name.endsWith('landing_page')) return cleanUrl(v, true);
  if (name.endsWith('referrer')) {
    const url = cleanUrl(v);
    return url !== '' && !isInternal(hostOf(url)) ? url : '';
  }
  if (name.endsWith('_seen')) return /^\d{4}-\d{2}-\d{2}( \d{2}:\d{2})?$/.test(v) ? v : '';
  if (name === 'visits' || name === 'engaged_seconds' || name === 'pages_viewed') {
    return /^\d+$/.test(v) ? String(Math.min(Number(v), Number('9'.repeat(attributionFieldLimits()[name])))) : '';
  }
  if (name === 'device') return ['mobile', 'tablet', 'desktop'].includes(v) ? v : '';
  const text = sanitizeText(v);
  return text.includes('@') ? '' : text;
}

/** The posted "attribution" field as an object; {} when it is missing or not JSON (no script ran). */
export function parseAttribution(json: string): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(json);
    return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/**
 * Only the allow-listed names, checked and capped. Without JavaScript nothing is posted, so the form page's own
 * address (the Referer) still gives the campaign tags and click ids it was opened with.
 */
export function cleanAttribution(values: Record<string, unknown>, referer = ''): Clean {
  const clean: Clean = {};
  const add = (name: string, value: unknown, max: number) => {
    const v = cap(checkValue(name, value), max);
    if (v !== '') clean[name] = v;
  };
  for (const [name, max] of Object.entries(attributionFieldLimits())) add(name, values[name], max);
  const hasTouch = () => TOUCH.some((name) => name in clean);
  if (referer !== '' && !hasTouch()) {
    let query: URLSearchParams;
    try {
      query = new URL(referer).searchParams;
    } catch {
      query = new URLSearchParams();
    }
    for (const name of TOUCH) add(name, query.get(name) ?? '', 200);
    if (hasTouch()) {
      add('landing_page', clean.landing_page ?? referer, 1000);
      clean.last_seen ??= new Date().toISOString().slice(0, 16).replace('T', ' ');
    }
  }
  return clean;
}

/** The page the form was sent from: the server's own record (the Referer), so it shows without JavaScript too. */
export function formPage(referer: string | null): string {
  return referer ? cleanUrl(referer, true) : '';
}

/** The visitor's message, for the intent score: the first of the messageFields setting the form posted. */
export function attributionMessage(posted: Record<string, string>): string {
  return config.messageFields.map((name) => (posted[name] ?? '').trim()).find(Boolean) ?? '';
}

/**
 * The two touches: { first, last }, each with utm_*, the click ids, referrer, landing and time; last is the first
 * when there is no later one. Empty without script data.
 */
export function touches(a: Clean): { first: Touch; last: Touch } {
  const first: Touch = {};
  const last: Touch = {};
  for (const name of TOUCH) {
    if (a[name] !== undefined) last[name] = a[name];
    if (a[`first_${name.replace('utm_', '')}`] !== undefined) first[name] = a[`first_${name.replace('utm_', '')}`];
  }
  for (const [key, name] of [['referrer', 'referrer'], ['landing', 'landing_page'], ['time', 'seen']]) {
    const lastName = key === 'time' ? 'last_seen' : name;
    if (a[lastName] !== undefined) last[key] = a[lastName];
    if (a[`first_${name}`] !== undefined) first[key] = a[`first_${name}`];
  }
  return { first, last: a.last_seen !== undefined ? last : first };
}

/** A UTC "YYYY-MM-DD HH:MM" (or a date alone) as a Date; null when it is not one. */
export function utcTime(stamp: string | undefined): Date | null {
  const m = /^(\d{4}-\d{2}-\d{2})( \d{2}:\d{2})?$/.exec(stamp ?? '');
  const d = m ? new Date(`${m[1]}T${(m[2] ?? ' 00:00').trim()}:00Z`) : null;
  return d && !Number.isNaN(d.getTime()) ? d : null;
}

/** A time's date as YYYY-MM-DD in the site's time zone. */
function localDate(stamp: string | undefined): string {
  const d = utcTime(stamp);
  const format = { timeZone: site.timeZone, year: 'numeric', month: '2-digit', day: '2-digit' } as const;
  return d ? new Intl.DateTimeFormat('en-CA', format).format(d) : '';
}

/**
 * The lead record: the eleven standard values ("none" when empty; Lead Source and First Touch Source the channel
 * label, "Not recorded" without script data; Google Ads Campaign ID gad_campaignid, else utm_id, else a numeric
 * utm_campaign), then the columns (channel, platform, intent score, the journey). Every value spreadsheet-safe.
 */
export function leadRecord(a: Clean, page: string, message: string): Record<string, string> {
  const { first, last } = touches(a);
  const has = (t: Touch) => Object.keys(t).length > 0;
  const seen = a.last_seen !== undefined || a.first_seen !== undefined;
  const ch = channelOf(last);
  const values: Record<string, string> = {
    ...a,
    lead_source: has(last) ? ch.label : 'Not recorded',
    google_ads_campaign_id: last.gad_campaignid ?? last.utm_id ?? (/^\d+$/.test(last.utm_campaign ?? '') ? last.utm_campaign : ''),
    google_click_id: last.gclid ?? '',
    landing_page: last.landing ?? '',
    referrer: last.referrer ?? '',
    lead_source_date: localDate(last.time),
    form_submitted_from: page,
    first_touch_source: has(first) ? channelOf(first).label : '',
    first_visit_date: localDate(first.time),
    first_touch_landing_page: first.landing ?? '',
    first_touch_referrer: first.referrer ?? '',
    lead_channel: seen ? ch.channel : '',
    lead_platform: seen ? ch.platform : '',
    intent_score: String(intentScore(a, message)),
  };
  const record: Record<string, string> = {};
  for (const [name] of STANDARD) record[name] = csvSafe(values[name].trim() || 'none');
  for (const [name] of COLUMNS) record[name] = csvSafe(values[name] ?? '');
  return record;
}

/** A leading = + - @ tab or return would run as a formula when a CSV export is opened: it gets an apostrophe. */
export function csvSafe(value: string): string {
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
}

/** The title row's colours: the brand colour with black (#1a1a1a) or white text, whichever contrasts more. */
export function titleColours(brand: string): [string, string] {
  let hex = brand.trim().replace(/^#/, '');
  if (hex.length === 3) hex = hex.replace(/(.)/g, '$1$1');
  if (!/^[0-9a-f]{6}$/i.test(hex)) return ['#28292D', '#ffffff'];
  let lum = 0;
  [0.2126, 0.7152, 0.0722].forEach((weight, i) => {
    const c = parseInt(hex.slice(i * 2, i * 2 + 2), 16) / 255;
    lum += weight * (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  });
  const dark = (lum + 0.05) / (0.0103 + 0.05); // #1a1a1a's luminance is 0.0103
  const light = 1.05 / (lum + 0.05);
  return [`#${hex.toLowerCase()}`, dark >= light ? '#1a1a1a' : '#ffffff'];
}
