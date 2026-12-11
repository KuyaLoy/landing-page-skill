// Form attribution in the browser: a port of convert-to-wordpress's assets/attribution.js and attribution-lead.js
// (0.16.0 or later), same rules, same storage keys (kitwp_*). A lead form is any <form data-lead-form>. First party
// only: nothing leaves the browser until the visitor sends a form; the server checks every value again
// (attribution-server.ts). Settings: `attribution` in src/content/site.ts.
//
// The record: the first touch and the latest touch that came with campaign tags, an ad click id or from another
// website (each kept `days` from its own time; 0 = this visit only), and the journey since the last enquiry: visits
// (a new one after 30 minutes idle or with a new touch), engaged time (only while the tab is visible, each gap
// between inputs at most 30 seconds), pages viewed and the last 20 page names (a reload is not a new page), clicks
// a page script reports ("aiims:click") and earlier enquiries. Consent "auto" reads Google Consent Mode from the
// dataLayer; "banner" waits for window.kitwpConsent(true | false); "none" means no banner. Until an accept, and
// after a decline, only this visit is kept (sessionStorage), and a decline removes the stored record.

import { attribution as c, site } from '@/content/site';
import { TOUCH, channelOf, hostIs, intentScore } from './attribution-fields';

type TouchRecord = { t: number; landing: string; referrer?: string; [key: string]: string | number | undefined };
type Journey = {
  first: TouchRecord;
  last?: TouchRecord;
  visits: number;
  engaged: number;
  pages: number;
  path: string[];
  clicks: string[];
  enq: number[];
  seen?: number;
  at: string;
};
type Lead = { form: string; source: string; medium: string; channel: string; score: number; at: number };
type DataLayerEntry = Record<string, unknown> | IArguments | unknown[];

declare global {
  interface Window {
    dataLayer?: DataLayerEntry[];
    kitwpConsent?: (accepted: unknown) => void;
    kitwpAttribution?: () => Record<string, unknown>;
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
    kitwpDirect?: { gtag?: string; fbq?: string; gtm?: boolean };
    google_tag_manager?: Record<string, unknown>;
  }
}

const KEY = 'kitwp_attr';
const LEAD_KEY = 'kitwp_lead';
const DAY = 864e5;
const PERSONAL = /e-?mail|phone|mobile|^tel$|name|surname|address|street|post_?code|zip|dob|birth|user|pass|token/i;
const SAFE = /^(gad_|hsa_|gclid|gbraid|wbraid|fbclid|msclkid|ttclid|li_fat_id)/i;
const days = c.days >= 0 ? c.days : 90;
const KEYS = [...TOUCH, 'referrer'];

let started = false;
let state: Journey;
let since: number | null = null; // time of the last input while the tab is visible; null while hidden
let choice: boolean | null = null; // the banner's answer through window.kitwpConsent()
let session: Storage | null = null;
let local: Storage | null = null;

const list = <T>(v: unknown): T[] => (Array.isArray(v) ? v : []);
const bare = (host: string) => host.toLowerCase().replace(/^www\./, '');
const alive = (t: TouchRecord | undefined, now: number) => (t && t.t && (days === 0 || now - t.t <= days * DAY) ? t : null);
const stamp = (t: number) => new Date(t).toISOString().slice(0, 16).replace('T', ' '); // UTC

function storage(kind: 'sessionStorage' | 'localStorage'): Storage | null {
  try {
    const s = window[kind];
    s.setItem('kitwp_t', '1');
    s.removeItem('kitwp_t');
    return s;
  } catch {
    return null; // blocked (private mode, strict settings): the form still gets this visit's values
  }
}

function get<T>(s: Storage | null, key: string): T | null {
  try {
    return s ? (JSON.parse(s.getItem(key) || 'null') as T | null) : null;
  } catch {
    return null; // blocked or not JSON
  }
}

/** Store a value, or remove the key (value null). */
function put(s: Storage | null, key: string, value: unknown): void {
  try {
    if (s && value === null) s.removeItem(key);
    else if (s) s.setItem(key, JSON.stringify(value));
  } catch {
    // full or blocked: nothing to keep
  }
}

// An address with its query, without personal values (a parameter named for a person's details or holding an email
// address; the ad platforms' ids are kept) and the fragment; '' when it is not a web address.
function cleanPage(url: string): string {
  try {
    const u = new URL(url, window.location.href);
    if (!/^https?:$/.test(u.protocol)) return '';
    for (const k of Array.from(u.searchParams.keys())) {
      if ((!SAFE.test(k) && PERSONAL.test(k)) || (u.searchParams.get(k) || '').includes('@')) u.searchParams.delete(k);
    }
    u.hash = '';
    return (decodeURIComponent(u.pathname).includes('@') ? `${u.origin}/${u.search}` : u.href).slice(0, 1000);
  } catch {
    return '';
  }
}

