import type { NextConfig } from 'next';

// BUILD_MODE picks the deploy shape (the landing-page skill's references/deploy.md):
//   unset       `next start` (local work, Vercel)
//   standalone  a Node app on cPanel ("Setup Node.js App"): .next/standalone/server.js
//   export      static files for any host; the lead form posts to the PHP mail handler copied into php/
const mode = process.env.BUILD_MODE ?? '';
const isExport = mode === 'export';

// Report-Only first: watch the browser console on live, then enforce. Open to https: hosts so tags (GTM, GA4,
// Meta) work without an allowlist; it still blocks plugins, framing by other sites and form or base hijacking.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https:",
  "style-src 'self' 'unsafe-inline' https:",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data: https:",
  "connect-src 'self' https:",
  "frame-src https:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ');

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
  { key: 'Content-Security-Policy-Report-Only', value: csp },
];
const noindex = [{ key: 'X-Robots-Tag', value: 'noindex' }];

const nextConfig: NextConfig = {
  output: isExport ? 'export' : mode === 'standalone' ? 'standalone' : undefined,
  // The API route is named route.node.ts: a static export leaves it out, as it can hold no server code.
  pageExtensions: isExport ? ['tsx', 'ts'] : ['tsx', 'ts', 'node.ts'],
  trailingSlash: true,
  poweredByHeader: false,
  images: isExport ? { unoptimized: true } : { formats: ['image/avif', 'image/webp'] },
  // A static export gets the same headers from php/.htaccess (next.config headers don't apply to it).
  ...(isExport
    ? {}
    : {
        async headers() {
          return [
            { source: '/:path*', headers: securityHeaders },
            { source: '/thankyou/', headers: noindex },
            { source: '/form-error/', headers: noindex },
          ];
        },
      }),
};

export default nextConfig;
