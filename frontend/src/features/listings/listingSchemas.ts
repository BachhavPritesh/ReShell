import { z } from 'zod';

import { CATEGORIES } from '@/constants/categories';
import {
  CONDITION_OPTIONS,
  LISTING_LIMITS,
  MAX_LISTING_IMAGES,
} from '@/constants/config';
import type {
  CategoryId,
  Condition,
  CreateListingInput,
  ProductSpec,
} from '@/types';

/**
 * Category and condition values arrive from chips/segments as strings, so the
 * schema narrows them at the boundary instead of forcing form defaults to lie
 * about their type with an empty-string cast.
 */
const categoryField = z
  .string({ error: 'Choose a category.' })
  .refine(
    (value): value is CategoryId =>
      CATEGORIES.some((category) => category.id === value),
    { error: 'Choose a category.' },
  );

const conditionField = z
  .string({ error: 'Choose a condition.' })
  .refine(
    (value): value is Condition =>
      CONDITION_OPTIONS.some((option) => option === value),
    { error: 'Choose a condition.' },
  );

const priceField = z
  .string({ error: 'Enter a selling price.' })
  .trim()
  .min(1, { error: 'Enter a selling price.' })
  .regex(/^\d+$/, { error: 'Use whole rupees only.' })
  .transform(Number)
  .refine((value) => value >= 1, { error: 'Price must be at least ₹1.' })
  .refine((value) => value <= LISTING_LIMITS.priceMax, {
    error: 'Price must be ₹10,00,000 or less.',
  });

const originalPriceField = z
  .string()
  .trim()
  .refine((value) => value === '' || /^\d+$/.test(value), {
    error: 'Use whole rupees only.',
  })
  .transform((value) => (value === '' ? undefined : Number(value)))
  .refine((value) => value === undefined || value >= 1, {
    error: 'Original price must be at least ₹1.',
  })
  .refine((value) => value === undefined || value <= LISTING_LIMITS.priceMax, {
    error: 'Original price must be ₹10,00,000 or less.',
  });

const infoFields = z.object({
  title: z
    .string({ error: 'Enter a title.' })
    .trim()
    .min(LISTING_LIMITS.titleMin, {
      error: `Title must be at least ${LISTING_LIMITS.titleMin} characters.`,
    })
    .max(LISTING_LIMITS.titleMax, {
      error: `Title must be ${LISTING_LIMITS.titleMax} characters or less.`,
    }),
  description: z
    .string({ error: 'Enter a description.' })
    .trim()
    .min(LISTING_LIMITS.descriptionMin, {
      error: `Description must be at least ${LISTING_LIMITS.descriptionMin} characters.`,
    })
    .max(LISTING_LIMITS.descriptionMax, {
      error: `Description must be ${LISTING_LIMITS.descriptionMax} characters or less.`,
    }),
  category: categoryField,
  brand: z
    .string({ error: 'Enter a brand.' })
    .trim()
    .min(1, { error: 'Enter a brand.' })
    .max(40, { error: 'Brand must be 40 characters or less.' }),
  condition: conditionField,
});

const pricingFields = z.object({
  price: priceField,
  originalPrice: originalPriceField,
});

const photosFields = z.object({
  images: z
    .array(z.string())
    .min(1, { error: 'Add at least one photo.' })
    .max(MAX_LISTING_IMAGES, {
      error: `You can add up to ${MAX_LISTING_IMAGES} photos.`,
    }),
});

const locationFields = z.object({
  city: z
    .string({ error: 'Choose or detect a city.' })
    .trim()
    .min(2, { error: 'Choose or detect a city.' }),
  state: z
    .string({ error: 'Choose or detect a state.' })
    .trim()
    .min(2, { error: 'Choose or detect a state.' }),
});

export const listingInfoSchema = infoFields;

export const listingPricingSchema = pricingFields.refine(
  (data) => data.originalPrice === undefined || data.originalPrice >= data.price,
  {
    error: 'Original price must be at least the selling price.',
    path: ['originalPrice'],
  },
);

export const listingPhotosSchema = photosFields;
export const listingLocationSchema = locationFields;

export const listingFormSchema = z
  .object({
    ...infoFields.shape,
    ...pricingFields.shape,
    ...photosFields.shape,
    ...locationFields.shape,
  })
  .refine(
    (data) =>
      data.originalPrice === undefined || data.originalPrice >= data.price,
    {
      error: 'Original price must be at least the selling price.',
      path: ['originalPrice'],
    },
  );

export type ListingInfoInput = z.input<typeof listingInfoSchema>;
export type ListingInfoOutput = z.output<typeof listingInfoSchema>;
export type ListingPricingInput = z.input<typeof listingPricingSchema>;
export type ListingPricingOutput = z.output<typeof listingPricingSchema>;
export type ListingFormInput = z.input<typeof listingFormSchema>;
export type ListingFormOutput = z.output<typeof listingFormSchema>;

export function toCreateListingInput(
  values: ListingFormOutput,
  existingSpecs?: ProductSpec[],
): CreateListingInput {
  const specs =
    existingSpecs && existingSpecs.length > 0
      ? existingSpecs
      : [
          { label: 'Brand', value: values.brand },
          { label: 'Condition', value: values.condition },
        ];

  return {
    title: values.title,
    description: values.description,
    price: values.price,
    originalPrice: values.originalPrice,
    category: values.category,
    brand: values.brand,
    condition: values.condition,
    images: values.images,
    location: { city: values.city, state: values.state },
    specs,
  };
}
