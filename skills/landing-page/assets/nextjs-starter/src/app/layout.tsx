import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import Attribution from '@/components/Attribution';
import { AnalyticsHead, AnalyticsNoScript } from '@/components/Analytics';
import { home } from '@/content/home';
import { site } from '@/content/site';
import './globals.css';

// Self-hosted at build time, only the weights the design uses, swap so text shows at once.
const body = Inter({ subsets: ['latin'], weight: ['400', '600', '700'], display: 'swap', variable: '--font-body' });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: home.title, template: `%s | ${site.name}` },
  description: home.description,
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: site.locale,
    url: '/',
    siteName: site.name,
    title: home.title,
    description: home.description,
    images: [{ url: '/images/og-image.png', width: 1200, height: 630, alt: site.name }],
  },
  twitter: { card: 'summary_large_image', title: home.title, description: home.description },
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
