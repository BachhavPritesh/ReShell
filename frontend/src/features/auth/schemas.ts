import { z } from 'zod';

const emailField = z
  .string({ error: 'Email is required.' })
  .trim()
  .min(1, { error: 'Email is required.' })
  .email({ error: 'Enter a valid email address.' });

export const loginSchema = z.object({
  email: emailField,
  password: z
    .string({ error: 'Password is required.' })
    .min(8, { error: 'Password must be at least 8 characters.' }),
});

export const registerSchema = z
  .object({
    name: z
      .string({ error: 'Full name is required.' })
      .trim()
      .min(2, { error: 'Enter your full name.' })
      .max(60, { error: 'Name is too long.' }),
    email: emailField,
    phone: z
      .string({ error: 'Phone number is required.' })
      .trim()
      .regex(/^[6-9]\d{9}$/, {
        error: 'Enter a valid 10-digit Indian mobile number.',
      }),
    password: z
      .string({ error: 'Password is required.' })
      .min(8, { error: 'Use at least 8 characters.' })
      .max(72, { error: 'Password is too long.' })
      .regex(/[A-Za-z]/, { error: 'Password must contain a letter.' })
      .regex(/\d/, { error: 'Password must contain a number.' }),
    confirmPassword: z.string({ error: 'Confirm your password.' }),
    acceptedTerms: z.boolean().refine((value) => value, {
      error: 'Please accept the terms to continue.',
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    error: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export const forgotPasswordSchema = z.object({
  email: emailField,
});

export const otpSchema = z.object({
  code: z
    .string({ error: 'Enter the 6-digit code.' })
    .regex(/^\d{6}$/, { error: 'Enter the complete 6-digit code.' }),
});

export type LoginForm = z.infer<typeof loginSchema>;
export type RegisterForm = z.infer<typeof registerSchema>;
export type ForgotPasswordForm = z.infer<typeof forgotPasswordSchema>;
export type OtpForm = z.infer<typeof otpSchema>;
