// The company attribution standard (convert-to-wordpress references/forms-email.md > Where the lead came from,
// 0.12.0 or later): the posted names, labels and order. Shared by the browser and the server.

/** Campaign tags, ad click ids and gad_campaignid: one visit's "touch". */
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
  'fbclid',
  'msclkid',
  'gad_campaignid',
] as const;

/** The eleven fields every lead carries, in this order. */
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

/** Extra rows, shown only when present (the first visit's only when they differ from the latest touch's). */
export const EXTRAS: ReadonlyArray<readonly [string, string]> = [
  ['utm_source', 'UTM Source'],
  ['utm_medium', 'UTM Medium'],
  ['utm_campaign', 'UTM Campaign'],
  ['utm_term', 'UTM Term'],
  ['utm_content', 'UTM Content'],
  ['utm_id', 'UTM ID'],
  ['gad_campaignid', 'Google Ads Campaign ID'],
  ['gclid', 'Google Click ID'],
  ['gbraid', 'Google gbraid'],
  ['wbraid', 'Google wbraid'],
  ['fbclid', 'Facebook Click ID'],
  ['msclkid', 'Microsoft Click ID'],
];

/** The 30 hidden field names the browser posts, with the server's length cap for each. */
export function attributionFieldLimits(): Record<string, number> {
  const limits: Record<string, number> = {};
  for (const name of TOUCH) limits[name] = 200;
  Object.assign(limits, { landing_page: 1000, referrer: 500, last_seen: 16 });
  for (const name of TOUCH) limits[`first_${name.replace('utm_', '')}`] = 200;
  return Object.assign(limits, { first_landing_page: 1000, first_referrer: 500, first_seen: 16 });
}