// Another website's address, host and path only; '' for this site (www or not) and the referral exclusions.
function otherSite(ref: string): string {
  try {
    const u = new URL(ref);
    const own = bare(u.hostname) === bare(window.location.hostname) || hostIs(u.hostname.toLowerCase(), c.referralExclusions);
    if (!/^https?:$/.test(u.protocol) || own) return '';
    return decodeURIComponent(u.pathname).includes('@') ? `${u.origin}/` : u.origin + u.pathname;
  } catch {
    return '';
  }
}

// This page's short name: the pageNames setting by path, else the title without the site name, else the last part.
function pageName(): string {
  const p = window.location.pathname.replace(/\/+$/, '') || '/';
  const names: Record<string, string> = {};
  for (const [k, v] of Object.entries(c.pageNames)) names[k.replace(/\/+$/, '') || '/'] = v;
  const own = site.name.toLowerCase();
  const title = String(document.title || '')
    .split(/\s[|–—-]\s/)
    .map((s) => s.trim())
    .filter((s) => s && (!own || !s.toLowerCase().startsWith(own)))[0];
  const slug = (p.split('/').pop() || '').replace(/[-_]+/g, ' ');
  const name = Object.prototype.hasOwnProperty.call(names, p) && names[p];
  return String(name || title || slug.charAt(0).toUpperCase() + slug.slice(1) || 'Page').slice(0, 60);
}

// mobile, tablet or desktop: the screen's short side, and a touch screen as the main pointer.
function device(): string {
  const sc = window.screen as Screen | undefined;
  const side = sc?.width && sc.height ? Math.min(sc.width, sc.height) : window.innerWidth || 1280;
  const touch = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  return side < 600 ? 'mobile' : touch && side < 1100 ? 'tablet' : 'desktop';
}

// 'free' (no banner), 'yes' (accepted), 'no' (declined) or 'pending'; Google Consent Mode when the page sets it.
function consent(): 'free' | 'yes' | 'no' | 'pending' {
  let seen = false;
  let updated = false;
  let granted = false;
  for (const entry of list<ArrayLike<unknown> | null>(window.dataLayer)) {
    const settings = entry && (entry[2] as Record<string, string> | undefined);
    if (entry && entry[0] === 'consent' && (entry[1] === 'default' || entry[1] === 'update') && settings) {
      seen = true;
      updated = updated || entry[1] === 'update';
      if (settings.ad_storage || settings.analytics_storage) {
        granted = settings.ad_storage === 'granted' || settings.analytics_storage === 'granted';
      }
    }
  }
  if (c.consent === 'none' || choice !== null) return c.consent === 'none' ? 'free' : choice ? 'yes' : 'no';
  if (seen) return granted ? 'yes' : updated ? 'no' : 'pending';
  return c.consent === 'banner' ? 'pending' : 'free';
}

const mayKeep = () => !!local && (consent() === 'free' || consent() === 'yes');

// Session always; localStorage after an accept (or with no banner); a decline removes the stored record.
function save(): void {
  put(session, KEY, state);
  if (mayKeep() || consent() === 'no') put(local, KEY, mayKeep() ? state : null);
}

function tick(t: number): void {
  if (since !== null && started) {
    state.engaged += Math.min(t - since, 30e3);
    since = t;
  }
}

// Before 0.4.0 the two touches had their own keys: carry them over once, then remove them.
function migrate(): Partial<Journey> | null {
  const old: { first?: TouchRecord | null; last?: TouchRecord | null } = {};
  for (const k of ['first', 'last'] as const) {
    for (const s of [local, session]) {
      old[k] = old[k] || get<TouchRecord>(s, `kitwp_attr_${k}`);
      put(s, `kitwp_attr_${k}`, null);
    }
  }
  return old.first ? { first: old.first, last: old.last || undefined } : null;
}

/**
 * The values a form sends: the latest touch (else the first) as utm_*, the click ids, landing_page, referrer,
 * last_seen; the first as first_source ... first_gad_campaignid, first_landing_page, first_referrer, first_seen; the
 * journey as visits, engaged_seconds, pages_viewed, page_path, device, sent_page, clicks, previous_enquiries. An
 * undefined value is left out of the JSON.
 */
