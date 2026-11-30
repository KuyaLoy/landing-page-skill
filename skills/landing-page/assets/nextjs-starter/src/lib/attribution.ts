// Form attribution in the browser: a port of convert-to-wordpress's assets/theme/assets/attribution.js (0.12.0 or
// later), same storage keys, same rules. One change: a lead form is any <form data-lead-form> (there: a CF7 form).
// First party only: nothing leaves the browser until the visitor sends a form; the server checks every value again
// (attribution-server.ts).
//
// Two visits: the first visit (kept `days`, 90 by default; 0 = this visit only) and the latest campaign visit (the
// last one that came with campaign tags, an ad click id or from another website). Consent "auto" reads Google
// Consent Mode from the dataLayer; "banner" waits for window.kitwpConsent(true | false); "none" means no banner.
// Until an accept, and after a decline, only this visit is kept (sessionStorage).

import { TOUCH } from './attribution-fields';

type Visit = { t: number; landing?: string; referrer?: string; [key: string]: string | number | undefined };
type Consent = 'auto' | 'banner' | 'none';
type DataLayerEntry = Record<string, unknown> | IArguments | unknown[];

declare global {
  interface Window {
    dataLayer?: DataLayerEntry[];
    kitwpConsent?: (accepted: unknown) => void;
    kitwpAttribution?: () => Record<string, string>;
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
    kitwpDirect?: { gtag?: string; fbq?: string; gtm?: boolean };
    google_tag_manager?: Record<string, unknown>;
  }
}

const TAGS = TOUCH.slice(0, 6);
const CLICKS = TOUCH.slice(6);
const LEAD_KEY = 'kitwp_lead';

let started = false;
let days = 90;
let mode: Consent = 'auto';
let choice: boolean | null = null;
let session: Storage | null = null;
let local: Storage | null = null;
let first: Visit = { t: Date.now() };
let last: Visit | null = null;

function storage(kind: 'sessionStorage' | 'localStorage'): Storage | null {
  try {
    const s = window[kind];
    s.setItem('kitwp_t', '1');
    s.removeItem('kitwp_t');
    return s;
  } catch {
    return null; // blocked (private mode, strict settings): the form still gets this page's values
  }
}

function get<T>(s: Storage | null, key: string): T | null {
  try {
    return s ? (JSON.parse(s.getItem(key) || 'null') as T | null) : null;
  } catch {
    return null;
  }
}

function put(s: Storage | null, key: string, value: unknown): void {
  try {
    if (s) s.setItem(key, JSON.stringify(value));
  } catch {
    // full or blocked: nothing to keep
  }
}

// Host and path; withQuery adds the query string (the campaign tags) without any parameter whose value holds an
// "@" (an email address never goes in). Never the fragment.
function page(url: string, withQuery = false): string {
  try {
    const u = new URL(url, window.location.href);
    if (!/^https?:$/.test(u.protocol)) return '';
    const keep = withQuery
      ? u.search
          .slice(1)
          .split('&')
          .filter((pair) => {
            let v = pair;
            try {
              v = decodeURIComponent(pair.replace(/\+/g, ' '));
            } catch {
              // malformed escape: judged as it is
            }
            return pair !== '' && v.indexOf('@') === -1;
          })
      : [];
    return u.origin + u.pathname + (keep.length ? `?${keep.join('&')}` : '');
  } catch {
    return '';
  }
}

function otherSite(ref: string): string {
  try {
    return ref && new URL(ref).host !== window.location.host ? page(ref) : '';
  } catch {
    return '';
  }
}

// Google Consent Mode in the dataLayer: null when the page sets none, else 'yes', 'no' or 'pending'.
function consentMode(): 'yes' | 'no' | 'pending' | null {
  const dl = window.dataLayer || [];
  let seen = false;
  let updated = false;
  let granted = false;
  for (const entry of dl) {
    const e = entry as ArrayLike<unknown> | null;
    const settings = e && (e[2] as Record<string, string> | undefined);
    if (e && e[0] === 'consent' && (e[1] === 'default' || e[1] === 'update') && settings) {
      seen = true;
      updated = updated || e[1] === 'update';
      if (settings.ad_storage || settings.analytics_storage) {
        granted = settings.ad_storage === 'granted' || settings.analytics_storage === 'granted';
      }
    }
  }
  if (!seen) return null;
  return granted ? 'yes' : updated ? 'no' : 'pending';
}

// 'free' (no banner), 'yes' (accepted), 'no' (declined) or 'pending'.
function consent(): 'free' | 'yes' | 'no' | 'pending' {
  if (mode === 'none') return 'free';
  if (choice !== null) return choice ? 'yes' : 'no';
  return consentMode() || (mode === 'banner' ? 'pending' : 'free');
}

function mayKeep(): boolean {
  const s = consent();
  return !!local && (s === 'free' || s === 'yes');
}

function fresh(v: Visit | null, now: number): Visit | null {
  if (!v || !v.t || (days > 0 && now - v.t > days * 864e5)) return null;
  if (v.source !== undefined && !v.utm_source) {
    // kept by convert-to-wordpress 0.9.9: source, medium, campaign
    v.utm_source = v.source;
    v.utm_medium = v.medium;
    v.utm_campaign = v.campaign;
  }
  return v;
}

function load(key: string, now: number): Visit | null {
  return fresh((mayKeep() && get<Visit>(local, key)) || get<Visit>(session, key), now);
}

