// form-check.mjs: the lead form in a real browser, on a LOCAL site only (emails captured or dry-run, never sent):
// the page opened with every campaign tag and click id, the one hidden "attribution" field filled (JSON: every name
// a visit without another site's referrer gives), a test lead sent, the thank-you page reached, exactly one
// generate_lead (with lead_channel and intent_score) in the dataLayer, and none after a refresh. Test leads on live are sent by hand (references/qa.md > Live checks).
// Needs Playwright: the project's, else the global one (`npm root -g`); exit 2 prints a FIX line.
//
//   node form-check.mjs --base http://localhost:3000 [--route /] [--thankyou /thankyou/] [--out _landing/qa]
//
// One line per check, a summary line, the rows in <out>/form-check.json. Exit 0 all passed, 1 a check failed,
// 2 the run could not start.
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const TOUCH = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'utm_id', 'gclid', 'gbraid',
  'wbraid', 'msclkid', 'fbclid', 'ttclid', 'li_fat_id', 'gad_campaignid'];
// What the page is opened with (the lead-email standard's paid address: google / cpc / Test / gclid TEST, so
// lead_email_check.py --expect paid passes on the lead it sends); the attribution field must carry each value back.
const VALUES = { utm_source: 'google', utm_medium: 'cpc', utm_campaign: 'Test', utm_term: 'term',
  utm_content: 'content', utm_id: '456', gclid: 'TEST', gbraid: 'GB', wbraid: 'WB', msclkid: 'MS', fbclid: 'FB',
  ttclid: 'TT', li_fat_id: 'LI', gad_campaignid: '123' };
// Every name in the field except referrer and first_referrer (they need a visit from another site), clicks and
// previous_enquiries (only with click data or an earlier enquiry).
const EXPECTED = [...TOUCH, 'landing_page', 'last_seen', ...TOUCH.map((k) => `first_${k.replace('utm_', '')}`),
  'first_landing_page', 'first_seen', 'visits', 'engaged_seconds', 'pages_viewed', 'page_path', 'device', 'sent_page'];

const unmangle = (p) => {
  // Git Bash turns "/thankyou/" into "C:/Program Files/Git/thankyou/": take it back.
  const m = p.match(/^[A-Za-z]:[\\/].*?[\\/]Git([\\/].*)$/);
  return m ? m[1].replace(/\\/g, '/') : p;
};
const a = { base: '', route: '/', thankyou: '/thankyou/', out: '_landing/qa' };
for (let i = 2; i < process.argv.length; i += 1) {
  const k = process.argv[i];
  const v = () => unmangle(process.argv[++i] ?? '');
  if (k === '--base') a.base = v();
  else if (k === '--route') a.route = v();
  else if (k === '--thankyou') a.thankyou = v();
  else if (k === '--out') a.out = v();
}
if (!a.base) {
  console.log('Usage: node form-check.mjs --base <local url> [--route /] [--thankyou /thankyou/] [--out _landing/qa]');
  process.exit(2);
}
const host = new URL(a.base).hostname;
if (!['localhost', '127.0.0.1', '[::1]'].includes(host) && !/\.(test|localhost)$/.test(host)) {
  console.log(`ERROR: ${host} is not local. This script sends a lead; on live the developer sends test leads by hand.`);
  process.exit(2);
}

