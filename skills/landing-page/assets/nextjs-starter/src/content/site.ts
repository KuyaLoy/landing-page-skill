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
    alt: 'Website by Example Agency',
    hide: false, // true only with the task's recorded note that the client asked for it
  },
  thankYouPath: '/thankyou/',
} as const;

export const leadForm = {
  name: 'Enquiry', // form_name in the generate_lead event
  subject: 'New enquiry from {name}',
  phonePattern: /^0[23478]\d{8}$/,
  phoneError: 'Please enter a valid Australian phone number (10 digits, starting 0).',
  autoReply: {
    on: true,
    subject: 'Thanks for your enquiry',
    intro: 'Thanks for getting in touch. We have your details and will be in touch shortly.',
  },
};
