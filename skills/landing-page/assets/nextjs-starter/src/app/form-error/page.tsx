import type { Metadata } from 'next';
import Link from 'next/link';
import Footer from '@/components/site/Footer';
import Header from '@/components/site/Header';
import { site } from '@/content/site';

// Where a form sent without JavaScript lands when it could not be sent (with JavaScript, errors show inline).
export const metadata: Metadata = {
  title: 'Your enquiry was not sent',
  robots: { index: false, follow: false },
};

export default function FormError() {
  return (
    <>
      <Header />
      <main data-section="form-error" className="mx-auto grid max-w-3xl gap-4 px-4 py-24 text-center">
        <h1 className="text-4xl font-bold">Your enquiry was not sent</h1>
        <p className="text-lg text-muted">
          Please go back and check your details, or call us on{' '}
          <a href={site.phoneHref} className="font-semibold underline">
            {site.phone}
          </a>
          .
        </p>
        <Link href="/#lead-form" className="mx-auto w-fit rounded-md bg-brand px-5 py-3 font-semibold text-brand-ink">
          Back to the form
        </Link>
      </main>
      <Footer />
    </>
  );
}
