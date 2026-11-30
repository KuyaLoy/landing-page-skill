import 'server-only';

// Form attribution on the server: a port of convert-to-wordpress's includes/forms-attribution.php (cleaning) and
// includes/forms-lead-source.php (the eleven fields, the source in words, the email table), 0.12.0 or later.
// Reporting only: never used to decide anything about a lead.

import { EXTRAS, STANDARD, TOUCH, attributionFieldLimits } from './attribution-fields';

type Clean = Record<string, string>;
type Visit = Record<string, string>;
export type Row = [label: string, value: string];

const chars = (s: string) => Array.from(s);
const cap = (s: string, max: number) => chars(s).slice(0, max).join('');

/** Like WordPress sanitize_text_field: no tags, no octets, no line breaks or control characters, trimmed. */
function sanitizeText(value: string): string {
  return value
    .replace(/<[^>]*>?/g, '')
    .replace(/%[a-f0-9]{2}/gi, '')
    .replace(/[\r\n\t ]+/g, ' ')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim();
}

/** http(s) only: scheme, host, port and path; with query, the query without any pair whose value holds an "@". */
export function cleanUrl(url: string, query = false): string {
  let u: URL;
  try {
    u = new URL(url.trim());
  } catch {
    return '';
  }
  if (!['http:', 'https:'].includes(u.protocol) || !u.hostname) return '';
  const keep: string[] = [];
  if (query && u.search.length > 1) {
    for (const pair of u.search.slice(1).split('&')) {
      let decoded = pair;
      try {
        decoded = decodeURIComponent(pair.replace(/\+/g, ' '));
      } catch {
        // malformed escape: judged as it is
      }
      if (pair !== '' && !decoded.includes('@')) keep.push(pair);
    }
  }
  return `${u.protocol}//${u.host}${u.pathname || '/'}${keep.length ? `?${keep.join('&')}` : ''}`;
}

/**
 * Only the 30 attribution names, strings, cleaned and capped; anything else is dropped. Without JavaScript the
 * form page's own address (the Referer) still gives its campaign tags and click ids.
 */
export function cleanAttribution(posted: Record<string, unknown>, referer = ''): Clean {
  const clean: Clean = {};
  for (const [name, max] of Object.entries(attributionFieldLimits())) {
    const raw = posted[name];
    let value = typeof raw === 'string' ? raw.trim() : '';
    if (value === '') continue;
    if (name.endsWith('landing_page') || name.endsWith('referrer')) {
      value = cleanUrl(value, name.endsWith('landing_page'));
    } else if (name.endsWith('_seen')) {
      value = /^\d{4}-\d{2}-\d{2}( \d{2}:\d{2})?$/.test(value) ? value : ''; // UTC
    } else {
      value = sanitizeText(value);
    }
    value = cap(value, max);
    if (value !== '') clean[name] = value;
  }
  const hasTouch = () => TOUCH.some((name) => name in clean);
  if (referer !== '' && !hasTouch()) {
    let query: URLSearchParams | null = null;
    try {
      query = new URL(referer).searchParams;
    } catch {
      query = null;
    }
    for (const name of TOUCH) {
      const value = query ? sanitizeText(query.get(name) ?? '') : '';
      if (value !== '') clean[name] = cap(value, 200);
    }
    if (hasTouch() && !('landing_page' in clean)) {
      const landing = cleanUrl(referer, true);
      if (landing !== '') clean.landing_page = landing;
    }
  }
  return clean;
}

/** The page the form was sent from: the server's own record (the Referer), so it shows without JavaScript too. */
export function formPage(referer: string | null): string {
  return referer ? cleanUrl(referer, true) : '';
}

function visits(a: Clean): { first: Visit; last: Visit } {
  const first: Visit = {};
  const last: Visit = {};
  for (const name of TOUCH) {
    const short = name.replace('utm_', '');
    if (a[name] !== undefined) last[name] = a[name];
    if (a[`first_${short}`] !== undefined) first[name] = a[`first_${short}`];
  }
  const map: Array<[string, string]> = [
    ['referrer', 'referrer'],
    ['landing', 'landing_page'],
    ['time', 'seen'],
  ];
  for (const [key, name] of map) {
    const lastName = key === 'time' ? 'last_seen' : name;
    if (a[lastName] !== undefined) last[key] = a[lastName];
    if (a[`first_${name}`] !== undefined) first[key] = a[`first_${name}`];
  }
  return { first, last };
}

const isEmpty = (v: Visit) => Object.keys(v).length === 0;

