import { z } from 'zod';

export const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, 'Invalid identifier');

export const userIdParamSchema = z.object({ id: objectIdSchema });

const locationSchema = z.object({
  city: z.string().trim().max(80).optional(),
  state: z.string().trim().max(80).optional(),
});

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(60).optional(),
    bio: z.string().trim().max(160).optional(),
    phone: z.string().trim().max(20).optional(),
    location: locationSchema.optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'At least one profile field is required',
  });

export const sellerListingsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
