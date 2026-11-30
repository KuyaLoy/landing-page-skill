import Link from 'next/link';
import Footer from '@/components/site/Footer';
import Header from '@/components/site/Header';

export default function NotFound() {
  return (
    <>
      <Header />
      <main data-section="not-found" className="mx-auto grid max-w-3xl gap-4 px-4 py-24 text-center">
        <h1 className="text-4xl font-bold">Page not found</h1>
        <p className="text-lg text-muted">The page you were looking for is not here.</p>
        <Link href="/" className="mx-auto w-fit rounded-md bg-brand px-5 py-3 font-semibold text-brand-ink">
          Back to the home page
        </Link>
      </main>
      <Footer />
    </>
  );
}