/** The visit in words: Google Ads, Microsoft Ads, "source / medium", Facebook / Instagram, search, a link, Direct. */
export function sourceInWords(visit: Visit): string {
  if (['gclid', 'gbraid', 'wbraid', 'gad_campaignid'].some((name) => visit[name])) return 'Google Ads';
  if (visit.msclkid) return 'Microsoft Ads';
  if (visit.utm_source) return visit.utm_source + (visit.utm_medium ? ` / ${visit.utm_medium}` : '');
  if (visit.fbclid) return 'Facebook / Instagram';
  if (visit.referrer) {
    let host = '';
    try {
      host = new URL(visit.referrer).hostname.toLowerCase();
    } catch {
      host = '';
    }
    const engines: Array<[string, string]> = [
      ['google.', 'Google search'],
      ['bing.', 'Bing search'],
      ['yahoo.', 'Yahoo search'],
      ['duckduckgo.', 'DuckDuckGo search'],
    ];
    for (const [needle, label] of engines) if (host.includes(needle)) return label;
    return `${host !== '' ? host.replace(/^www\./, '') : 'Another website'} (link)`;
  }
  return 'Direct';
}

/** A UTC "YYYY-MM-DD HH:MM" (or a date alone) as YYYY-MM-DD in the site's time zone. */
function localDate(stamp: string | undefined, timeZone: string): string {
  const s = stamp ?? '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(s)) return '';
  const d = new Date(`${s.replace(' ', 'T')}:00Z`);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

/** The eleven standard values, "none" for an empty one. */
export function attributionValues(a: Clean, page: string, timeZone: string): Record<string, string> {
  const v = visits(a);
  const first = v.first;
  const last = isEmpty(v.last) ? first : v.last;
  let campaign = last.gad_campaignid ?? last.utm_id ?? '';
  if (campaign === '' && /^\d+$/.test(last.utm_campaign ?? '')) campaign = last.utm_campaign;
  const values: Record<string, string> = {
    lead_source: !isEmpty(last) ? sourceInWords(last) : 'Not recorded',
    google_ads_campaign_id: campaign,
    google_click_id: last.gclid ?? '',
    landing_page: last.landing ?? '',
    referrer: last.referrer ?? '',
    lead_source_date: localDate(last.time, timeZone),
    form_submitted_from: page,
    first_touch_source: !isEmpty(first) ? sourceInWords(first) : '',
    first_visit_date: localDate(first.time, timeZone),
    first_touch_landing_page: first.landing ?? '',
    first_touch_referrer: first.referrer ?? '',
  };
  for (const key of Object.keys(values)) if (values[key].trim() === '') values[key] = 'none';
  return values;
}

/** The extra rows: present values only; the first visit's only when they differ from the latest touch's. */
function extraRows(a: Clean): Row[] {
  const withoutPages = { ...a };
  delete withoutPages.landing_page;
  delete withoutPages.referrer;
  const v = visits(withoutPages);
  const last = isEmpty(v.last) ? v.first : v.last;
  const rows: Row[] = [];
  const firstRows: Row[] = [];
  for (const [name, label] of EXTRAS) {
    if (last[name] !== undefined && !['gclid', 'gad_campaignid'].includes(name)) rows.push([label, last[name]]);
    if (v.first[name] !== undefined && last[name] !== v.first[name]) {
      firstRows.push([`First Touch ${label}`, v.first[name]]);
    }
  }
  return [...rows, ...firstRows];
}

/** The eleven rows in order, then the extra rows. */
export function attributionRows(a: Clean, page: string, timeZone: string): Row[] {
  const values = attributionValues(a, page, timeZone);
  return [...STANDARD.map(([name, label]): Row => [label, values[name] || 'none']), ...extraRows(a)];
}

const esc = (t: string) =>
  t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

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

/** The lead email's Lead Attribution table (HTML), every value escaped. */
export function attributionTableHtml(rows: Row[], brand: string): string {
  const cell = 'border:1px solid #dddddd;text-align:left;padding:8px 10px;vertical-align:top;';
  const body = rows
    .map(
      ([label, value]) =>
        `<tr><td style="${cell}width:38%;background-color:#fafafa;font-weight:bold;">${esc(label)}</td>` +
        `<td style="${cell}word-break:break-all;">${esc(value)}</td></tr>`,
    )
    .join('');
  const [bg, ink] = titleColours(brand);
  return (
    '<table role="presentation" width="100%" style="font-family:Arial,Helvetica,sans-serif;font-size:13px;' +
    'line-height:1.4;color:#333333;border-collapse:collapse;width:100%;margin-top:16px;"><tbody>' +
    `<tr><td style="${cell}background-color:${bg};border-color:${bg};color:${ink};" colspan="2">` +
    '<b>Lead Attribution</b></td></tr>' +
    body +
    '</tbody></table>'
  );
}

/** The plain-text form: "Label: value" lines under "Lead Attribution". */
export function attributionTableText(rows: Row[]): string {
  return ['Lead Attribution', ...rows.map(([label, value]) => `${label}: ${value}`)].join('\n');
}
