import 'server-only';
import { leadForm, site } from '@/content/site';
import { attributionTableHtml, attributionTableText, titleColours, type Row } from './attribution-server';
import type { Lead } from './lead-schema';

// The lead email and the visitor's auto-reply: one branded template (logo header, brand-colour footer strip with
// the agency badge), HTML plus an authored plain-text part, every visitor value escaped.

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

const esc = (t: string) =>
  t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const absolute = (p: string) => (/^https?:\/\//.test(p) ? p : `${site.url}${p}`);
/** For a header: no line breaks or control characters (nodemailer encodes the rest). */
export const headerSafe = (t: string) => t.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim();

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
  const cell = 'border:1px solid #dddddd;padding:10px;vertical-align:top;';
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

/** The email to the client: the lead's details, where it was sent from, the Lead Attribution table. */
export function leadEmail(lead: Lead, attribution: Row[], page: string, received: Date) {
  const when = new Intl.DateTimeFormat('en-AU', {
    timeZone: site.timeZone,
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(received);
  const freemail = isFreemail(lead.email);
  // A function replacer: "$&" or "$'" in a visitor's name stays text, never a replacement pattern.
  const subject = headerSafe(leadForm.subject.replace('{name}', () => lead.full_name));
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
  const sentFrom = page
    ? `Sent from <a href="${esc(page)}">${esc(page)}</a> on ${esc(when)}.`
    : `Received ${esc(when)}.`;
  const html = shell(
    subject,
    `${lead.full_name} sent an enquiry`,
    '<h1 style="margin:0 0 16px;font-size:20px;">New enquiry</h1>' +
      notice +
      detailRows(details) +
      `<p style="margin:16px 0 0;font-size:12px;color:#666666;">${sentFrom}</p>` +
      attributionTableHtml(attribution, site.brandColour),
  );
  const text = [
    'New enquiry',
    '========================================',
    '',
    ...(freemail ? [`Reply to this lead: ${lead.email}`, ''] : []),
    `Name: ${lead.full_name}`,
    `Phone: ${lead.contact_number}`,
    `Email: ${lead.email}`,
    `Message: ${lead.notes || 'none'}`,
    '',
    page ? `Sent from ${page} on ${when}.` : `Received ${when}.`,
    '',
    attributionTableText(attribution),
    '',
    '--',
    site.name,
  ].join('\n');
  return { subject, html, text, replyTo: freemail ? undefined : lead.email };
}

/** The visitor's copy: the same look, a thank-you line and how to reach the business. */
export function autoReplyEmail(lead: Lead) {
  const firstName = lead.full_name.split(/\s+/)[0] || lead.full_name;
  const subject = headerSafe(leadForm.autoReply.subject);
  const html = shell(
    subject,
    leadForm.autoReply.intro,
    `<p style="margin:0 0 12px;">Hi ${esc(firstName)},</p>` +
      `<p style="margin:0 0 12px;">${esc(leadForm.autoReply.intro)}</p>` +
      `<p style="margin:0 0 12px;">If it is urgent, call us on <a href="${esc(site.phoneHref)}">${esc(site.phone)}</a>` +
      ` or email <a href="mailto:${esc(site.email)}">${esc(site.email)}</a>.</p>` +
      `<p style="margin:0;">Kind regards,<br>The ${esc(site.name)} team</p>`,
  );
  const text = [
    `Hi ${firstName},`,
    '',
    leadForm.autoReply.intro,
    '',
    `If it is urgent, call us on ${site.phone} or email ${site.email}.`,
    '',
    'Kind regards,',
    `The ${site.name} team`,
  ].join('\n');
  return { subject, html, text };
}
