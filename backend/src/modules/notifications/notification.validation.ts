import { z } from 'zod';

export const notificationIdParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid notification id'),
});

export const notificationListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  unreadOnly: z.preprocess(
    (value) => (value === 'true' || value === true ? true : undefined),
    z.boolean().optional(),
  ),
});

export const pushTokenSchema = z.object({
  token: z.string().trim().min(10).max(500),
});
