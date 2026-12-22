// One place for the brand, the contact details and the form's copy. Placeholders only: the build fills them from
// the task, and the agency badge from the developer's profile (`branding`).

/** SITE_TIMEZONE when it is a real IANA zone; a wrong value falls back to UTC, as the PHP boilerplate does. */
function timeZone(value: string | undefined, fallback: string): string {
  if (!value) return fallback;
  try {
    new Intl.DateTimeFormat('en', { timeZone: value });
    return value;
  } catch {
    return 'UTC';
  }
}

export const site = {
  name: 'Example Business',
  url: (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.example.com').replace(/\/+$/, ''),
  locale: 'en_AU',
  lang: 'en-AU',
  timeZone: timeZone(process.env.SITE_TIMEZONE, 'Australia/Sydney'), // server side only (the lead email's dates)
  phone: '02 0000 0000',
  phoneHref: 'tel:+61200000000',
  email: 'hello@example.com',
  brandColour: '#0f766e',
  emailLogo: '/images/email-logo.png',
  agencyBadge: {
    image: '/images/agency-badge.svg',
    emailImage: '/images/agency-badge@2x.png',
    href: 'https://www.example.com/',
    alt: 'Empowered by Example Agency',
    hide: false, // true only with the task's recorded note that the client asked for it
  },
  thankYouPath: '/thankyou/',
} as const;

// Global values (src/lib/tokens.ts): content and SEO text write {name}, never the typed value, so one change here
// shows everywhere. Built-ins come from `site` above: {phone}, {tel}, {email}, {year}; a custom value with one of
// those names is ignored. Names: lowercase a-z, 0-9 and _.
export const values: Record<string, string> = {
  // price_day_pass: '$25',
};

export const leadForm = {
  name: 'Enquiry', // form_name in the generate_lead event
  subject: 'New enquiry from {name}',
  phonePattern: /^0[23478]\d{8}$/,
  phoneError: 'Please enter a valid Australian phone number (10 digits, starting 0).',
  autoReply: {
    on: true,
    subject: 'Thanks for your enquiry', // never the visitor's name
    intro: 'Thanks for getting in touch. We have your details and will be in touch shortly.',
    // Value blocks, each left out while empty. Links: https addresses or paths on this site.
    rating: '', // plain text, e.g. 'Rated 4.9 on Google' (no widget or review count: an email runs no script)
    reviewsLink: '', // "Read our reviews" links here
    services: [] as Array<{ label: string; link: string }>, // up to 4
    nextSteps: [] as Array<{ label: string; link: string }>, // up to 2, e.g. a guide or the FAQ page
  },
};

// The company attribution standard's settings (convert-to-wordpress kitwp_attribution_config()), used by the browser
// (attribution.ts) and the server (attribution-server.ts, lead-email.ts) alike. Change a value here, never there.
export const attribution = {
  days: 90, // each touch is kept this many days from its own time; 0 = this visit only
  consent: 'auto' as 'auto' | 'banner' | 'none', // auto: Google Consent Mode; banner: window.kitwpConsent(true | false)
  pageNames: {} as Record<string, string>, // path => name on the Path line, e.g. '/our-prices-2025/': 'Pricing'
  referralExclusions: [] as string[], // hosts never counted as a referral (a booking or payment site)
  clickNames: {
    phone: 'Phone',
    email: 'Email',
    directions: 'Directions',
    booking: 'Booking',
    sign_up: 'Sign up',
    app_download: 'App download',
  } as Record<string, string>,
  platforms: {
    gclid: 'Google Ads',
    gbraid: 'Google Ads',
    wbraid: 'Google Ads',
    msclkid: 'Microsoft Ads',
    fbclid: 'Meta',
    ttclid: 'TikTok Ads',
    li_fat_id: 'LinkedIn Ads',
  } as Record<string, string>,
  aiHosts: {
    'chatgpt.com': 'ChatGPT',
    'perplexity.ai': 'Perplexity',
    'gemini.google.com': 'Gemini',
    'copilot.microsoft.com': 'Copilot',
    'claude.ai': 'Claude',
  } as Record<string, string>,
  searchHosts: ['google.*', 'bing.com', 'duckduckgo.com', 'yahoo.com'],
  socialHosts: ['facebook.com', 'instagram.com', 'linkedin.com', 'lnkd.in', 'tiktok.com', 'x.com', 't.co', 'twitter.com',
    'youtube.com', 'youtu.be'],
  weights: {
    engaged_2_5_min: 10,
    engaged_over_5_min: 20,
    pages_3_5: 5,
    pages_6_plus: 10,
    visit_2: 10,
    visit_3_plus: 15,
    message_over_100: 10,
    message_timing_budget: 10,
  } as Record<string, number>,
  words: ['this week', 'ASAP', '$', 'quote', 'price'],
  labels: [[40, 'HOT LEAD'], [20, 'WARM LEAD'], [0, 'NEW LEAD']] as Array<[number, string]>, // lowest score => label
  messageFields: ['notes'], // the form's message, for the intent score
};
