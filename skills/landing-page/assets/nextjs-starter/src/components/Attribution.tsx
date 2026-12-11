'use client';

import { useEffect } from 'react';
import { startAttribution } from '@/lib/attribution';

// Records where the visitor came from and what they did, once per page load (root layout). The settings (days,
// consent: "auto" reads Google Consent Mode, "banner" for a banner without it, "none" for no banner) are
// `attribution` in src/content/site.ts.
export default function Attribution() {
  useEffect(() => startAttribution(), []);
  return null;
}
