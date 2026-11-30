import JsonLd from '@/components/JsonLd';
import LeadForm from '@/components/LeadForm';
import Footer from '@/components/site/Footer';
import Header from '@/components/site/Header';
import { home } from '@/content/home';
import { leadForm, site } from '@/content/site';
import { leadEndpoint } from '@/lib/lead-endpoint';

// A sample page: replace the sections with the design's. Each section root keeps a data-section="<slug>" so the
// look check can measure it.
export default function Home() {
  return (
    <>
      <Header />
      <main>
        <section data-section="hero" className="bg-surface">
          <div className="mx-auto grid max-w-6xl gap-6 px-4 py-16 md:py-24">
            <h1 className="max-w-3xl text-4xl font-bold md:text-5xl">{home.hero.heading}</h1>
            <p className="max-w-2xl text-lg text-muted">{home.hero.intro}</p>
            <a href="#lead-form" className="w-fit rounded-md bg-brand px-5 py-3 font-semibold text-brand-ink">
              {home.hero.cta}
            </a>
          </div>
        </section>
        <section data-section="enquiry" aria-labelledby="enquiry-heading">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-16 md:grid-cols-2">
            <div>
              <h2 id="enquiry-heading" className="text-3xl font-bold">
                {home.form.heading}
              </h2>
              <p className="mt-3 text-muted">{home.form.intro}</p>
            </div>
            <LeadForm
              endpoint={leadEndpoint()}
              formName={leadForm.name}
              thankYouPath={site.thankYouPath}
              phone={site.phone}
              siteKey={process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY}
            />
          </div>
        </section>
      </main>
      <Footer />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'LocalBusiness',
          name: site.name,
          url: `${site.url}/`,
          telephone: site.phone,
          email: site.email,
          image: `${site.url}/images/og-image.png`,
        }}
      />
    </>
  );
}
