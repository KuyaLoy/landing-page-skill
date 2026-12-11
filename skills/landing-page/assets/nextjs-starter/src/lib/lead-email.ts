import 'server-only';
import { leadForm, site } from '@/content/site';
import { COLUMNS, STANDARD, channelOf, intentLine, intentScore } from './attribution-fields';
import { isInternal, leadRecord, titleColours, touches, utcTime, type Clean } from './attribution-server';
import type { Lead } from './lead-schema';

// The lead email and the visitor's auto-reply: one branded template (logo header, brand-colour footer strip with
// the agency badge), HTML plus an authored plain-text part, every visitor value escaped. The lead email follows the
// company attribution standard (convert-to-wordpress forms-lead-email.php, 0.16.0 or later): the intent line first,
// the form's rows, then "Where this lead came from" and "What they did", each row only when it has a value.

// Free consumer mail providers (the PHP boilerplate's list): no Reply-To for these, the address goes at the top of
// the body instead (SpamAssassin's FREEMAIL_FORGED_REPLYTO is the largest penalty on a lead email).
const FREEMAIL = new Set([
  'gmail.com', 'googlemail.com', 'hotmail.com', 'hotmail.co.uk', 'outlook.com', 'live.com', 'live.com.au',
  'live.co.uk', 'msn.com', 'aol.com', 'yahoo.com', 'yahoo.com.au', 'yahoo.co.uk', 'ymail.com', 'icloud.com',
  'me.com', 'mac.com', 'proton.me', 'protonmail.com', 'gmx.com', 'gmx.net', 'yandex.com', 'mail.ru', 'zoho.com',
  'fastmail.com', 'tutanota.com', 'hey.com', 'bigpond.com', 'bigpond.net.au', 'optusnet.com.au', 'iinet.net.au',
  'tpg.com.au',
]);

export const isFreemail = (email: string) => FREEMAIL.has(email.slice(email.lastIndexOf('@') + 1).toLowerCase());

/** [label, text, html?]: an empty label is a line on its own; html (already escaped) replaces the text in HTML. */
type Line = [label: string, text: string, html?: string];

