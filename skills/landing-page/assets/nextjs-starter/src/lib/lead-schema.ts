import 'server-only';
import { z } from 'zod';
import { leadForm } from '@/content/site';

// The lead form's fields: the same names, caps and rules as the PHP landing boilerplate's form handler, so either
// endpoint takes the same form.
export const leadSchema = z.object({
  full_name: z.string().trim().min(1, 'Please enter your name.').max(200, 'Please shorten your name.'),
  contact_number: z
    .string()
    .transform((v) => v.replace(/\D+/g, ''))
    // +61 412 345 678, 0061 ... and +61 (0)412 ... are 0412 345 678.
    .transform((v) => v.replace(/^(?:0011|00)?610?(?=[23478]\d{8}$)/, '0'))
    .refine((v) => leadForm.phonePattern.test(v), leadForm.phoneError),
  email: z
    .string()
    .trim()
    .max(254, 'Please check your email address.')
    .pipe(z.email('Please enter a valid email address.')),
  notes: z.string().trim().max(5000, 'Please shorten your message.').default(''),
});

export type Lead = z.infer<typeof leadSchema>;

/** Field errors as { field: message }, the first message per field. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'form');
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
