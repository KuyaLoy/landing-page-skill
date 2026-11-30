// The lead form end to end, against the built site (`npm run build` first) with emails written to .mail-dry-run/:
// JSON and plain posts, the honeypot, validation, the rate limit, attribution (UTM from the Referer, the hidden
// fields, hostile values), the eleven rows in order, the thank-you page's noindex and the security headers.
//   node scripts/lead-test.mjs                after `npm run build` (next start)
//   node scripts/lead-test.mjs standalone     after `npm run build:standalone` (.next/standalone/server.js)
// Exit 0 = every check passed.
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';

const standalone = process.argv[2] === 'standalone';
const PORT = Number(process.env.LEAD_TEST_PORT || 3210);
let BASE = `http://localhost:${PORT}`; // each server below gets its own port
// The standalone server changes into its own folder, so its dry-run mail lands there.
const DRY = standalone ? '.next/standalone/.mail-dry-run' : '.mail-dry-run';
const LABELS = [
  'Lead Source',
  'Google Ads Campaign ID',
  'Google Click ID',
  'Landing Page',
  'Referrer',
  'Lead Source Date',
  'Form Submitted From',
  'First Touch Source',
  'First Visit Date',
  'First Touch Landing Page',
  'First Touch Referrer',
];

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

rmSync(DRY, { recursive: true, force: true });
await withServer({ MAIL_DRY_RUN: '1' }, PORT, async () => {

  // A: enhanced form, no hidden fields, UTM and click ids only in the Referer (as without JavaScript).
  const referer = `${BASE}/?utm_source=google&utm_medium=cpc&gclid=TEST&gad_campaignid=123&email=a@b.com`;
  let res = await post(valid, { ip: '10.0.0.1', referer });
  let body = JSON.parse(res.body || '{}');
  check(res.status === 200 && body.ok === true && body.redirect === '/thankyou/', 'A JSON post succeeds', res.body);
  let sent = mails();
  const lead = sent.find((m) => m.to === 'leads@example.com');
  const auto = sent.find((m) => m.to === 'jane@example.com');
  check(sent.length === 2 && !!lead && !!auto, 'A lead email and auto-reply written', `${sent.length} messages`);
  const lines = (lead?.text || '').split('\n');
  const order = LABELS.map((l) => lines.findIndex((line) => line.startsWith(`${l}: `)));
  check(order.every((n, i) => n > 0 && (i === 0 || n > order[i - 1])), 'A the eleven labels in order', String(order));
  const has = (m, s) => (m?.text || '').includes(s);
  check(has(lead, 'Lead Source: Google Ads'), 'A Lead Source from the Referer is Google Ads');
  check(has(lead, 'Google Ads Campaign ID: 123') && has(lead, 'Google Click ID: TEST'), 'A campaign and click id');
  check(!has(lead, 'a@b.com'), 'A an email address in the query never reaches the attribution');
  check(has(lead, 'First Touch Source: none') && has(lead, 'Lead Source Date: none'), 'A empty values read none');
  check(lead?.replyTo === 'jane@example.com', 'A business address gets Reply-To');
  check(/Lead Attribution/.test(lead?.html || '') && /Website by Example Agency/.test(lead?.html || ''), 'A HTML table and badge');
  check(/Website by Example Agency/.test(auto?.html || '') && auto?.replyTo === 'leads@example.com', 'A auto-reply branded');

  // B: plain post (no JavaScript answer), the browser's hidden fields, a freemail visitor.
  rmSync(DRY, { recursive: true, force: true });
  res = await post(
    {
      ...valid,
      email: 'jane.example@gmail.com',
      utm_source: 'newsletter',
      utm_medium: 'email',
      landing_page: 'https://www.example.com/?utm_source=newsletter&utm_medium=email',
      last_seen: '2026-11-29 22:30',
      first_source: 'google',
      first_medium: 'organic',
      first_landing_page: 'https://www.example.com/',
      first_seen: '2026-11-01 00:10',
    },
    { json: false, ip: '10.0.0.2', referer: `${BASE}/` },
  );
  check(res.status === 303 && res.headers.location === '/thankyou/', 'B plain post gets 303 to /thankyou/', `${res.status} ${res.headers.location}`);
  sent = mails();
  const leadB = sent.find((m) => m.to === 'leads@example.com');
  check(has(leadB, 'Lead Source: newsletter / email') && has(leadB, 'First Touch Source: google / organic'), 'B sources in words');
  check(has(leadB, 'Lead Source Date: 2026-11-30'), 'B the date in the site time zone (22:30 UTC is the next day in Sydney)');
  check(has(leadB, 'UTM Source: newsletter') && has(leadB, 'First Touch UTM Source: google'), 'B extra rows');
  check(!leadB?.replyTo && has(leadB, 'Reply to this lead: jane.example@gmail.com'), 'B freemail: no Reply-To, notice in body');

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

  // G: hostile attribution values are cleaned or dropped.
  rmSync(DRY, { recursive: true, force: true });
  res = await post(
    {
      ...valid,
      landing_page: 'javascript:alert(1)',
      utm_source: '<b>bold</b>',
      referrer: 'http://other.example/path?x=1',
      first_landing_page: 'https://www.example.com/?email=a%40b.com&utm_source=x',
    },
    { ip: '10.0.0.5' },
  );
  const leadG = mails().find((m) => m.to === 'leads@example.com');
  check(!has(leadG, 'javascript:') && has(leadG, 'Landing Page: none'), 'G a javascript: address is dropped');
  check(has(leadG, 'Lead Source: bold') && !/<b>/.test(leadG?.text || ''), 'G tags are stripped');
  check(has(leadG, 'Referrer: http://other.example/path\n'), 'G the referrer keeps host and path only');
  check(has(leadG, 'First Touch Landing Page: https://www.example.com/?utm_source=x'), 'G an email pair is removed');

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
  const res = await post({ ...valid, utm_source: 'news', last_seen: '2026-11-29 22:30' }, { ip: '10.0.2.1' });
  const leadJ = mails().find((m) => m.to === 'leads@example.com');
  check(res.status === 200 && (leadJ?.text || '').includes('Lead Source Date: 2026-11-29'),
    'J a wrong SITE_TIMEZONE falls back to UTC', `${res.status} ${(leadJ?.text || '').match(/Lead Source Date: .*/)}`);
});

console.log(failed ? `lead-test: ${failed} check(s) failed` : 'lead-test: all checks passed');
process.exit(failed ? 1 : 0);
