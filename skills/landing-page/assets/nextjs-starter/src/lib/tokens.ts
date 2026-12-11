// Global values: a value shown in more than one place (phone, email, a price, the hours) is written once and shown
// everywhere through a token, {name}. Content and SEO text in src/content/ use the token, never the typed value.
// Built-ins come from `site` (the names live here only); custom ones from `values` in site.ts. A built-in wins over a
// custom value of the same name; an unknown token, or a built-in still empty, stays as typed so QA sees it.
// The result is plain text: React escapes it in JSX and in metadata (never pass it to dangerouslySetInnerHTML).
import { site, values } from '@/content/site';

const TOKEN = /\{([a-z0-9_]+)\}/g;
const NAME = /^[a-z0-9_]+$/;

function year(): string {
  try {
    return new Intl.DateTimeFormat('en', { timeZone: site.timeZone, year: 'numeric' }).format(new Date());
  } catch {
    return String(new Date().getUTCFullYear());
  }
}

/** Every token name => its value: the custom values, then the built-ins over them. */
export function tokenMap(): Record<string, string> {
  const builtins: Record<string, string> = {
    phone: site.phone,
    tel: site.phoneHref.replace(/[^0-9+]/g, ''), // digits and + only, for tel: links
    email: site.email,
    year: year(),
  };
  const map: Record<string, string> = {};
  for (const [name, value] of Object.entries(values)) {
    if (NAME.test(name) && !(name in builtins)) map[name] = String(value);
  }
  for (const [name, value] of Object.entries(builtins)) {
    if (value.trim()) map[name] = value.trim();
  }
  return map;
}

/** Replace each {name} in the text with its global value; an unknown token stays as typed. */
export function applyTokens(text: string): string {
  if (!text.includes('{')) return text;
  const map = tokenMap();
  return text.replace(TOKEN, (token, name: string) => (Object.hasOwn(map, name) ? map[name] : token));
}
