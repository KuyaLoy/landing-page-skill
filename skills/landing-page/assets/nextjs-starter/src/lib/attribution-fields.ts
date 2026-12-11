// The company attribution standard (convert-to-wordpress references/forms-email.md > Where the lead came from,
// 0.16.0 or later): the names the browser posts inside its one "attribution" field, the lead record's names and
// labels, and the rules the browser (generate_lead) and the server (the lead email) share: the channel and the
// intent score. Settings: `attribution` in src/content/site.ts.

import { attribution as config } from '@/content/site';

/** Campaign tags, ad click ids and gad_campaignid (the Google Ads campaign): one visit's "touch". */
export const TOUCH = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'utm_id',
  'gclid',
  'gbraid',
  'wbraid',
  'msclkid',
  'fbclid',
  'ttclid',
  'li_fat_id',
  'gad_campaignid',
] as const;

/** The eleven fields every lead record carries, in this order (a CRM or app mapped to them keeps working). */
export const STANDARD: ReadonlyArray<readonly [string, string]> = [
  ['lead_source', 'Lead Source'],
  ['google_ads_campaign_id', 'Google Ads Campaign ID'],
  ['google_click_id', 'Google Click ID'],
  ['landing_page', 'Landing Page'],
  ['referrer', 'Referrer'],
  ['lead_source_date', 'Lead Source Date'],
  ['form_submitted_from', 'Form Submitted From'],
  ['first_touch_source', 'First Touch Source'],
  ['first_visit_date', 'First Visit Date'],
  ['first_touch_landing_page', 'First Touch Landing Page'],
  ['first_touch_referrer', 'First Touch Referrer'],
];

/** The lead record's columns after the eleven: the channel, platform, intent score and the journey. */
export const COLUMNS: ReadonlyArray<readonly [string, string]> = [
  ['lead_channel', 'Lead Channel'],
  ['lead_platform', 'Lead Platform'],
  ['intent_score', 'Intent Score'],
  ['visits', 'Visits'],
  ['engaged_seconds', 'Engaged Seconds'],
  ['pages_viewed', 'Pages Viewed'],
  ['page_path', 'Page Path'],
  ['device', 'Device'],
  ['previous_enquiries', 'Previous Enquiries'],
];

/**
 * The names inside the "attribution" field, with the server's length cap for each. The latest touch (else the
 * first): utm_*, the click ids, landing_page, referrer, last_seen; the first touch: first_source ...
 * first_gad_campaignid, first_landing_page, first_referrer, first_seen (UTC "YYYY-MM-DD HH:MM"); the journey.
 */
export function attributionFieldLimits(): Record<string, number> {
  const limits: Record<string, number> = {};
  for (const name of TOUCH) limits[name] = 200;
  Object.assign(limits, { landing_page: 1000, referrer: 500, last_seen: 16 });
  for (const name of TOUCH) limits[`first_${name.replace('utm_', '')}`] = 200;
  return Object.assign(limits, {
    first_landing_page: 1000,
    first_referrer: 500,
    first_seen: 16,
    visits: 5,
    engaged_seconds: 7,
    pages_viewed: 6,
    page_path: 1400,
    device: 7,
    sent_page: 60,
    previous_enquiries: 100,
    clicks: 450,
  });
}

/** A host is one of these, or a subdomain of one; "google.*" is google.<any country ending>, with or without www. */
export function hostIs(host: string, sites: readonly string[]): boolean {
  return sites.some((site) => {
    const s = site.toLowerCase();
    const base = s.slice(0, -2).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const any = s.endsWith('.*') && new RegExp(`^(www\\.)?${base}\\.[a-z.]+$`).test(host);
    return host !== '' && (any || host === s || host.endsWith(`.${s}`));
  });
}

type Touch = Record<string, unknown>;
const filled = (v: unknown) => v !== undefined && v !== null && String(v) !== '';

/**
 * The channel rules, checked in order, first match wins: 1 Paid Search, 2 Paid Social, 3 Email, 4 AI Assistant,
 * 5 Organic Search, 6 Organic Social (the referrer's host), 7 Other campaign (any other UTM), 8 Referral, 9 Direct.
 * The platform: the click id's ad platform, the assistant's name, or the other campaign's utm_source.
 */
export function channelOf(t: Touch): { channel: string; platform: string; label: string } {
  const medium = String(t.utm_medium ?? '').toLowerCase().replace(/[- ]/g, '_');
  let host = '';
  try {
    host = filled(t.referrer) ? new URL(String(t.referrer)).hostname.toLowerCase() : '';
  } catch {
    host = ''; // not an address: no referrer
  }
  const click = (ids: string[]) => {
    const id = ids.find((k) => filled(t[k]));
    return id === undefined ? null : (config.platforms[id] ?? '');
  };
  const ai = Object.keys(config.aiHosts).find((site) => hostIs(host, [site]));
  const search = click(['gclid', 'gbraid', 'wbraid', 'msclkid']);
  const social = click(['fbclid', 'ttclid', 'li_fat_id']);
  const rules: Array<[string, boolean, string]> = [
    ['Paid Search', search !== null || medium === 'cpc' || medium === 'ppc', search ?? ''],
    ['Paid Social', social !== null || medium === 'paid_social', social ?? ''],
    ['Email', medium === 'email', ''],
    ['AI Assistant', ai !== undefined, ai ? config.aiHosts[ai] : ''],
    ['Organic Search', hostIs(host, config.searchHosts), ''],
    ['Organic Social', hostIs(host, config.socialHosts), ''],
    ['Other campaign', Object.keys(t).some((k) => k.startsWith('utm_') && filled(t[k])), String(t.utm_source ?? '')],
    ['Referral', host !== '', ''],
    ['Direct', true, ''],
  ];
  const [channel, , platform] = rules.find((r) => r[1]) as [string, boolean, string];
  return { channel, platform, label: channel + (platform !== '' ? ` (${platform})` : '') };
}

/**
 * The intent score, 0 to 100: engaged time (2 to 5 minutes, over 5), pages viewed (3 to 5, 6 or more), the visit
 * (2nd, 3rd or later) and the message (over 100 characters; one of the words, any case), capped at 100.
 */
export function intentScore(a: Touch, message: string): number {
  const w = (k: string) => config.weights[k] ?? 0;
  const n = (k: string, empty: number) => (filled(a[k]) ? Number(a[k]) || 0 : empty);
  const engaged = n('engaged_seconds', 0);
  const pages = n('pages_viewed', 0);
  const visits = n('visits', 1);
  const text = message.toLowerCase();
  let score = engaged > 300 ? w('engaged_over_5_min') : engaged >= 120 ? w('engaged_2_5_min') : 0;
  score += pages >= 6 ? w('pages_6_plus') : pages >= 3 ? w('pages_3_5') : 0;
  score += visits >= 3 ? w('visit_3_plus') : visits === 2 ? w('visit_2') : 0;
  score += Array.from(message).length > 100 ? w('message_over_100') : 0;
  score += config.words.some((word) => word !== '' && text.includes(word.toLowerCase())) ? w('message_timing_budget') : 0;
  return Math.max(0, Math.min(100, score));
}

/** The lead email's header line: "HOT LEAD · Intent 45/100" (the label of the highest threshold reached). */
export function intentLine(score: number): string {
  const label = [...config.labels].sort((x, y) => y[0] - x[0]).find(([min]) => score >= min);
  return `${label ? `${label[1]} · ` : ''}Intent ${score}/100`;
}
