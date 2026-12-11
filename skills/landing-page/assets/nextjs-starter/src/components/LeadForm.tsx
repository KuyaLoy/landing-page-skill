'use client';

import { useState, useSyncExternalStore, type FormEvent } from 'react';
import { fillLeadForm, rememberLead } from '@/lib/attribution';
import { loadRecaptcha, recaptchaToken } from '@/lib/recaptcha-client';

// The lead form. Posts to the API route (Node) or to the PHP landing boilerplate's handler (static export): the
// same field names, the same JSON answers. Without JavaScript it is a plain post; with it, inline errors and no
// page reload until success. Restyle the markup to the design; keep the names, the honeypot and data-lead-form.

type Props = {
  endpoint: string;
  formName: string;
  thankYouPath: string;
  phone: string;
  siteKey?: string;
  /** The form's id, also the prefix of its field ids: give a second form on the page its own. */
  id?: string;
};

type Reply = { ok: boolean; redirect?: string; code?: string; message?: string; errors?: Record<string, string> };

const fields = [
  { name: 'full_name', label: 'Full name', type: 'text', autoComplete: 'name', maxLength: 200 },
  { name: 'contact_number', label: 'Phone', type: 'tel', autoComplete: 'tel', maxLength: 30 },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email', maxLength: 254 },
] as const;

// What the PHP handler's no-JavaScript answer (?form_error=<code>) means, shown when that page loads with scripts.
const CODES: Record<string, string> = {
  invalid: 'Please check the highlighted fields.',
  rate_limited: 'Too many attempts.',
  verify_failed: 'We could not confirm the form was sent by a person.',
  not_configured: 'This form is not set up yet.',
  send_failed: 'Sorry, your enquiry could not be sent.',
  server_error: 'Sorry, your enquiry could not be sent.',
};

const samePath = (a: string, b: string) => a.replace(/\/+$/, '') === b.replace(/\/+$/, '');

// The page's query string, read after hydration ('' on the server), without an effect.
const noChange = () => () => undefined;
const useQuery = () =>
  useSyncExternalStore(
    noChange,
    () => window.location.search,
    () => '',
  );

/** Back from the PHP handler's no-JavaScript answer: ?form_error=<code>&form_fields=<names>. */
function returned(search: string, callUs: string): { message: string; errors: Record<string, string> } {
  const query = new URLSearchParams(search);
  const code = query.get('form_error');
  if (!code) return { message: '', errors: {} };
  const errors: Record<string, string> = {};
  for (const name of (query.get('form_fields') || '').split(',')) {
    if (name) errors[name] = 'Please check this field.';
  }
  return { message: `${CODES[code] ?? CODES.server_error} ${callUs}`, errors };
}

// The API route answers JSON. The PHP handler may answer JSON or redirect (fetch follows it): a redirect to the
// thank-you page is a success, any other answer an error.
async function readReply(res: Response, thankYouPath: string): Promise<Reply> {
  if ((res.headers.get('content-type') || '').includes('application/json')) return (await res.json()) as Reply;
  if (res.redirected && samePath(new URL(res.url).pathname, thankYouPath)) return { ok: true, redirect: thankYouPath };
  return { ok: false };
}

export default function LeadForm({ endpoint, formName, thankYouPath, phone, siteKey, id = 'lead-form' }: Props) {
  const [sending, setSending] = useState(false);
  const [tried, setTried] = useState(false); // a send from this page replaces what the URL reported
  const [sentErrors, setErrors] = useState<Record<string, string>>({});
  const [sentMessage, setMessage] = useState('');
  const callUs = `Please try again, or call us on ${phone}.`;
  const fallback = `Sorry, your enquiry could not be sent. ${callUs}`;
  const fromUrl = returned(useQuery(), callUs);
  const errors = tried ? sentErrors : fromUrl.errors;
  const message = tried ? sentMessage : fromUrl.message;
  const fieldId = (name: string) => `${id}-${name}`;
  const errorId = (name: string) => `${id}-${name}-error`;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    setTried(true);
    setSending(true);
    setErrors({});
    setMessage('');
    fillLeadForm(form);
    rememberLead(form);
    try {
      const data = new FormData(form);
      data.set('token', await recaptchaToken(siteKey));
      const res = await fetch(endpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
      const result = await readReply(res, thankYouPath);
      if (result.ok) {
        window.location.assign(result.redirect || thankYouPath);
        return;
      }
      setErrors(result.errors ?? {});
      setMessage(result.message || fallback);
    } catch {
      setMessage(fallback);
    }
    setSending(false);
  }

  const described = (name: string) => (errors[name] ? errorId(name) : undefined);

  return (
    <form
      id={id}
      method="post"
      action={endpoint}
      data-lead-form=""
      data-form-name={formName}
      onSubmit={onSubmit}
      onFocus={() => void loadRecaptcha(siteKey)?.catch(() => undefined)}
      className="grid gap-4"
    >
      {fields.map((f) => (
        <div key={f.name} className="grid gap-1">
          <label htmlFor={fieldId(f.name)} className="text-sm font-semibold">
            {f.label}
          </label>
          <input
            id={fieldId(f.name)}
            name={f.name}
            type={f.type}
            autoComplete={f.autoComplete}
            maxLength={f.maxLength}
            required
            aria-invalid={errors[f.name] ? true : undefined}
            aria-describedby={described(f.name)}
            className="rounded-md border border-muted/40 bg-white px-3 py-2"
          />
          {errors[f.name] && (
            <p id={errorId(f.name)} className="text-sm text-red-700">
              {errors[f.name]}
            </p>
          )}
        </div>
      ))}
      <div className="grid gap-1">
        <label htmlFor={fieldId('notes')} className="text-sm font-semibold">
          How can we help?
        </label>
        <textarea
          id={fieldId('notes')}
          name="notes"
          rows={4}
          maxLength={5000}
          aria-invalid={errors.notes ? true : undefined}
          aria-describedby={described('notes')}
          className="rounded-md border border-muted/40 bg-white px-3 py-2"
        />
        {errors.notes && (
          <p id={errorId('notes')} className="text-sm text-red-700">
            {errors.notes}
          </p>
        )}
      </div>
      {/* Honeypot: off screen, out of the tab order and hidden from screen readers; inline, so it needs no CSS. */}
      <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
        <label htmlFor={fieldId('honeypot')}>Leave this empty</label>
        <input id={fieldId('honeypot')} name="honeypot" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <input type="hidden" name="token" defaultValue="" />
      {/* The PHP handler (static export) reads it for "Sent from"; the API route takes the name from site.ts. */}
      <input type="hidden" name="form_name" value={formName} />
      <p role="alert" className="text-sm text-red-700 empty:hidden">
        {message}
      </p>
      <noscript>
        <p className="text-sm">If your enquiry does not go through, call us on {phone}.</p>
      </noscript>
      <button
        type="submit"
        disabled={sending}
        className="rounded-md bg-brand px-5 py-3 font-semibold text-brand-ink disabled:opacity-60"
      >
        {sending ? 'Sending…' : 'Send enquiry'}
      </button>
    </form>
  );
}
