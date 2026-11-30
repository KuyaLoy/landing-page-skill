'use client';

import { useState, type FormEvent } from 'react';
import { fillLeadForm, rememberLead } from '@/lib/attribution';
import { loadRecaptcha, recaptchaToken } from '@/lib/recaptcha-client';

// The lead form. Posts to the API route (Node) or to the PHP mail handler (static export): the same field names
// for both. Without JavaScript it is a plain post; with it, inline errors and no page reload until success.

type Props = {
  endpoint: string;
  formName: string;
  thankYouPath: string;
  phone: string;
  siteKey?: string;
};

type Reply = { ok: boolean; redirect?: string; message?: string; errors?: Record<string, string> };

const isThankYou = (url: URL, thankYouPath: string) =>
  url.pathname.replace(/\/+$/, '') === thankYouPath.replace(/\/+$/, '');

// The API route answers JSON. The PHP handler may answer JSON or redirect (fetch follows it): a redirect to the
// thank-you page is a success, any other answer an error.
async function readReply(res: Response, thankYouPath: string): Promise<Reply> {
  if ((res.headers.get('content-type') || '').includes('application/json')) return (await res.json()) as Reply;
  if (res.redirected && isThankYou(new URL(res.url), thankYouPath)) return { ok: true, redirect: thankYouPath };
  return { ok: false };
}

const fields = [
  { name: 'full_name', label: 'Full name', type: 'text', autoComplete: 'name', required: true },
  { name: 'contact_number', label: 'Phone', type: 'tel', autoComplete: 'tel', required: true },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email', required: true },
] as const;

export default function LeadForm({ endpoint, formName, thankYouPath, phone, siteKey }: Props) {
  const [sending, setSending] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const fallback = `Sorry, your enquiry could not be sent. Please try again, or call us on ${phone}.`;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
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

  const errorId = (name: string) => `${name}-error`;

  return (
    <form
      id="lead-form"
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
          <label htmlFor={f.name} className="text-sm font-semibold">
            {f.label}
          </label>
          <input
            id={f.name}
            name={f.name}
            type={f.type}
            autoComplete={f.autoComplete}
            required={f.required}
            aria-invalid={errors[f.name] ? true : undefined}
            aria-describedby={errors[f.name] ? errorId(f.name) : undefined}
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
        <label htmlFor="notes" className="text-sm font-semibold">
          How can we help?
        </label>
        <textarea id="notes" name="notes" rows={4} className="rounded-md border border-muted/40 bg-white px-3 py-2" />
      </div>
      {/* Honeypot: hidden from people and screen readers; a bot that fills it gets no email sent. */}
      <div aria-hidden="true" className="honeypot">
        <label htmlFor="honeypot">Leave this empty</label>
        <input id="honeypot" name="honeypot" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <input type="hidden" name="token" defaultValue="" />
      <p role="alert" className="text-sm text-red-700 empty:hidden">
        {message}
      </p>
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
