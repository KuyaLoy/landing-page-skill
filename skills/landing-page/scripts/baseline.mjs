// baseline.mjs: renders the designer's original page, section by section, before any change, so figma-to-wordpress's
// check.mjs can pixel-diff the finished page against it (the "same look" proof). The capture is check.mjs's own:
// DPR 2, each [data-section="<slug>"] shot at CSS scale with motion off, lazy images loaded and fonts ready.
// Needs Playwright: the project's, else the global one (`npm root -g`); exit 2 prints a FIX line.
//
//   node baseline.mjs --base http://localhost:3000 --route / --page home [--out _landing/qa] [--widths 1440,390]
//
// Writes <out>/figma/<page>--<section>@<width>.png (the file names check.mjs reads) and one summary line.
// Exit code: 0 renders written, 1 no data-section found, 2 the run could not start.
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

function args(argv) {
  const a = { base: '', route: '/', page: '', out: '_landing/qa', widths: '1440,390' };
  for (let i = 0; i < argv.length; i += 1) {
    const k = argv[i];
    const v = () => argv[++i] ?? '';
    if (k === '--base') a.base = v();
    else if (k === '--route') a.route = v();
    else if (k === '--page') a.page = v();
    else if (k === '--out') a.out = v();
    else if (k === '--widths') a.widths = v();
    else if (k === '--help' || k === '-h') a.help = true;
  }
  // Git Bash turns a route like "/about/" into "C:/Program Files/Git/about/": take it back.
  const m = a.route.match(/^[A-Za-z]:[\\/].*?[\\/]Git([\\/].*)$/);
  if (m) a.route = m[1].replace(/\\/g, '/');
  return a;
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

const STABLE_CSS = '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}';

async function stabilise(page) {
  await page.addStyleTag({ content: STABLE_CSS });
  await page.evaluate(async () => {
    for (const img of document.images) if (img.loading === 'lazy') img.loading = 'eager';
    await Promise.all([...document.images].map((i) => (i.complete ? null : i.decode().catch(() => null))));
    if (document.fonts) await document.fonts.ready;
  });
}

const a = args(process.argv.slice(2));
if (a.help || !a.base || !a.page) {
  console.log('Usage: node baseline.mjs --base <url> --route <path> --page <slug> [--out _landing/qa] [--widths 1440,390]');
  process.exit(a.help ? 0 : 2);
}
const pw = await loadPlaywright();
if (!pw) {
  console.log('ERROR: Playwright not found (the project, then npm root -g).');
  console.log(FIX);
  process.exit(2);
}
let browser;
try {
  browser = await pw.chromium.launch();
} catch {
  try {
    browser = await pw.chromium.launch({ channel: 'chrome' });
  } catch {
    console.log('ERROR: no browser for Playwright.');
    console.log('FIX: npx playwright install chromium');
    process.exit(2);
  }
}

const dir = path.join(a.out, 'figma');
fs.mkdirSync(dir, { recursive: true });
const url = new URL(a.route, a.base).href;
const written = [];
try {
  for (const w of a.widths.split(',').map(Number).filter(Boolean)) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 812 : 900 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    const res = await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 });
    if (!res || res.status() >= 400) {
      console.log(`ERROR: ${url} answered ${res ? res.status() : 'nothing'}`);
      process.exit(2);
    }
    await stabilise(page);
    const slugs = await page.$$eval('[data-section]', (els) => [...new Set(els.map((e) => e.getAttribute('data-section')))]);
    for (const slug of slugs) {
      const file = path.join(dir, `${a.page}--${slug}@${w}.png`);
      const shot = await page.locator(`[data-section="${slug}"]`).first().screenshot({ scale: 'css', type: 'png' });
      fs.writeFileSync(file, shot);
      written.push(file);
    }
    await ctx.close();
  }
} finally {
  await browser.close();
}
if (!written.length) {
  console.log(`FAIL no [data-section] on ${url}: mark each section root first (references/nextjs.md > Phase 1: setup).`);
  process.exit(1);
}
console.log(`OK baseline: ${written.length} section renders in ${dir} (${a.page}, ${a.widths})`);
