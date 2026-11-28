import { z } from 'zod';

import { LISTING_LIMITS } from '@/constants/config';

/**
 * Accepts common Indian mobile formats (`+91 98765 43210`, `098765 43210`,
 * `9876543210`) while validating the underlying 10-digit number.
 */
function normalizeIndianPhone(value: string): string {
  const digits = value.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
}

export const profileSchema = z.object({
  name: z
    .string({ error: 'Full name is required.' })
    .trim()
    .min(2, { error: 'Enter at least 2 characters.' })
    .max(60, { error: 'Name is too long.' }),
  email: z
    .string({ error: 'Email is required.' })
    .trim()
    .min(1, { error: 'Email is required.' })
    .email({ error: 'Enter a valid email address.' }),
  phone: z
    .string({ error: 'Phone number is required.' })
    .trim()
    .min(1, { error: 'Phone number is required.' })
    .refine(
      (value) =>
        /^[+\d\s()-]+$/.test(value) &&
        /^[6-9]\d{9}$/.test(normalizeIndianPhone(value)),
      { error: 'Enter a valid 10-digit Indian mobile number.' },
    ),
  city: z
    .string({ error: 'City is required.' })
    .trim()
    .min(2, { error: 'Enter your city.' }),
  state: z
    .string({ error: 'State is required.' })
    .trim()
    .min(2, { error: 'Enter your state.' }),
  bio: z
    .string()
    .trim()
    .max(LISTING_LIMITS.bioMax, {
      error: `Bio must be ${LISTING_LIMITS.bioMax} characters or fewer.`,
    }),
  avatarUrl: z.string(),
});

export type ProfileForm = z.infer<typeof profileSchema>;
export type ProfileFormInput = z.input<typeof profileSchema>;
