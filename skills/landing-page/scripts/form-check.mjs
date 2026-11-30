// form-check.mjs: the lead form in a real browser, on a LOCAL site only (emails captured or dry-run, never sent):
// the page opened with campaign tags, the hidden attribution fields filled, a test lead sent, the thank-you page
// reached, exactly one generate_lead in the dataLayer, and none after a refresh. Test leads on live are sent by hand
// (references/qa.md > Live checks). Needs Playwright in the project (or globally), as baseline.mjs.
//
//   node form-check.mjs --base http://localhost:3000 [--route /] [--thankyou /thankyou/] [--out _landing/qa]
//
// One line per check, a summary line, the rows in <out>/form-check.json. Exit 0 all passed, 1 a check failed,
// 2 the run could not start.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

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

let pw;
try {
  pw = createRequire(path.join(process.cwd(), 'package.json'))('playwright');
} catch {
  try {
    pw = await import('playwright');
  } catch {
    console.log('ERROR: Playwright not found: npm i -D playwright && npx playwright install chromium');
    process.exit(2);
  }
}

const rows = [];
const check = (ok, name, detail = '') => {
  rows.push({ status: ok ? 'PASS' : 'FAIL', check: name, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${!ok && detail ? `: ${detail}` : ''}`);
};

const browser = await pw.chromium.launch().catch(() => pw.chromium.launch({ channel: 'chrome' }));
try {
  const page = await browser.newPage();
  const tags = 'utm_source=qa&utm_medium=test&utm_campaign=launch&gclid=TEST&gad_campaignid=123';
  const start = new URL(a.route, a.base);
  start.search = tags;
  const res = await page.goto(start.href, { waitUntil: 'networkidle', timeout: 45000 });
  check(!!res && res.status() === 200, 'page answers 200', String(res && res.status()));

  const form = page.locator('form[data-lead-form], form:has([name="full_name"])').first();
  check((await form.count()) === 1, 'a lead form on the page');
  await form.locator('[name="full_name"]').fill('QA Test');
  await form.locator('[name="contact_number"]').fill('0400000000');
  await form.locator('[name="email"]').fill('qa@example.com');
  if (await form.locator('[name="notes"]').count()) await form.locator('[name="notes"]').fill('Form check, please ignore');
  const hidden = await form.evaluate((f) =>
    Object.fromEntries([...f.querySelectorAll('input[type="hidden"]')].map((i) => [i.name, i.value])),
  );
  check(hidden.utm_source === 'qa' && hidden.gclid === 'TEST' && hidden.gad_campaignid === '123',
    'hidden fields carry the campaign tags', JSON.stringify(hidden).slice(0, 200));
  check(!!hidden.first_seen && !!hidden.first_landing_page, 'hidden fields carry the first visit');

  await Promise.all([
    page.waitForURL((u) => u.pathname.replace(/\/+$/, '') === a.thankyou.replace(/\/+$/, ''), { timeout: 30000 }),
    form.locator('[type="submit"]').first().click(),
  ]).catch((e) => check(false, 'the thank-you page is reached', e.message.split('\n')[0]));
  if (new URL(page.url()).pathname.replace(/\/+$/, '') === a.thankyou.replace(/\/+$/, '')) {
    check(true, 'the thank-you page is reached');
    await page.waitForTimeout(1000);
    const events = await page.evaluate(() => (window.dataLayer || []).filter((e) => e && e.event === 'generate_lead'));
    check(events.length === 1 && events[0].lead_source === 'qa' && events[0].lead_medium === 'test',
      'one generate_lead with source qa / test', JSON.stringify(events));
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);
    const again = await page.evaluate(() => (window.dataLayer || []).filter((e) => e && e.event === 'generate_lead'));
    check(again.length === 0, 'a refresh pushes no second generate_lead', String(again.length));
  }
} finally {
  await browser.close();
}

fs.mkdirSync(a.out, { recursive: true });
fs.writeFileSync(path.join(a.out, 'form-check.json'), JSON.stringify({ base: a.base, rows }, null, 2));
const failed = rows.filter((r) => r.status === 'FAIL').length;
console.log(`form-check: ${rows.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
