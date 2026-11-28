import { z } from 'zod';
import { ORDER_STATUSES } from './order.model';
import { objectIdSchema } from '../products/product.validation';

export const orderIdParamSchema = z.object({ id: objectIdSchema });

export const shippingAddressSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(100),
  phone: z.string().trim().min(6, 'Phone number is required').max(20),
  addressLine1: z.string().trim().min(4, 'Address line is required').max(200),
  addressLine2: z.string().trim().max(200).optional().default(''),
  city: z.string().trim().min(2, 'City is required').max(80),
  state: z.string().trim().min(2, 'State is required').max(80),
  postalCode: z.string().trim().min(3, 'Postal code is required').max(20),
});

export const createOrderSchema = z.object({
  productId: objectIdSchema,
  shippingAddress: shippingAddressSchema,
  note: z.string().trim().max(500).optional().default(''),
});

export const rejectOrderSchema = z.object({
  reason: z.string().trim().max(300).optional().default(''),
});

export const listOrdersQuerySchema = z.object({
  role: z.enum(['buyer', 'seller']).optional(),
  status: z.enum(ORDER_STATUSES).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});
