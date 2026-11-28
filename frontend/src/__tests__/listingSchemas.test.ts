import {
  listingFormSchema,
  listingInfoSchema,
  listingLocationSchema,
  listingPhotosSchema,
  listingPricingSchema,
  toCreateListingInput,
} from '@/features/listings/listingSchemas';

describe('listingInfoSchema', () => {
  const validInfo = {
    title: 'iPhone 13 128GB Midnight',
    description: 'Clean unit with box, cable, and 89% battery health.',
    category: 'mobiles',
    brand: 'Apple',
    condition: 'Excellent',
  };

  test('accepts valid listing info', () => {
    expect(listingInfoSchema.safeParse(validInfo).success).toBe(true);
  });

  test('rejects short title, short description, invalid category or condition', () => {
    expect(
      listingInfoSchema.safeParse({
        title: 'Ab',
        description: 'Too short',
        category: 'invalid',
        brand: '',
        condition: 'Broken',
      }).success,
    ).toBe(false);
  });
});

describe('listingPricingSchema', () => {
  test('accepts valid selling price without original price', () => {
    const result = listingPricingSchema.safeParse({
      price: '28000',
      originalPrice: '',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.price).toBe(28000);
      expect(result.data.originalPrice).toBeUndefined();
    }
  });

  test('rejects original price below selling price', () => {
    expect(
      listingPricingSchema.safeParse({
        price: '5000',
        originalPrice: '4000',
      }).success,
    ).toBe(false);
  });

  test('rejects non-numeric or over-limit prices', () => {
    expect(
      listingPricingSchema.safeParse({ price: '500.5', originalPrice: '' })
        .success,
    ).toBe(false);
    expect(
      listingPricingSchema.safeParse({ price: '1000001', originalPrice: '' })
        .success,
    ).toBe(false);
  });
});

describe('listingPhotosSchema & listingLocationSchema', () => {
  test('requires at least one photo and caps at 8', () => {
    expect(listingPhotosSchema.safeParse({ images: [] }).success).toBe(false);
    expect(
      listingPhotosSchema.safeParse({ images: ['https://example.com/1.jpg'] })
        .success,
    ).toBe(true);
    expect(
      listingPhotosSchema.safeParse({
        images: Array.from({ length: 9 }, (_, i) => `img-${i}`),
      }).success,
    ).toBe(false);
  });

  test('validates city and state', () => {
    expect(
      listingLocationSchema.safeParse({
        city: 'Mumbai',
        state: 'Maharashtra',
      }).success,
    ).toBe(true);
    expect(
      listingLocationSchema.safeParse({
        city: 'Thane',
        state: 'Maharashtra',
      }).success,
    ).toBe(true);
    expect(
      listingLocationSchema.safeParse({
        city: '',
        state: '',
      }).success,
    ).toBe(false);
  });
});

describe('toCreateListingInput', () => {
  test('maps validated form output to CreateListingInput', () => {
    const parsed = listingFormSchema.parse({
      title: 'Sony Headphones',
      description: 'Wireless noise-cancelling headphones in great shape.',
      category: 'electronics',
      brand: 'Sony',
      condition: 'Like New',
      price: '3500',
      originalPrice: '5999',
      images: ['https://example.com/sony.jpg'],
      city: 'Pune',
      state: 'Maharashtra',
    });

    const input = toCreateListingInput(parsed);
    expect(input.price).toBe(3500);
    expect(input.originalPrice).toBe(5999);
    expect(input.location).toEqual({ city: 'Pune', state: 'Maharashtra' });
    expect(input.specs).toEqual([
      { label: 'Brand', value: 'Sony' },
      { label: 'Condition', value: 'Like New' },
    ]);
  });
});