export function attributionFields(): Record<string, unknown> {
  if (!started) return {};
  tick(Date.now());
  save();
  const touch = state.last || state.first;
  const f: Record<string, unknown> = {};
  for (const k of TOUCH) {
    f[k] = touch[k];
    f[`first_${k.replace('utm_', '')}`] = state.first[k];
  }
  return Object.assign(f, {
    landing_page: touch.landing,
    referrer: touch.referrer,
    last_seen: stamp(touch.t),
    first_landing_page: state.first.landing,
    first_referrer: state.first.referrer,
    first_seen: stamp(state.first.t),
    visits: Math.max(1, state.visits),
    engaged_seconds: Math.round(state.engaged / 1000),
    pages_viewed: state.pages,
    page_path: state.path,
    device: device(),
    sent_page: pageName(),
    clicks: state.clicks.length ? state.clicks : undefined,
    previous_enquiries: state.enq.length ? state.enq.map(stamp) : undefined,
  });
}

function isLeadForm(form: unknown): form is HTMLFormElement {
  return form instanceof HTMLFormElement && form.hasAttribute('data-lead-form');
}

/** One hidden field, "attribution" (JSON), updated in place (a page restored from the back button keeps it). */
export function fillLeadForm(form: HTMLFormElement): void {
  if (!started || !isLeadForm(form)) return;
  let input = form.querySelector<HTMLInputElement>('input[type="hidden"][name="attribution"]');
  if (!input) {
    input = document.createElement('input');
    input.type = 'hidden';
    input.name = 'attribution';
    form.appendChild(input);
  }
  input.value = JSON.stringify(attributionFields());
}

/** At submit: what the thank-you page needs for its one generate_lead event (the server's rules and weights). */
export function rememberLead(form: HTMLFormElement): void {
  if (!started || !isLeadForm(form)) return;
  const f = attributionFields();
  const value = (name: string) => {
    const el = form.elements.namedItem(name);
    return el && 'value' in el ? String(el.value).trim() : '';
  };
  const message = c.messageFields.map(value).filter(Boolean)[0] || '';
  const lead: Lead = {
    form: form.getAttribute('data-form-name') || form.getAttribute('aria-label') || '',
    source: String(f.utm_source || (f.gclid || f.gad_campaignid ? 'google' : f.referrer ? 'referral' : 'direct')),
    medium: String(f.utm_medium || (f.gclid ? 'cpc' : '')),
    channel: channelOf(f).channel,
    score: intentScore(f, message),
    at: Date.now(),
  };
  put(session, LEAD_KEY, lead);
}

/** On the thank-you page: within 30 minutes of a sent form, record the enquiry, then generate_lead once. */
export function pushLeadEvent(): void {
  startAttribution(); // the page's own effect runs before the layout's
  const lead = get<Lead>(session, LEAD_KEY);
  put(session, LEAD_KEY, null);
  if (!lead || Date.now() - lead.at >= 30 * 60 * 1000) return;
  // The enquiry is kept for the next one, and a new journey starts.
  Object.assign(state, { enq: state.enq.concat(Date.now()).slice(-5), visits: 1, engaged: 0, pages: 0, path: [], clicks: [] });
  save();
  const event = {
    form_name: lead.form,
    lead_source: lead.source,
    lead_medium: lead.medium,
    lead_channel: lead.channel,
    intent_score: lead.score,
  };
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event: 'generate_lead', ...event });
  // The GA4 property and the Meta Pixel this page loads itself (Analytics.tsx notes them in window.kitwpDirect) don't
  // read a dataLayer event, so tell them too, by ID only. With GTM on the page, gtag is left out: a gtag event lands
  // in the same dataLayer and would fire GTM's trigger a second time (the PHP boilerplate does the same). The pixel's
  // trackSingle never reaches GTM. Their scripts load after this page's own code, so wait for them (up to 10 s).
  let gtagDone = false;
  let fbqDone = false;
  const began = Date.now();
  // GTM is on the page: this page's GTM snippet ran, or a container ("GTM-...") registered itself. gtag.js creates
  // window.google_tag_manager too, with its "G-..." keys, so that object alone does not mean GTM.
  const gtmOnPage = (direct: { gtm?: boolean }) =>
    !!direct.gtm || Object.keys(window.google_tag_manager || {}).some((key) => key.startsWith('GTM-'));
  const tell = () => {
    const direct = window.kitwpDirect || {};
    if (!gtagDone && gtmOnPage(direct)) gtagDone = true;
    if (!gtagDone && direct.gtag && typeof window.gtag === 'function') {
      window.gtag('event', 'generate_lead', { ...event, send_to: direct.gtag });
      gtagDone = true;
    }
    if (!fbqDone && direct.fbq && typeof window.fbq === 'function') {
      window.fbq('trackSingle', direct.fbq, 'Lead');
      fbqDone = true;
    }
    if ((!gtagDone || !fbqDone) && Date.now() - began < 10_000) window.setTimeout(tell, 250);
  };
  tell();
}

