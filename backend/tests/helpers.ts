import request from 'supertest';
import { createApp } from '../src/app';
import { Category } from '../src/modules/categories/category.model';
import { Product } from '../src/modules/products/product.model';
import { User } from '../src/modules/users/user.model';
import { slugify } from '../src/utils/slugify';

export const app = createApp();
export const api = request(app);

export const TEST_IMAGE = {
  url: '/uploads/products/test-image.png',
  publicId: 'local:products/test-image.png',
};

export const ONE_PIXEL_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

interface RegisterOverrides {
  name?: string;
  email?: string;
  password?: string;
  phone?: string;
}

let counter = 0;

export async function registerUser(overrides: RegisterOverrides = {}) {
  counter += 1;
  const data = {
    name: 'Test User',
    email: `user${counter}-${Date.now()}@example.com`,
    password: 'Password123',
    ...overrides,
  };

  const response = await api.post('/api/v1/auth/register').send(data);
  if (response.status !== 201) {
    throw new Error(`Registration failed (${response.status}): ${JSON.stringify(response.body)}`);
  }

  return {
    ...data,
    token: response.body.data.tokens.accessToken as string,
    refreshToken: response.body.data.tokens.refreshToken as string,
    user: response.body.data.user as { id: string; name: string; email: string },
  };
}

export async function createAdmin(
  email = 'admin@example.com',
  password = 'Admin12345',
) {
  await User.create({
    name: 'Test Admin',
    email,
    password,
    role: 'admin',
    isEmailVerified: true,
  });

  const response = await api.post('/api/v1/auth/login').send({ email, password });
  if (response.status !== 200) {
    throw new Error(`Admin login failed: ${JSON.stringify(response.body)}`);
  }

  return {
    token: response.body.data.tokens.accessToken as string,
    user: response.body.data.user as { id: string; email: string },
  };
}

export async function createCategory(name = 'Electronics') {
  return Category.create({ name, slug: slugify(name), isActive: true });
}

export async function createProduct(
  sellerId: string,
  categoryId: string,
  overrides: Record<string, unknown> = {},
) {
  return Product.create({
    title: 'Test Listing',
    description: 'A valid listing description used by the test suite.',
    price: 1000,
    category: categoryId,
    condition: 'good',
    brand: 'TestBrand',
    seller: sellerId,
    images: [TEST_IMAGE],
    location: { city: 'Mumbai', state: 'Maharashtra' },
    ...overrides,
  });
}

export function auth(token: string) {
  return { Authorization: `Bearer ${token}` };
}
