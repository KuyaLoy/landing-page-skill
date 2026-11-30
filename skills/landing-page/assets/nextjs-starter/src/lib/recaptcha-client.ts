// reCAPTCHA v3 in the browser: Google's script loads on the first touch of the form (not on every page view), and
// a fresh token is asked for at submit.
type Grecaptcha = {
  ready: (cb: () => void) => void;
  execute: (siteKey: string, options: { action: string }) => Promise<string>;
};

declare global {
  interface Window {
    grecaptcha?: Grecaptcha;
  }
}

let loading: Promise<void> | null = null;

export function loadRecaptcha(siteKey?: string): Promise<void> | null {
  if (!siteKey || typeof document === 'undefined') return null;
  if (!loading) {
    loading = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(siteKey)}`;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        loading = null;
        reject(new Error('reCAPTCHA did not load'));
      };
      document.head.appendChild(script);
    });
  }
  return loading;
}

export async function recaptchaToken(siteKey?: string): Promise<string> {
  if (!siteKey) return '';
  await loadRecaptcha(siteKey);
  const g = window.grecaptcha;
  if (!g) throw new Error('reCAPTCHA is not available');
  await new Promise<void>((resolve) => g.ready(resolve));
  return g.execute(siteKey, { action: 'lead' });
}
