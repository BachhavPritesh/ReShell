import { z } from 'zod';
import { PRODUCT_CONDITIONS, PRODUCT_STATUSES } from './product.model';

export const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, 'Invalid identifier');

export const productIdParamSchema = z.object({ id: objectIdSchema });

const imageInputSchema = z.union([
  z.string().min(1),
  z.object({ url: z.string().min(1), publicId: z.string().optional() }),
]);

const locationSchema = z.object({
  city: z.string().trim().max(80).optional(),
  state: z.string().trim().max(80).optional(),
});

const specSchema = z.object({
  label: z.string().trim().min(1).max(60),
  value: z.string().trim().min(1).max(120),
});

const originalPriceSchema = z.preprocess(
  (value) => (value === '' || value === null ? null : value),
  z.union([z.coerce.number().min(0).max(1_000_000_000), z.null()]).optional(),
);

export const createProductSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(120),
  description: z
    .string()
    .trim()
    .min(10, 'Description must be at least 10 characters')
    .max(2000),
  price: z.coerce.number().min(0).max(1_000_000_000),
  originalPrice: originalPriceSchema,
  category: objectIdSchema,
  images: z.array(imageInputSchema).max(8).optional().default([]),
  condition: z.enum(PRODUCT_CONDITIONS),
  brand: z.string().trim().max(80).optional().default(''),
  location: locationSchema.optional().default({}),
  specs: z.array(specSchema).max(20).optional().default([]),
});

export const updateProductSchema = z
  .object({
    title: z.string().trim().min(3).max(120).optional(),
    description: z.string().trim().min(10).max(2000).optional(),
    price: z.coerce.number().min(0).max(1_000_000_000).optional(),
    originalPrice: originalPriceSchema,
    category: objectIdSchema.optional(),
    images: z.array(imageInputSchema).max(8).optional(),
    condition: z.enum(PRODUCT_CONDITIONS).optional(),
    brand: z.string().trim().max(80).optional(),
    location: locationSchema.optional(),
    specs: z.array(specSchema).max(20).optional(),
    removeImagePublicIds: z.array(z.string().max(300)).max(8).optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'At least one field is required',
  });

function csvArray<T extends z.ZodTypeAny>(item: T) {
  return z.preprocess((value) => {
    if (value === undefined || value === null || value === '') return undefined;
    if (Array.isArray(value)) return value;
    if (typeof value === 'string') {
      return value
        .split(',')
        .map((entry) => entry.trim())
        .filter(Boolean);
    }
    return value;
  }, z.array(item).optional());
}

const booleanQuery = z.preprocess((value) => {
  if (value === true || value === 'true') return true;
  if (value === false || value === 'false') return false;
  return undefined;
}, z.boolean().optional());

export const listProductsQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.string().trim().max(120).optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  condition: csvArray(z.enum(PRODUCT_CONDITIONS)),
  city: z.string().trim().max(80).optional(),
  brand: z.string().trim().max(80).optional(),
  seller: objectIdSchema.optional(),
  featured: booleanQuery,
  sort: z
    .enum(['newest', 'oldest', 'price_asc', 'price_desc', 'popular', 'relevance'])
    .default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const myListingsQuerySchema = z.object({
  status: z.enum(PRODUCT_STATUSES).optional(),
  sort: z.enum(['newest', 'oldest', 'price_asc', 'price_desc', 'popular']).default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
