// Builds the site for a cPanel deploy, then checks the package before anything is uploaded.
//   node scripts/build.mjs standalone   a Node app (cPanel "Setup Node.js App"): .next/standalone/
//   node scripts/build.mjs export       static files for any host, with the PHP mail handler from php/: out/
//                                       (php/ gets the handler from the skill's scripts/add_php_mail.py)
// The package gate fails on any .env file, Markdown, browser source map or .git in what would be uploaded.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const mode = process.argv[2];
if (mode !== 'standalone' && mode !== 'export') {
  console.error('Usage: node scripts/build.mjs standalone|export');
  process.exit(2);
}

const nextBin = createRequire(import.meta.url).resolve('next/dist/bin/next');
const build = spawnSync(process.execPath, [nextBin, 'build'], {
  stdio: 'inherit',
  env: { ...process.env, BUILD_MODE: mode },
});
if (build.status !== 0) process.exit(build.status ?? 1);

const fail = (msg) => {
  console.error(`FAIL ${msg}`);
  process.exitCode = 1;
};

function walk(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '.git') out.push(full);
      else if (entry.name !== 'node_modules') walk(full, out);
    } else out.push(full);
  }
  return out;
}

// Server-side source maps (.next/server in a Node app) are never served; browser-facing maps are.
function gate(dir) {
  const bad = walk(dir).filter((f) => {
    const name = path.basename(f);
    const serverOnly = f.split(path.sep).join('/').includes('/.next/server/');
    return name === '.git' || /^\.env(\..*)?$/.test(name) || /\.md$/i.test(name) || (/\.map$/i.test(name) && !serverOnly);
  });
  if (bad.length) fail(`package gate: ${bad.length} private file(s): ${bad.slice(0, 5).join(', ')}`);
  else console.log(`OK package gate: ${dir} has no .env, Markdown, browser source map or .git`);
}

if (mode === 'standalone') {
  const app = '.next/standalone';
  if (!existsSync(path.join(app, 'server.js'))) {
    console.error(`FAIL ${app}/server.js is missing: next.config needs output 'standalone' when BUILD_MODE is standalone`);
    process.exit(1);
  }
  cpSync('public', path.join(app, 'public'), { recursive: true });
  cpSync('.next/static', path.join(app, '.next/static'), { recursive: true });
  gate(app);
  console.log(`Upload ${app}/ into app/ in the Node app's folder; startup file app/server.js (references/deploy.md).`);
} else {
  if (existsSync('php')) cpSync('php', 'out', { recursive: true });
  if (!existsSync('out/partials/form.php')) {
    fail("out/partials/form.php is missing: copy the PHP mail handler into php/ first (the skill's scripts/add_php_mail.py)");
  }
  if (existsSync('out/api')) fail('out/api exists: the API route must not be in a static export');
  // Every lead form on every page must post to a file that is in the upload.
  for (const file of walk('out').filter((f) => f.endsWith('.html'))) {
    for (const form of readFileSync(file, 'utf8').match(/<form\b[^>]*\bdata-lead-form\b[^>]*>/g) || []) {
      const action = (form.match(/\baction="([^"]*)"/) || [])[1] || '';
      if (!action.startsWith('/') || !existsSync(path.join('out', action))) {
        fail(`${file}: a lead form posts to "${action}", which is not in out/`);
      }
    }
  }
  const thanks = 'out/thankyou/index.html';
  if (!existsSync(thanks) || !/noindex/.test(readFileSync(thanks, 'utf8'))) fail(`${thanks} is missing or not noindex`);
  for (const f of ['out/index.html', 'out/robots.txt', 'out/sitemap.xml', 'out/.htaccess']) {
    if (!existsSync(f)) fail(`${f} is missing`);
  }
  gate('out');
  if (!process.exitCode) console.log('OK export: out/ is ready to upload (references/deploy.md).');
}
