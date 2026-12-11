// Global values (src/lib/tokens.ts), no build needed: the built-ins from site.ts, custom `values`, a built-in over a
// custom value of the same name, unknown and malformed tokens kept as typed, and plain text out (React escapes it).
// The modules run compiled with the project's own TypeScript, as lead-test.mjs's K checks do.
//   node scripts/tokens-test.mjs              (npm run test:tokens)
// Exit 0 = every check passed.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';

let failed = 0;
const check = (ok, name, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${!ok && detail ? `: ${detail}` : ''}`);
  if (!ok) failed += 1;
};

try {
  const require = createRequire(import.meta.url);
  const ts = require('typescript');
  const files = { site: 'src/content/site.ts', tokens: 'src/lib/tokens.ts' };
  const names = { '@/content/site': 'site' };
  const loaded = {};
  const load = (key) => {
    if (loaded[key]) return loaded[key].exports;
    const mod = { exports: {} };
    loaded[key] = mod;
    const js = ts.transpileModule(readFileSync(files[key], 'utf8'),
      { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
    vm.runInThisContext(`(function (exports, require, module) {${js.outputText}\n})`)(mod.exports, (s) => load(names[s]), mod);
    return mod.exports;
  };
  const { site, values } = load('site');
  const { tokenMap, applyTokens } = load('tokens');
  const tel = site.phoneHref.replace(/[^0-9+]/g, '');

  check(applyTokens('Call {phone} or email {email}.') === `Call ${site.phone} or email ${site.email}.`, 'phone and email',
    applyTokens('Call {phone} or email {email}.'));
  check(applyTokens('tel:{tel}') === `tel:${tel}` && /^\+?\d+$/.test(tel), 'tel is digits and + only', tel);
  check(/^© 20\d\d$/.test(applyTokens('© {year}')), 'year', applyTokens('© {year}'));

  Object.assign(values, { price_day_pass: '$25', hours: 'Mon to Fri', phone: '0400 000 000', email: 'other@example.com' });
  check(applyTokens('Day pass {price_day_pass}, {hours}.') === 'Day pass $25, Mon to Fri.', 'custom values replaced');
  check(applyTokens('{phone} {email}') === `${site.phone} ${site.email}` && tokenMap().phone === site.phone,
    'a built-in wins over a custom value of the same name', applyTokens('{phone} {email}'));
  const phone = site.phone;
  site.phone = '';
  check(applyTokens('Call {phone}') === 'Call {phone}', 'an empty built-in stays as typed, never the custom value');
  site.phone = phone;

  const kept = ['{unknown} stays', '{Phone} {phone number} {ph-one} {}', 'no tokens', ''];
  Object.assign(values, { Bad: 'x', 'with space': 'y' });
  check(kept.every((t) => applyTokens(t) === t), 'unknown and malformed tokens left as typed',
    kept.map(applyTokens).join(' | '));
  check(!('Bad' in tokenMap()) && !('with space' in tokenMap()), 'custom names outside a-z, 0-9, _ ignored');

  values.offer = `<b>"50% off" & 'more'</b>`;
  const { createElement } = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const html = renderToStaticMarkup(createElement('p', null, applyTokens('Now {offer}')));
  check(applyTokens('{offer}') === values.offer &&
    html === '<p>Now &lt;b&gt;&quot;50% off&quot; &amp; &#x27;more&#x27;&lt;/b&gt;</p>', 'plain text out, escaped where it renders', html);
} catch (error) {
  check(false, 'the tokens module ran', error instanceof Error ? error.message : String(error));
}

console.log(failed ? `tokens-test: ${failed} check(s) failed` : 'tokens-test: all checks passed');
process.exit(failed ? 1 : 0);
