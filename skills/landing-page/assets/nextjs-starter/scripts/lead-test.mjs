// The lead form end to end, against the built site (`npm run build` first) with emails written to .mail-dry-run/:
// JSON and plain posts, the honeypot, validation, the rate limit, attribution (the one "attribution" field, UTM from
// the Referer without it, the nine channel rules, forged and hostile values), the lead email's intent line and two
// sections, the lead record, the auto-reply's value blocks, the thank-you page's noindex and the security headers.
//   node scripts/lead-test.mjs                after `npm run build` (next start)
//   node scripts/lead-test.mjs standalone     after `npm run build:standalone` (.next/standalone/server.js)
// Exit 0 = every check passed.
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import vm from 'node:vm';

const standalone = process.argv[2] === 'standalone';
const PORT = Number(process.env.LEAD_TEST_PORT || 3210);
let BASE = `http://localhost:${PORT}`; // each server below gets its own port
// The standalone server changes into its own folder, so its dry-run mail lands there.
const DRY = standalone ? '.next/standalone/.mail-dry-run' : '.mail-dry-run';
const WHERE = ['Source', 'Campaign', 'Keyword', 'Ad', 'Landing page', 'Referral URL', 'First visit'];
const DID = ['', 'Path', 'Device', 'Clicked', 'Sent from', 'Previous enquiry'];
const LONG = 'Hi, could you send me a quote for replacing the hot water system? We would like it done soon, any day suits.';
// What the browser posts in its one "attribution" field (attribution.ts), every row filled.
const FULL = {
  utm_source: 'google', utm_medium: 'cpc', utm_campaign: 'Acme-Generic', utm_term: 'blocked drain', utm_content: 'Banner-A',
  gclid: 'TEST', landing_page: 'https://example.com/offer/?utm_source=google&utm_medium=cpc&gclid=TEST',
  referrer: 'https://www.google.com/', last_seen: '2026-11-29 22:30', first_referrer: 'https://www.bing.com/',
  first_landing_page: 'https://www.example.com/', first_seen: '2026-11-26 01:00', visits: 3, engaged_seconds: 400,
  pages_viewed: 8, page_path: ['Home', 'Services', 'Pricing', 'About', 'Reviews', 'Blocked drains', 'Pricing', 'Contact'],
  device: 'mobile', sent_page: 'Contact', clicks: ['Phone'], previous_enquiries: ['2026-12-02 01:00'],
};

let failed = 0;
const check = (ok, name, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${!ok && detail ? `: ${detail}` : ''}`);
  if (!ok) failed += 1;
};

function request(method, path, { body = '', headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(`${BASE}${path}`, { method, headers }, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data }));
    });
    req.on('error', reject);
    req.end(body);
  });
}

const form = (fields) => new URLSearchParams(fields).toString();
const post = (fields, { json = true, ip, referer } = {}) =>
  request('POST', '/api/lead/', {
    body: form(fields),
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      ...(json ? { Accept: 'application/json' } : {}),
      ...(ip ? { 'X-Forwarded-For': ip } : {}),
      ...(referer ? { Referer: referer } : {}),
    },
  });

const mails = () =>
  existsSync(DRY)
    ? readdirSync(DRY)
        .filter((f) => f.endsWith('.json'))
        .sort()
        .map((f) => JSON.parse(readFileSync(`${DRY}/${f}`, 'utf8')))
    : [];
const valid = { full_name: 'Jane Example', contact_number: '0400 000 000', email: 'jane@example.com', notes: 'Hi' };

async function waitForServer(child) {
  for (let i = 0; i < 60; i += 1) {
    if (child.exitCode !== null) throw new Error(`the server stopped: run \`npm run ${standalone ? 'build:standalone' : 'build'}\` first`);
    try {
      const res = await request('GET', '/');
      if (res.status === 200) return;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('the server did not answer within 30 seconds');
}

