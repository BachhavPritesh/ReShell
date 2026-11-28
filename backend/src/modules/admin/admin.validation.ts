import { z } from 'zod';
import {
  REPORT_STATUSES,
  REPORT_TARGET_TYPES,
} from '../reports/report.model';

export const adminIdParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid identifier'),
});

export const adminReportsQuerySchema = z.object({
  status: z.enum(REPORT_STATUSES).optional(),
  targetType: z.enum(REPORT_TARGET_TYPES).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const adminUpdateReportSchema = z.object({
  status: z.enum(REPORT_STATUSES),
  resolutionNote: z.string().trim().max(1000).optional(),
});

export const moderateProductSchema = z.object({
  action: z.enum(['hide', 'restore', 'delete', 'feature', 'unfeature']),
  reason: z.string().trim().max(500).optional(),
});

export const suspendUserSchema = z.object({
  suspend: z.boolean().optional().default(true),
  reason: z.string().trim().max(500).optional(),
});

export const adminUsersQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  status: z.enum(['active', 'suspended', 'deactivated']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
