export const APP_NAME = 'ReSell';

export const DEMO_CREDENTIALS = {
  email: 'demo@resell.app',
  password: 'demo1234',
} as const;

export const OTP_CODE = '123456';

export const IMAGE_BLURHASH = 'L6Pj0^i_.AyE_3t7t7R**0o#DgR4';

export const MAX_LISTING_IMAGES = 8;

export const LISTING_LIMITS = {
  titleMin: 3,
  titleMax: 80,
  descriptionMin: 20,
  descriptionMax: 1000,
  priceMax: 1_000_000,
  bioMax: 160,
} as const;

export const CURRENT_USER_ID = 'me';

export const MOCK_DELAY = {
  min: 250,
  max: 600,
} as const;

export const CONDITION_OPTIONS = [
  'Like New',
  'Excellent',
  'Good',
  'Fair',
] as const;

export const SORT_OPTIONS = [
  { label: 'Recently added', value: 'recent' },
  { label: 'Price: low to high', value: 'price-asc' },
  { label: 'Price: high to low', value: 'price-desc' },
  { label: 'Most popular', value: 'popular' },
] as const;