const DAY = 864e5;
const esc = (t: string) =>
  t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const absolute = (p: string) => (/^https?:\/\//.test(p) ? p : `${site.url}${p}`);
/** For a header: no line breaks or control characters (nodemailer encodes the rest). */
export const headerSafe = (t: string) => t.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim();
const link = (href: string, text: string) => `<a href="${esc(href)}" style="color:${esc(site.brandColour)};">${esc(text)}</a>`;
const cell = 'border:1px solid #dddddd;padding:10px;vertical-align:top;';

/** A time's parts in the site's time zone (en-US names: "Tue", "Sep", "pm" as the standard's examples). */
function zoned(d: Date): Record<string, string> {
  const format = new Intl.DateTimeFormat('en-US', {
    timeZone: site.timeZone,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  return Object.fromEntries(format.formatToParts(d).map((p) => [p.type, p.value]));
}
const dayMonth = (d: Date) => {
  const p = zoned(d);
  return `${p.day} ${p.month}`;
};
/** The day in the site's time zone, as a count of days, so two dates differ by whole calendar days. */
const calendarDay = (d: Date) => {
  const format = new Intl.DateTimeFormat('en-CA', { timeZone: site.timeZone, year: 'numeric', month: 'numeric', day: 'numeric' });
  const p = Object.fromEntries(format.formatToParts(d).map((x) => [x.type, Number(x.value)]));
  return Date.UTC(p.year, p.month - 1, p.day) / DAY;
};

/** Engaged time in words: "45s", "6m 40s", "1h 5m". */
function duration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  if (s >= 3600) return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
  return s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`;
}

/** "26 Nov (12 days ago)": a date in the site's time zone and how many calendar days before now. */
function daysAgo(t: Date, now: Date): string {
  const days = calendarDay(now) - calendarDay(t);
  return `${dayMonth(t)} (${days === 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`})`;
}

/** "Contact page (Enquiry form) · Tue 9 Dec, 2:14 pm": the page's name, the form's name and the site time. */
function sentFrom(a: Clean, page: string, now: Date): string {
  let name = a.sent_page ?? '';
  if (name === '') {
    let slug = '';
    try {
      slug = new URL(page).pathname.replace(/\/+$/, '').split('/').pop() ?? '';
    } catch {
      slug = '';
    }
    name = slug !== '' ? slug.charAt(0).toUpperCase() + slug.slice(1).replace(/[-_]/g, ' ') : 'Home';
  }
  const form = leadForm.name.trim() === '' || /\bform$/i.test(leadForm.name) ? leadForm.name.trim() : `${leadForm.name.trim()} form`;
  const p = zoned(now);
  const at = `${p.weekday} ${p.day} ${p.month}, ${p.hour}:${p.minute} ${(p.dayPeriod ?? '').toLowerCase()}`;
  return `${name}${/\bpage$/i.test(name) ? '' : ' page'}${form ? ` (${form})` : ''} · ${at}`;
}

/** The two sections' rows. Without the page script's data, "where" says "Not recorded" once and "did" keeps Sent from. */
export function attributionLines(a: Clean, page: string, now = new Date()): { where: Line[]; did: Line[] } {
  const where: Line[] = [];
  const did: Line[] = [];
  if (a.last_seen !== undefined || a.first_seen !== undefined) {
    const { first, last } = touches(a);
    const ch = channelOf(last);
    const landing = last.landing ?? '';
    // A link only on this site's own host: a posted address can name any site, and staff trust their lead email.
    const own = (() => {
      try {
        return isInternal(new URL(landing).hostname, true);
      } catch {
        return false;
      }
    })();
    where.push(
      ['Source', ch.label],
      ['Campaign', last.utm_campaign ?? ''],
      ['Keyword', last.utm_term ?? ''],
      ['Ad', ch.channel.startsWith('Paid') ? (last.utm_content ?? '') : ''],
      ['Landing page', landing, own ? link(landing, landing) : undefined],
      ['Referral URL', last.referrer ?? ''],
    );
    const firstTime = utcTime(first.time);
    if (firstTime && first.time !== last.time) {
      where.push(['First visit', `${daysAgo(firstTime, now)} via ${channelOf(first).label}`]);
    }
    const visits = Math.max(1, Number(a.visits ?? 1));
    const pages = Number(a.pages_viewed ?? 0);
    const summary = [`${visits} ${visits === 1 ? 'visit' : 'visits'}`];
    if (a.engaged_seconds !== undefined) summary.push(`${duration(Number(a.engaged_seconds))} engaged`);
    if (pages) summary.push(`${pages} ${pages === 1 ? 'page' : 'pages'}`);
    const path = a.page_path ? a.page_path.split(' → ') : [];
    const more = Math.max(pages, path.length) - 6;
    did.push(
      ['', summary.join(' · ')],
      ['Path', path.length ? path.slice(0, 6).join(' → ') + (more > 0 ? ` +${more} more` : '') : ''],
      ['Device', a.device ? a.device.charAt(0).toUpperCase() + a.device.slice(1) : ''],
      ['Clicked', a.clicks ?? ''],
    );
  } else {
    where.push(['', "Not recorded (the visitor's browser did not run the page script)."]);
  }
  did.push(['Sent from', sentFrom(a, page, now)]);
  const before = (a.previous_enquiries ?? '').split(', ').map(utcTime).filter((d): d is Date => d !== null);
  did.push([before.length > 1 ? 'Previous enquiries' : 'Previous enquiry', before.map(dayMonth).join(', ')]);
  const filled = (rows: Line[]) => rows.filter((r) => r[1] !== '');
  return { where: filled(where), did: filled(did) };
}

const SECTIONS = ['Where this lead came from', 'What they did'] as const;

/** The two sections: a title row in the brand colour (black or white text, whichever reads) over label rows. */
function sectionsHtml(lines: { where: Line[]; did: Line[] }): string {
  const [bg, ink] = titleColours(site.brandColour);
  const rows = [lines.where, lines.did]
    .map(
      (section, i) =>
        `<tr><td colspan="2" style="${cell}background-color:${bg};border-color:${bg};color:${ink};font-weight:bold;">` +
        `${SECTIONS[i]}</td></tr>` +
        section
          .map(([label, text, html]) =>
            label === ''
              ? `<tr><td colspan="2" style="${cell}font-weight:bold;">${html ?? esc(text)}</td></tr>`
              : `<tr><td width="35%" style="${cell}background-color:#fafafa;font-weight:bold;">${esc(label)}:</td>` +
                `<td style="${cell}word-break:break-word;">${html ?? esc(text)}</td></tr>`,
          )
          .join(''),
    )
    .join('');
  return `<table role="presentation" width="100%" style="border-collapse:collapse;width:100%;font-size:14px;margin-top:16px;">${rows}</table>`;
}

function sectionsText(lines: { where: Line[]; did: Line[] }): string[] {
  return [lines.where, lines.did].flatMap((section, i) => [
    ...(i ? [''] : []),
    `— ${SECTIONS[i]} —`,
    ...section.map(([label, text]) => (label ? `${label}: ${text}` : text)),
  ]);
}

function shell(title: string, preheader: string, body: string): string {
  const [brand, ink] = titleColours(site.brandColour);
  const badge = site.agencyBadge.hide
    ? ''
    : `<a href="${esc(site.agencyBadge.href)}" style="display:inline-block;margin-top:10px;">` +
      `<img src="${esc(absolute(site.agencyBadge.emailImage))}" width="120" height="24" ` +
      `alt="${esc(site.agencyBadge.alt)}" style="display:block;border:0;"></a>`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background-color:#f4f4f4;">
<div style="display:none;max-height:0;overflow:hidden;">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f4;">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background-color:#ffffff;font-family:Arial,Helvetica,sans-serif;color:#333333;">
<tr><td align="center" style="padding:24px;border-bottom:4px solid ${brand};">
<img src="${esc(absolute(site.emailLogo))}" width="180" alt="${esc(site.name)}" style="display:block;border:0;max-width:180px;height:auto;"></td></tr>
<tr><td style="padding:24px;font-size:15px;line-height:1.5;">${body}</td></tr>
<tr><td align="center" style="padding:16px 24px;background-color:${brand};color:${ink};font-size:12px;line-height:1.4;">
${esc(site.name)}${badge ? `<br>${badge}` : ''}</td></tr>
</table></td></tr></table></body></html>`;
}

function detailRows(rows: Array<[string, string]>): string {
  return (
    '<table role="presentation" width="100%" style="border-collapse:collapse;width:100%;font-size:14px;">' +
    rows
      .map(
        ([label, html]) =>
          `<tr><td width="35%" style="${cell}background-color:#fafafa;font-weight:bold;">${esc(label)}</td>` +
          `<td style="${cell}">${html}</td></tr>`,
      )
      .join('') +
    '</table>'
  );
}

/**
 * The email to the client: the intent line, the lead's details, the two attribution sections. The plain-text part
 * ends with the lead record (the eleven standard names, then the columns), for an app that reads the lead email.
 */
export function leadEmail(lead: Lead, info: { attribution: Clean; page: string; message: string; received: Date }) {
  const { attribution: a, page, message, received } = info;
  const freemail = isFreemail(lead.email);
  // A function replacer: "$&" or "$'" in a visitor's name stays text, never a replacement pattern.
  const subject = headerSafe(leadForm.subject.replace('{name}', () => lead.full_name));
  const intent = intentLine(intentScore(a, message));
  const lines = attributionLines(a, page, received);
  const details: Array<[string, string]> = [
    ['Name', esc(lead.full_name)],
    ['Phone', `<a href="tel:${esc(lead.contact_number)}">${esc(lead.contact_number)}</a>`],
    ['Email', `<a href="mailto:${esc(lead.email)}">${esc(lead.email)}</a>`],
    ['Message', lead.notes ? esc(lead.notes).replace(/\r?\n/g, '<br>') : 'none'],
  ];
  const notice = freemail
    ? '<p style="margin:0 0 16px;padding:10px;background-color:#fff8e1;border:1px solid #f0d78c;">' +
      `<strong>Reply to this lead:</strong> <a href="mailto:${esc(lead.email)}">${esc(lead.email)}</a></p>`
    : '';
  const html = shell(
    subject,
    `${intent}: ${lead.full_name} sent an enquiry`,
    `<p style="margin:0 0 16px;padding:10px;border-left:4px solid ${esc(site.brandColour)};background-color:#fafafa;` +
      `font-size:16px;font-weight:bold;">${esc(intent)}</p>` +
      '<h1 style="margin:0 0 16px;font-size:20px;">New enquiry</h1>' +
      notice +
      detailRows(details) +
      sectionsHtml(lines),
  );
  const record = leadRecord(a, page, message);
  const labels = new Map([...STANDARD, ...COLUMNS]);
  const text = [
    intent,
    '',
    'New enquiry',
    '========================================',
    '',
    ...(freemail ? [`Reply to this lead: ${lead.email}`, ''] : []),
    `Name: ${lead.full_name}`,
    `Phone: ${lead.contact_number}`,
    `Email: ${lead.email}`,
    `Message: ${lead.notes || 'none'}`,
    '',
    ...sectionsText(lines),
    '',
    '— Lead record —',
    ...Object.entries(record).map(([name, value]) => `${labels.get(name)}: ${value}`),
    '',
    '--',
    site.name,
  ].join('\n');
  return { subject, html, text, replyTo: freemail ? undefined : lead.email };
}

/** A link setting as a full web address: a path on this site gets the site's address; '' when it is neither. */
function webAddress(value: string): string {
  const v = value.trim();
  const url = /^\/(?!\/)/.test(v) ? absolute(v) : v;
  return /^https?:\/\/[^\s]+$/i.test(url) ? url : '';
}

/** A block of links under a bold heading; rows without a label or a web address are left out. */
function linkBlock(head: string, links: ReadonlyArray<{ label: string; link: string }>, max: number) {
  const rows = links
    .slice(0, max)
    .map(({ label, link: href }) => ({ label: label.trim(), href: webAddress(href) }))
    .filter((r) => r.label !== '' && r.href !== '');
  if (!rows.length) return { html: '', text: [] as string[] };
  return {
    html: `<p style="margin:0 0 12px;"><strong>${esc(head)}</strong><br>${rows.map((r) => link(r.href, r.label)).join('<br>')}</p>`,
    text: [head, ...rows.map((r) => `${r.label}: ${r.href}`)],
  };
}

/**
 * The visitor's copy: the same look, a thank-you line, how to reach the business and the value blocks (the rating
 * and reviews link, up to 4 services, up to 2 next steps), each left out when empty. The name is capped at 40
 * characters and never in the subject.
 */
export function autoReplyEmail(lead: Lead) {
  const r = leadForm.autoReply;
  const firstName = Array.from(lead.full_name.split(/\s+/)[0] || lead.full_name).slice(0, 40).join('');
  const subject = headerSafe(r.subject);
  const rating = r.rating.trim();
  const reviews = webAddress(r.reviewsLink);
  const sep = rating && reviews ? ' · ' : '';
  const blocks = [
    rating || reviews
      ? {
          html: `<p style="margin:0 0 12px;">${esc(rating)}${sep}${reviews ? link(reviews, 'Read our reviews') : ''}</p>`,
          text: [`${rating}${sep}${reviews ? `Read our reviews: ${reviews}` : ''}`],
        }
      : { html: '', text: [] },
    linkBlock('Our services', r.services, 4),
    linkBlock('Next steps', r.nextSteps, 2),
  ].filter((b) => b.html !== '');
  const html = shell(
    subject,
    r.intro,
    `<p style="margin:0 0 12px;">Hi ${esc(firstName)},</p>` +
      `<p style="margin:0 0 12px;">${esc(r.intro)}</p>` +
      `<p style="margin:0 0 12px;">If it is urgent, call us on <a href="${esc(site.phoneHref)}">${esc(site.phone)}</a>` +
      ` or email <a href="mailto:${esc(site.email)}">${esc(site.email)}</a>.</p>` +
      blocks.map((b) => b.html).join('') +
      `<p style="margin:0;">Kind regards,<br>The ${esc(site.name)} team</p>`,
  );
  const text = [
    `Hi ${firstName},`,
    '',
    r.intro,
    '',
    `If it is urgent, call us on ${site.phone} or email ${site.email}.`,
    '',
    ...blocks.flatMap((b) => [...b.text, '']),
    'Kind regards,',
    `The ${site.name} team`,
  ].join('\n');
  return { subject, html, text };
}