// Runs one set of checks against a fresh server with its own environment.
async function withServer(extra, port, run) {
  BASE = `http://localhost:${port}`;
  const args = standalone
    ? ['.next/standalone/server.js']
    : [createRequire(import.meta.url).resolve('next/dist/bin/next'), 'start', '-p', String(port)];
  const child = spawn(process.execPath, args, {
    env: {
      ...process.env,
      FORM_ADMIN_EMAIL: 'leads@example.com',
      RECAPTCHA_SECRET_KEY: '',
      ...extra,
      PORT: String(port),
      HOSTNAME: '127.0.0.1',
    },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  try {
    await waitForServer(child);
    await run();
  } catch (error) {
    check(false, 'the test ran', error instanceof Error ? error.message : String(error));
  } finally {
    child.kill();
    await new Promise((r) => setTimeout(r, 300));
  }
}

// The lead email's helpers: its lines, a "Label: value" row, a section's labels in order.
const textOf = (m) => (m?.text || '').split('\n');
const row = (m, label) => textOf(m).find((l) => l.startsWith(`${label}: `))?.slice(label.length + 2);
function section(m, title) {
  const lines = textOf(m);
  const from = lines.indexOf(`— ${title} —`);
  const rows = from < 0 ? [] : lines.slice(from + 1, lines.indexOf('', from) < 0 ? undefined : lines.indexOf('', from));
  return rows.map((l) => (/^[A-Z][A-Za-z ]+: /.test(l) ? l.slice(0, l.indexOf(': ')) : ''));
}
const withAttribution = (extra, attribution) => ({ ...valid, ...extra, attribution: JSON.stringify(attribution) });
const leadTo = () => mails().find((m) => m.to === 'leads@example.com');

rmSync(DRY, { recursive: true, force: true });
await withServer({ MAIL_DRY_RUN: '1' }, PORT, async () => {

  // A: enhanced form, no attribution field, UTM and click ids only in the Referer (as without JavaScript).
  const referer = `${BASE}/?utm_source=google&utm_medium=cpc&gclid=TEST&gad_campaignid=123&email=a@b.com`;
  let res = await post(valid, { ip: '10.0.0.1', referer });
  let body = JSON.parse(res.body || '{}');
  check(res.status === 200 && body.ok === true && body.redirect === '/thankyou/', 'A JSON post succeeds', res.body);
  let sent = mails();
  const lead = sent.find((m) => m.to === 'leads@example.com');
  const auto = sent.find((m) => m.to === 'jane@example.com');
  check(sent.length === 2 && !!lead && !!auto, 'A lead email and auto-reply written', `${sent.length} messages`);
  const has = (m, s) => (m?.text || '').includes(s);
  check(textOf(lead)[0] === 'NEW LEAD · Intent 0/100', 'A the intent line comes first', textOf(lead)[0]);
  const html = lead?.html || '';
  check(html.indexOf('NEW LEAD · Intent 0/100') > 0 && html.indexOf('>NEW LEAD') < html.indexOf('<h1'),
    'A the intent line heads the HTML too');
  check(row(lead, 'Source') === 'Paid Search (Google Ads)', 'A Source from the Referer', row(lead, 'Source'));
  check(row(lead, 'Landing page') === `${BASE}/?utm_source=google&utm_medium=cpc&gclid=TEST&gad_campaignid=123`,
    'A the landing page, its email pair removed', row(lead, 'Landing page'));
  check(!has(lead, 'a@b.com'), 'A an email address in the query never reaches the attribution');
  check(!textOf(lead).some((l) => /^(Page|Received):/.test(l)) && !/>(Page|Received):?</.test(html) && !has(lead, 'Sent from http'),
    'A no Page or Received row (Sent from says both)');
  check(/^Home page \(Enquiry form\) · \w{3} \d{1,2} \w{3}, \d{1,2}:\d{2} [ap]m$/.test(row(lead, 'Sent from') || ''),
    'A Sent from: page, form, day and time', row(lead, 'Sent from'));
  check(row(lead, 'Lead Source') === 'Paid Search (Google Ads)' && row(lead, 'Google Ads Campaign ID') === '123' &&
    row(lead, 'Google Click ID') === 'TEST' && row(lead, 'First Touch Source') === 'none' &&
    row(lead, 'Lead Channel') === 'Paid Search' && row(lead, 'Intent Score') === '0',
  'A the lead record: the eleven names, "none" when empty, then the columns');
  check(lead?.replyTo === 'jane@example.com', 'A business address gets Reply-To');
  check(/Where this lead came from/.test(html) && /Empowered by Example Agency/.test(html), 'A HTML sections and badge');
  check(/Empowered by Example Agency/.test(auto?.html || '') && auto?.replyTo === 'leads@example.com', 'A auto-reply branded');
  check(!/Jane|Example/.test(auto?.subject || '') && /Hi Jane,/.test(auto?.text || ''), 'A no visitor name in the auto-reply subject');
  check(!/Read our reviews|Our services|Next steps/.test(`${auto?.text}${auto?.html}`) && !/\n\n\n/.test(auto?.text || '') &&
    !/<p[^>]*><\/p>/.test(auto?.html || ''), 'A empty value blocks leave no line in the auto-reply');

  // B: plain post (no JavaScript answer), the browser's one attribution field with every row, a freemail visitor.
  rmSync(DRY, { recursive: true, force: true });
  res = await post(withAttribution({ email: 'jane.example@gmail.com', notes: LONG }, FULL),
    { json: false, ip: '10.0.0.2', referer: `${BASE}/contact/` });
  check(res.status === 303 && res.headers.location === '/thankyou/', 'B plain post gets 303 to /thankyou/', `${res.status} ${res.headers.location}`);
  const leadB = leadTo();
  check(textOf(leadB)[0] === 'HOT LEAD · Intent 65/100', 'B the intent line with its label', textOf(leadB)[0]);
  check(String(section(leadB, 'Where this lead came from')) === String(WHERE), 'B "Where this lead came from" rows in order',
    String(section(leadB, 'Where this lead came from')));
  check(String(section(leadB, 'What they did')) === String(DID), 'B "What they did" rows in order',
    String(section(leadB, 'What they did')));
  check(textOf(leadB).includes('3 visits · 6m 40s engaged · 8 pages') &&
    row(leadB, 'Path') === 'Home → Services → Pricing → About → Reviews → Blocked drains +2 more',
  'B the engagement line and the Path (first 6, then +N more)', row(leadB, 'Path'));
  check(/^26 Nov \(\d+ days ago\) via Organic Search$/.test(row(leadB, 'First visit') || ''), 'B First visit', row(leadB, 'First visit'));
  check(row(leadB, 'Ad') === 'Banner-A' && row(leadB, 'Device') === 'Mobile' && row(leadB, 'Clicked') === 'Phone' &&
    row(leadB, 'Previous enquiry') === '2 Dec' && /^Contact page \(Enquiry form\) · /.test(row(leadB, 'Sent from') || ''),
  'B Ad, Device, Clicked, Sent from, Previous enquiry');
  check((leadB?.html || '').includes(`<a href="${FULL.landing_page.replace(/&/g, '&amp;')}"`), 'B a landing page on the own host is linked');
  check(!(leadB?.html || '').includes('<a href="https://www.google.com/'), 'B the referral URL is plain text');
  check(row(leadB, 'Lead Source Date') === '2026-11-30', 'B the date in the site time zone (22:30 UTC is the next day in Sydney)');
  check(row(leadB, 'Visits') === '3' && row(leadB, 'Intent Score') === '65' && row(leadB, 'Device') === 'Mobile' &&
    row(leadB, 'Page Path')?.startsWith('Home → Services'), 'B the record columns');
  check(!leadB?.replyTo && has(leadB, 'Reply to this lead: jane.example@gmail.com'), 'B freemail: no Reply-To, notice in body');

  // The nine channel rules, one case each (the latest touch; the first match wins).
  const channels = [
    [{ gclid: 'TEST', referrer: 'https://www.facebook.com/' }, 'Paid Search (Google Ads)'],
    [{ fbclid: 'TEST' }, 'Paid Social (Meta)'],
    [{ utm_source: 'news', utm_medium: 'email' }, 'Email'],
    [{ referrer: 'https://chatgpt.com/' }, 'AI Assistant (ChatGPT)'],
    [{ referrer: 'https://www.google.com.au/' }, 'Organic Search'],
    [{ referrer: 'https://l.instagram.com/' }, 'Organic Social'],
    [{ utm_source: 'partner', utm_medium: 'banner' }, 'Other campaign (partner)'],
    [{ referrer: 'https://www.example.net/list' }, 'Referral'],
    [{}, 'Direct'],
  ];
  for (const [n, [touch, label]] of channels.entries()) {
    rmSync(DRY, { recursive: true, force: true });
    await post(withAttribution({}, { ...touch, last_seen: '2026-12-08 03:14' }), { ip: `10.0.3.${n + 1}` });
    check(row(leadTo(), 'Source') === label, `channel ${n + 1}: ${label}`, row(leadTo(), 'Source'));
  }

  // Forged plain fields never count; an off-site landing page is text, not a link.
  rmSync(DRY, { recursive: true, force: true });
  await post(withAttribution({ lead_source: 'Forged', utm_source: 'evil', intent_score: '99', visits: '9' },
    { utm_source: 'google', gclid: 'TEST', landing_page: 'https://evil.example/login', last_seen: '2026-12-08 03:14' }),
  { ip: '10.0.0.6' });
  const forged = leadTo();
  check(row(forged, 'Lead Source') === 'Paid Search (Google Ads)' && row(forged, 'Lead Platform') === 'Google Ads' &&
    !has(forged, 'Forged') &&
    row(forged, 'Intent Score') === '0' && row(forged, 'Visits') === '', 'a forged plain field is ignored');
  check(row(forged, 'Landing page') === 'https://evil.example/login' && !(forged?.html || '').includes('<a href="https://evil'),
    'an off-site landing page is not linked');

  // C: honeypot: the normal success, no email.
  rmSync(DRY, { recursive: true, force: true });
  res = await post({ ...valid, honeypot: 'bot' }, { ip: '10.0.0.3' });
  check(res.status === 200 && mails().length === 0, 'C honeypot: success shown, nothing sent');

  // D: validation.
  res = await post({ ...valid, email: 'not-an-email', contact_number: '12345' }, { ip: '10.0.0.4' });
  body = JSON.parse(res.body || '{}');
  check(res.status === 422 && body.code === 'invalid' && !!body.errors?.email && !!body.errors?.contact_number,
    'D field errors with code invalid', res.body);
  check(mails().length === 0, 'D nothing sent');
  // An Australian number typed with its country code reaches the team as the local one; anything else is still refused.
  const typed = ['+61 412 345 678', '61412345678', '0061 412 345 678', '0011 61 412 345 678', '+61 (0)412 345 678', '0412 345 678'];
  for (const [i, contact_number] of typed.entries()) {
    rmSync(DRY, { recursive: true, force: true });
    res = await post({ ...valid, contact_number }, { ip: `10.0.2.${i}` });
    check(res.status === 200 && (leadTo()?.text || '').includes('Phone: 0412345678'), `D ${contact_number} is taken as 0412345678`, res.body);
  }
  const refused = ['+61 512 345 678', '+61 412 345 67', '+61 412 345 6789', '+1 412 345 6789', '+64 21 234 5678'];
  const answers = [];
  for (const [i, contact_number] of refused.entries()) answers.push((await post({ ...valid, contact_number }, { ip: `10.0.3.${i}` })).status);
  check(answers.every((s) => s === 422), 'D other countries and wrong lengths are refused', String(answers));

  // E: only POST.
  res = await request('GET', '/api/lead/');
  check(res.status === 405, 'E GET is refused (405)', String(res.status));

  // F: the rate limits: 5 sent leads, 30 posts, per address per 10 minutes; typos never lock a visitor out.
  const statuses = [];
  for (let i = 0; i < 6; i += 1) statuses.push((await post(valid, { ip: '10.0.0.9' })).status);
  check(statuses.slice(0, 5).every((s) => s === 200) && statuses[5] === 429, 'F the sixth lead in the window is 429',
    String(statuses));
  const typos = [];
  for (let i = 0; i < 31; i += 1) typos.push((await post({ ...valid, email: 'typo' }, { ip: '10.0.0.10' })).status);
  check(typos.slice(0, 30).every((s) => s === 422) && typos[30] === 429, 'F 30 posts with typos pass, the 31st is 429',
    `${typos.filter((s) => s === 422).length} x 422, last ${typos[30]}`);

  // G: hostile attribution values are cleaned, dropped or made spreadsheet-safe; no script data reads "Not recorded".
  rmSync(DRY, { recursive: true, force: true });
  await post(withAttribution({}, {
    landing_page: 'javascript:alert(1)',
    utm_source: '<b>bold</b>',
    referrer: 'http://other.example/path?x=1',
    first_landing_page: 'https://www.example.com/?email=a%40b.com&utm_source=x',
    page_path: ['=SUM(1+1)', 'Contact'],
    last_seen: '2026-12-08 03:14',
  }), { ip: '10.0.0.5' });
  const leadG = leadTo();
  check(!has(leadG, 'javascript:') && row(leadG, 'Landing Page') === 'none', 'G a javascript: address is dropped');
  check(row(leadG, 'Source') === 'Other campaign (bold)' && !/<b>/.test(leadG?.text || ''), 'G tags are stripped',
    row(leadG, 'Source'));
  check(row(leadG, 'Referral URL') === 'http://other.example/path', 'G the referrer keeps host and path only');
  check(row(leadG, 'First Touch Landing Page') === 'https://www.example.com/?utm_source=x', 'G an email pair is removed');
  check(row(leadG, 'Page Path') === "'=SUM(1+1) → Contact", 'G a spreadsheet formula gets an apostrophe', row(leadG, 'Page Path'));
  rmSync(DRY, { recursive: true, force: true });
  await post(valid, { ip: '10.0.0.7' });
  const bare = leadTo();
  check(textOf(bare).includes("Not recorded (the visitor's browser did not run the page script).") &&
    String(section(bare, 'What they did')) === 'Sent from' && row(bare, 'Lead Source') === 'Not recorded',
  'G no script data: "Not recorded", Sent from kept');

  // H: the pages around the form.
  res = await request('GET', '/');
  const h = res.headers;
  check(!!h['strict-transport-security'] && h['x-content-type-options'] === 'nosniff' && !!h['referrer-policy'], 'H security headers');
  check(!h['x-powered-by'], 'H no X-Powered-By');
  check(/application\/ld\+json/.test(res.body) && /rel="canonical"/.test(res.body), 'H JSON-LD and canonical on /');
  res = await request('GET', '/thankyou/');
  check(/noindex/.test(res.body) && /noindex/.test(String(res.headers['x-robots-tag'])), 'H thank-you is noindex');
});

// I: live (no dry run) without the reCAPTCHA secret: every lead is refused, as the PHP boilerplate's handler does.
await withServer({ MAIL_DRY_RUN: '', SMTP_HOST: 'smtp.invalid' }, PORT + 1, async () => {
  const res = await post(valid, { ip: '10.0.1.1' });
  const body = JSON.parse(res.body || '{}');
  check(res.status === 500 && body.code === 'not_configured', 'I live without RECAPTCHA_SECRET_KEY refuses the lead',
    res.body);
});

// J: a wrong SITE_TIMEZONE falls back to UTC instead of breaking every lead.
await withServer({ MAIL_DRY_RUN: '1', SITE_TIMEZONE: 'Not/AZone' }, PORT + 2, async () => {
  rmSync(DRY, { recursive: true, force: true });
  const res = await post(withAttribution({}, { utm_source: 'news', last_seen: '2026-11-29 22:30' }), { ip: '10.0.2.1' });
  const leadJ = leadTo();
  check(res.status === 200 && row(leadJ, 'Lead Source Date') === '2026-11-29', 'J a wrong SITE_TIMEZONE falls back to UTC',
    `${res.status} ${row(leadJ, 'Lead Source Date')}`);
});

// K: the auto-reply's value blocks, set (the site's content is built in, so the module itself runs here, compiled
// with the project's own TypeScript): the rating line and reviews link, 4 of 5 services, 2 of 3 next steps, a path
// made a full address, a non-web link dropped, the name capped at 40 characters.
try {
  const require = createRequire(import.meta.url);
  const ts = require('typescript');
  const files = { site: 'src/content/site.ts', fields: 'src/lib/attribution-fields.ts',
    server: 'src/lib/attribution-server.ts', email: 'src/lib/lead-email.ts' };
  const names = { '@/content/site': 'site', './attribution-fields': 'fields', './attribution-server': 'server' };
  const loaded = {};
  const load = (key) => {
    if (loaded[key]) return loaded[key].exports;
    const mod = { exports: {} };
    loaded[key] = mod;
    const source = readFileSync(files[key], 'utf8').replace("import 'server-only';", '');
    const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
    vm.runInThisContext(`(function (exports, require, module) {${js.outputText}\n})`)(mod.exports, (s) => load(names[s]), mod);
    return mod.exports;
  };
  const { leadForm } = load('site');
  const services = [1, 2, 3, 4, 5].map((n) => ({ label: `Service ${n}`, link: `https://www.example.com/s${n}/` }));
  services[1].link = 'javascript:alert(1)';
  Object.assign(leadForm.autoReply, {
    rating: 'Rated 4.9 on Google', reviewsLink: 'https://reviews.example.com/acme', services,
    nextSteps: [{ label: 'Our guide', link: '/guide/' }, { label: 'FAQ', link: 'https://www.example.com/faq/' },
      { label: 'Third', link: 'https://www.example.com/third/' }],
  });
  const out = load('email').autoReplyEmail({ ...valid, full_name: `${'N'.repeat(60)} Example` });
  check(out.text.includes('Rated 4.9 on Google · Read our reviews: https://reviews.example.com/acme') &&
    out.html.includes('<a href="https://reviews.example.com/acme"'), 'K the rating line and reviews link');
  check(/Our services\nService 1: .*\nService 3: .*\nService 4: .*\n\n/.test(out.text) && !out.text.includes('javascript:'),
    'K up to 4 services, a non-web link dropped');
  check(out.text.includes('Next steps\nOur guide: https://www.example.com/guide/\nFAQ: https://www.example.com/faq/\n\n') &&
    !out.text.includes('Third'), 'K up to 2 next steps, a path made a full address');
  check(out.text.startsWith(`Hi ${'N'.repeat(40)},`) && !out.subject.includes('N'), 'K the name capped at 40, never in the subject');
} catch (error) {
  check(false, 'K the auto-reply module ran', error instanceof Error ? error.message : String(error));
}

console.log(failed ? `lead-test: ${failed} check(s) failed` : 'lead-test: all checks passed');
process.exit(failed ? 1 : 0);