/** Records this page view. Runs once per page load (the root layout's <Attribution />, or the thank-you page). */
export function startAttribution(): void {
  if (started || typeof window === 'undefined') return;
  const now = Date.now();
  session = storage('sessionStorage');
  local = days > 0 ? storage('localStorage') : null;

  // This page view as a touch; a new one when it came with tags, a click id or from another site.
  const here: TouchRecord = { t: now, landing: cleanPage(window.location.href) };
  const query = new URLSearchParams(window.location.search);
  for (const k of TOUCH) {
    const v = query.get(k);
    if (v && !v.includes('@')) here[k] = v.slice(0, 200);
  }
  here.referrer = otherSite(document.referrer) || undefined;
  const campaign = KEYS.some((k) => here[k]);
  const kept: Partial<Journey> = (mayKeep() && get<Journey>(local, KEY)) || get<Journey>(session, KEY) || migrate() || {};
  const last = alive(kept.last, now);
  const known = alive(kept.first, now) || last; // an old first visit gone: the latest touch is the first one kept
  const changed = campaign && (!known || KEYS.some((k) => (here[k] || '') !== ((last || known)[k] || '')));
  const stale = !kept.seen || (days > 0 && now - kept.seen > days * DAY);
  state = {
    first: known || here,
    last: changed && known ? here : last && last !== known ? last : undefined,
    visits: stale ? 0 : kept.visits || 0,
    engaged: stale ? 0 : kept.engaged || 0,
    pages: stale ? 0 : kept.pages || 0,
    path: stale ? [] : list<string>(kept.path),
    clicks: stale ? [] : list<string>(kept.clicks),
    enq: list<number>(kept.enq).filter((t) => days === 0 || now - t <= days * DAY),
    seen: kept.seen,
    at: stale ? '' : kept.at || '',
  };
  const visit = !state.seen || now - state.seen > 30 * 60e3 || changed;
  const nav = window.performance?.getEntriesByType?.('navigation') as PerformanceNavigationTiming[] | undefined;
  state.visits += visit ? 1 : 0;
  if (visit || (state.at !== here.landing && nav?.[0]?.type !== 'reload')) {
    state.pages += 1;
    state.path = state.path.concat(pageName()).slice(-20);
  }
  state.at = here.landing;
  state.seen = now;
  started = true;
  save();

  since = document.visibilityState === 'hidden' ? null : now;
  const input = () => {
    if (document.visibilityState === 'hidden') return;
    const t = Date.now();
    tick(t);
    since = t;
    state.seen = t;
  };
  for (const type of ['pointerdown', 'pointermove', 'keydown', 'scroll', 'wheel', 'touchstart']) {
    window.addEventListener(type, input, { passive: true, capture: true });
  }
  document.addEventListener('visibilitychange', () => {
    tick(Date.now());
    since = document.visibilityState === 'hidden' ? null : Date.now();
    save();
  });
  window.addEventListener('pagehide', () => {
    tick(Date.now());
    save();
  });
  window.kitwpConsent = (accepted: unknown) => {
    choice = accepted === true || accepted === 'granted';
    save();
  };
  document.addEventListener('kitwp:consent', (e) => window.kitwpConsent?.((e as CustomEvent).detail));
  // Any page script can fire the event: only a known click type, or a GA4-shaped event name, is kept.
  document.addEventListener('aiims:click', (e) => {
    const d = ((e as CustomEvent).detail || {}) as { type?: unknown; event?: unknown };
    const known = typeof d.type === 'string' && Object.prototype.hasOwnProperty.call(c.clickNames, d.type);
    const ga4 = typeof d.event === 'string' && /^[a-z][a-z0-9_]{0,39}$/.test(d.event);
    const name = known ? c.clickNames[d.type as string] : ga4 ? (d.event as string) : '';
    if (name) {
      state.clicks = state.clicks.filter((n) => n !== name).concat(name).slice(-10);
      save();
    }
  });
  window.kitwpAttribution = attributionFields;

  // Every lead form, and one added later (a pop-up) when it is first used; at submit also for forms that post
  // without the LeadForm component.
  const fillAll = () => Array.from(document.forms).forEach(fillLeadForm);
  const focused = (e: FocusEvent) => (e.target as HTMLInputElement | null)?.form;
  document.addEventListener('focusin', (e) => fillLeadForm(focused(e) as HTMLFormElement), true);
  document.addEventListener(
    'submit',
    (e) => {
      const form = e.target;
      if (!isLeadForm(form)) return;
      fillLeadForm(form);
      rememberLead(form);
    },
    true,
  );
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fillAll);
  else fillAll();
}
