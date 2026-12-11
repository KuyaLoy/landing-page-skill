import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import Attribution from '@/components/Attribution';
import { AnalyticsHead, AnalyticsNoScript } from '@/components/Analytics';
import { home } from '@/content/home';
import { site } from '@/content/site';
import { applyTokens } from '@/lib/tokens';
import './globals.css';

const title = applyTokens(home.title); // SEO text takes the global values too ({phone}, never the typed number)
const description = applyTokens(home.description);

// Self-hosted at build time, only the weights the design uses, swap so text shows at once.
const body = Inter({ subsets: ['latin'], weight: ['400', '600', '700'], display: 'swap', variable: '--font-body' });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: title, template: `%s | ${site.name}` },
  description,
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: site.locale,
    url: '/',
    siteName: site.name,
    title,
    description,
    images: [{ url: '/images/og-image.png', width: 1200, height: 630, alt: site.name }],
  },
  twitter: { card: 'summary_large_image', title, description },
};

export const viewport: Viewport = { themeColor: site.brandColour };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang={site.lang} className={body.variable}>
      <body className="bg-white font-sans text-ink antialiased">
        <AnalyticsNoScript />
        {children}
        <Attribution />
        <AnalyticsHead />
      </body>
    </html>
  );
}
