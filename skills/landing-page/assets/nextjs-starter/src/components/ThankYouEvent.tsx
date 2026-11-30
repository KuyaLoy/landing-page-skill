'use client';

import { useEffect } from 'react';
import { pushLeadEvent } from '@/lib/attribution';

// The conversion: one generate_lead in the dataLayer per sent form (a refresh or a direct visit pushes nothing).
export default function ThankYouEvent() {
  useEffect(() => pushLeadEvent(), []);
  return null;
}
