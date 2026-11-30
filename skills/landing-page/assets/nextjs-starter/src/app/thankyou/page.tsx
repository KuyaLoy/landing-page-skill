import type { Metadata } from 'next';
import Link from 'next/link';
import ThankYouEvent from '@/components/ThankYouEvent';
import Footer from '@/components/site/Footer';
import Header from '@/components/site/Header';
import { site } from '@/content/site';

// Never in search results or the sitemap; the conversion event fires here once per sent form.
export const metadata: Metadata = {
  title: 'Thank you',
  robots: { index: false, follow: false },
  alternates: { canonical: site.thankYouPath },
};

export default function ThankYou() {
  return (
    <>
      <Header />
      <main data-section="thankyou" className="mx-auto grid max-w-3xl gap-4 px-4 py-24 text-center">
        <h1 className="text-4xl font-bold">Thank you</h1>
        <p className="text-lg text-muted">
          We have your enquiry and will be in touch shortly. If it is urgent, call us on{' '}
          <a href={site.phoneHref} className="font-semibold underline">
            {site.phone}
          </a>
          .
        </p>
        <Link href="/" className="mx-auto w-fit rounded-md bg-brand px-5 py-3 font-semibold text-brand-ink">
          Back to the home page
        </Link>
      </main>
      <Footer />
      <ThankYouEvent />
    </>
  );
}