// Apply the visitor's current choice: keep both visits after an accept, drop them after a decline.
function sync(): void {
  const pairs: Array<[string, Visit | null]> = [
    ['kitwp_attr_first', first],
    ['kitwp_attr_last', last],
  ];
  for (const [key, visit] of pairs) {
    if (mayKeep() && visit) {
      put(local, key, visit);
    } else if (local && consent() === 'no') {
      try {
        local.removeItem(key);
      } catch {
        // blocked: nothing was stored
      }
    }
  }
}

function stamp(t: number): string {
  return new Date(t).toISOString().slice(0, 16).replace('T', ' '); // UTC
}

/** The hidden fields for a form: the latest campaign visit and the first visit. */
export function attributionFields(): Record<string, string> {
  const f: Record<string, string> = {};
  const keys = [...TAGS, ...CLICKS];
  if (last) {
    for (const k of keys) if (last[k]) f[k] = String(last[k]);
    if (last.landing) f.landing_page = last.landing;
    if (last.referrer) f.referrer = last.referrer;
    f.last_seen = stamp(last.t);
  }
  for (const k of keys) if (first[k]) f[`first_${k.replace('utm_', '')}`] = String(first[k]);
  if (first.landing) f.first_landing_page = first.landing;
  if (first.referrer) f.first_referrer = first.referrer;
  f.first_seen = stamp(first.t);
  return f;
}

function isLeadForm(form: unknown): form is HTMLFormElement {
  return form instanceof HTMLFormElement && form.hasAttribute('data-lead-form');
}

/** Hidden fields are updated in place (a page restored from the back button keeps its inputs: never twice). */
export function fillLeadForm(form: HTMLFormElement): void {
  if (!started || !isLeadForm(form)) return;
  sync(); // a Consent Mode update since the page loaded counts from here
  const f = attributionFields();
  for (const [name, value] of Object.entries(f)) {
    let input = form.querySelector<HTMLInputElement>(`input[type="hidden"][name="${name}"]`);
    if (!input) {
      input = document.createElement('input');
      input.type = 'hidden';
      input.name = name;
      form.appendChild(input);
    }
    input.value = value;
  }
}

/** At submit: what the thank-you page needs for its one generate_lead event. */
export function rememberLead(form: HTMLFormElement): void {
  if (!started || !isLeadForm(form)) return;
  const f = attributionFields();
  put(session, LEAD_KEY, {
    form: form.getAttribute('data-form-name') || '',
    source: f.utm_source || (f.gclid || f.gad_campaignid ? 'google' : f.referrer ? 'referral' : 'direct'),
    medium: f.utm_medium || (f.gclid ? 'cpc' : ''),
    at: Date.now(),
  });
}

/** On the thank-you page: generate_lead once per sent form, within 30 minutes of the submit. */
export function pushLeadEvent(): void {
  const s = storage('sessionStorage');
  const lead = get<{ form: string; source: string; medium: string; at: number }>(s, LEAD_KEY);
  if (!lead || Date.now() - lead.at >= 30 * 60 * 1000) return;
  try {
    s?.removeItem(LEAD_KEY);
  } catch {
    // blocked: the event may repeat on a refresh
  }
  const event = { form_name: lead.form, lead_source: lead.source, lead_medium: lead.medium };
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event: 'generate_lead', ...event });
  // The GA4 property and the Meta Pixel this page loads itself (Analytics.tsx notes them in window.kitwpDirect) don't
  // read a dataLayer event, so tell them too, by ID only. With GTM on the page, gtag is left out: a gtag event lands
  // in the same dataLayer and would fire GTM's trigger a second time (the PHP boilerplate does the same). The pixel's
  // trackSingle never reaches GTM. Their scripts load after this page's own code, so wait for them (up to 10 s).
  let gtagDone = false;
  let fbqDone = false;
  const started = Date.now();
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
    if ((!gtagDone || !fbqDone) && Date.now() - started < 10_000) window.setTimeout(tell, 250);
  };
  tell();
}

/** Records this page view as a visit. Runs once per page load (the root layout's <Attribution />). */
export function startAttribution(config: { days?: number; consent?: Consent } = {}): void {
  if (started || typeof window === 'undefined') return;
  started = true;
  const now = Date.now();
  days = typeof config.days === 'number' && config.days >= 0 ? config.days : 90;
  mode = config.consent === 'banner' || config.consent === 'none' ? config.consent : 'auto';

  const query = new URLSearchParams(window.location.search);
  const arrived: Record<string, string> = {};
  for (const k of [...TAGS, ...CLICKS]) {
    const v = query.get(k);
    if (v) arrived[k] = v.slice(0, 200);
  }
  session = storage('sessionStorage');
  local = days > 0 ? storage('localStorage') : null;

  // This page view as a visit; a campaign visit when it came with tags, a click id or from another site.
  const here: Visit = { t: now, landing: page(window.location.href, true), referrer: otherSite(document.referrer) };
  Object.assign(here, arrived);
  const tagged = Object.keys(arrived).length > 0 || !!here.referrer;

  first = load('kitwp_attr_first', now) || here;
  last = tagged ? here : load('kitwp_attr_last', now);
  put(session, 'kitwp_attr_first', first);
  if (last) put(session, 'kitwp_attr_last', last);
  sync();

  window.kitwpConsent = (accepted: unknown) => {
    choice = accepted === true || accepted === 'granted';
    sync();
  };
  document.addEventListener('kitwp:consent', (e) => window.kitwpConsent?.((e as CustomEvent).detail));
  window.kitwpAttribution = attributionFields;

  // Every lead form, and one added later (a pop-up) when it is first used; at submit also for forms that post
  // without the LeadForm component.
  const fillAll = () => Array.from(document.forms).forEach(fillLeadForm);
  document.addEventListener('focusin', (e) => fillLeadForm((e.target as HTMLInputElement | null)?.form as HTMLFormElement), true);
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