// Playwright: the project's, then the global one (`npm root -g`), then this script's own folder.
const FIX = 'FIX: npm i -g playwright && npx playwright install chromium (or npm i -D playwright in the project)';
async function loadPlaywright() {
  const tries = [() => createRequire(path.join(process.cwd(), 'package.json')).resolve('playwright'), () => {
    const root = execSync('npm root -g', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    return createRequire(path.join(root, 'noop.js')).resolve('playwright');
  }];
  for (const t of tries) {
    try { const m = await import(pathToFileURL(t()).href); return m.default ?? m; } catch { /* next */ }
  }
  try { const m = await import('playwright'); return m.default ?? m; } catch { return null; }
}
const pw = await loadPlaywright();
if (!pw) {
  console.log('ERROR: Playwright not found (the project, then npm root -g).');
  console.log(FIX);
  process.exit(2);
}

const rows = [];
const check = (ok, name, detail = '') => {
  rows.push({ status: ok ? 'PASS' : 'FAIL', check: name, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${!ok && detail ? `: ${detail}` : ''}`);
  return ok;
};
const onThankYou = (url) => new URL(url).pathname.replace(/\/+$/, '') === a.thankyou.replace(/\/+$/, '');
const leadEvents = (page) => page.evaluate(() => (window.dataLayer || []).filter((e) => e && e.event === 'generate_lead'));

let browser;
try {
  browser = await pw.chromium.launch().catch(() => pw.chromium.launch({ channel: 'chrome' }));
} catch {
  console.log('ERROR: no browser for Playwright.');
  console.log('FIX: npx playwright install chromium');
  process.exit(2);
}

try {
  const page = await browser.newPage();
  const start = new URL(a.route, a.base);
  start.search = new URLSearchParams(VALUES).toString();
  const res = await page.goto(start.href, { waitUntil: 'networkidle', timeout: 45000 }).catch(() => null);
  const form = page.locator('form[data-lead-form], form:has([name="full_name"])').first();
  if (check(!!res && res.status() === 200, 'page answers 200', String(res && res.status()))
    && check((await form.count()) === 1, 'a lead form on the page', 'no form with data-lead-form or full_name')) {
    const entries = [['full_name', 'QA Test'], ['contact_number', '0400000000'], ['email', 'qa@example.com'],
      ['notes', 'Form check, please ignore']];
    const missing = [];
    for (const [name, value] of entries) {
      const field = form.locator(`[name="${name}"]`);
      if ((await field.count()) === 0) {
        if (name !== 'notes') missing.push(name);
        continue;
      }
      await field.first().fill(value, { timeout: 5000 });
    }
    if (check(missing.length === 0, 'the form has the contract\'s fields', `missing ${missing.join(', ')}`)) {
      await form.locator('[name="full_name"]').first().focus(); // the field is (re)filled when a form is first used
      const raw = await form.evaluate((f) => f.querySelector('input[type="hidden"][name="attribution"]')?.value ?? '');
      let hidden = {};
      try {
        hidden = JSON.parse(raw) || {};
      } catch {
        hidden = {};
      }
      const absent = EXPECTED.filter((name) => hidden[name] === undefined || hidden[name] === '');
      check(absent.length === 0, `the attribution field: all ${EXPECTED.length} names filled`, `empty: ${absent.join(', ')}`);
      const wrong = TOUCH.filter((k) => hidden[k] !== VALUES[k] || hidden[`first_${k.replace('utm_', '')}`] !== VALUES[k]);
      check(wrong.length === 0, 'the attribution field carries the campaign tags back', `different: ${wrong.join(', ')}`);

      await Promise.all([
        page.waitForURL((u) => onThankYou(u.href), { timeout: 30000 }),
        form.locator('[type="submit"]').first().click(),
      ]).catch(() => null);
      if (check(onThankYou(page.url()), 'the thank-you page is reached', page.url())) {
        await page.waitForTimeout(1000);
        const events = await leadEvents(page);
        check(events.length === 1 && events[0].lead_source === 'google' && events[0].lead_medium === 'cpc' &&
          events[0].lead_channel === 'Paid Search' && Number.isInteger(events[0].intent_score),
        'one generate_lead with source google / cpc, lead_channel and intent_score', JSON.stringify(events));
        await page.reload({ waitUntil: 'networkidle' });
        await page.waitForTimeout(1000);
        const again = await leadEvents(page);
        check(again.length === 0, 'a refresh pushes no second generate_lead', String(again.length));
      }
    }
  }
} catch (error) {
  check(false, 'the check ran to the end', error instanceof Error ? error.message.split('\n')[0] : String(error));
} finally {
  await browser.close();
}

fs.mkdirSync(a.out, { recursive: true });
fs.writeFileSync(path.join(a.out, 'form-check.json'), JSON.stringify({ base: a.base, rows }, null, 2));
const failed = rows.filter((r) => r.status === 'FAIL').length;
console.log(`form-check: ${rows.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
