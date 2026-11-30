'use client';

import { useEffect } from 'react';
import { startAttribution } from '@/lib/attribution';

// Records where the visitor came from, once per page load (root layout). Consent: "auto" reads Google Consent Mode;
// set "banner" for a banner without Consent Mode, "none" for no banner (attribution.ts).
export default function Attribution() {
  useEffect(() => startAttribution({ days: 90, consent: 'auto' }), []);
  return null;
}
