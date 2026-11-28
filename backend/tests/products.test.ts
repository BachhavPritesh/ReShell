import { describe, expect, it } from 'vitest';
import {
  ONE_PIXEL_PNG,
  api,
  auth,
  createCategory,
  createProduct,
  registerUser,
} from './helpers';

const baseProduct = {
  title: 'iPhone 13 128GB Midnight',
  description: 'Barely used iPhone with box, cable, and a spare case included.',
  price: 42000,
  condition: 'like_new',
  brand: 'Apple',
  location: { city: 'Mumbai', state: 'Maharashtra' },
  images: [{ url: '/uploads/products/test-image.png', publicId: 'local:products/test-image.png' }],
};

describe('Products', () => {
  it('creates a listing for the authenticated seller', async () => {
    const seller = await registerUser();
    const category = await createCategory('Mobiles');

    const response = await api
      .post('/api/v1/products')
      .set(auth(seller.token))
      .send({ ...baseProduct, category: category._id.toString() });

    expect(response.status).toBe(201);
    expect(response.body.data.product.title).toBe(baseProduct.title);
    expect(response.body.data.product.seller.id).toBe(seller.user.id);
    expect(response.body.data.product.status).toBe('active');
  });

  it('enforces listing ownership on update and delete', async () => {
    const owner = await registerUser();
    const other = await registerUser();
    const category = await createCategory('Mobiles');
    const product = await createProduct(owner.user.id, category._id.toString());

    const update = await api
      .patch(`/api/v1/products/${product._id}`)
      .set(auth(other.token))
      .send({ price: 500 });
    expect(update.status).toBe(403);

    const remove = await api
      .delete(`/api/v1/products/${product._id}`)
      .set(auth(other.token));
    expect(remove.status).toBe(403);

    const ownerUpdate = await api
      .patch(`/api/v1/products/${product._id}`)
      .set(auth(owner.token))
      .send({ price: 500 });
    expect(ownerUpdate.status).toBe(200);
    expect(ownerUpdate.body.data.product.price).toBe(500);
  });

  it('searches and filters active listings', async () => {
    const seller = await registerUser();
    const mobiles = await createCategory('Mobiles');
    const computers = await createCategory('Computers');

    await createProduct(seller.user.id, mobiles._id.toString(), {
      title: 'iPhone 13 Midnight',
      price: 42000,
      condition: 'like_new',
      location: { city: 'Mumbai', state: 'Maharashtra' },
    });
    await createProduct(seller.user.id, computers._id.toString(), {
      title: 'MacBook Air M1',
      price: 62000,
      condition: 'good',
      location: { city: 'Bengaluru', state: 'Karnataka' },
    });
    await createProduct(seller.user.id, mobiles._id.toString(), {
      title: 'Samsung Galaxy S22',
      price: 30000,
      condition: 'fair',
      location: { city: 'Mumbai', state: 'Maharashtra' },
    });

    const search = await api.get('/api/v1/products').query({ q: 'iPhone' });
    expect(search.status).toBe(200);
    expect(search.body.data.items).toHaveLength(1);
    expect(search.body.data.items[0].title).toContain('iPhone');

    const categoryFilter = await api
      .get('/api/v1/products')
      .query({ category: 'mobiles' });
    expect(categoryFilter.body.data.items).toHaveLength(2);

    const priceFilter = await api
      .get('/api/v1/products')
      .query({ minPrice: 35000, maxPrice: 65000, sort: 'price_asc' });
    expect(priceFilter.body.data.items.map((item: { price: number }) => item.price)).toEqual([
      42000, 62000,
    ]);

    const conditionFilter = await api
      .get('/api/v1/products')
      .query({ condition: 'fair' });
    expect(conditionFilter.body.data.items).toHaveLength(1);

    const cityFilter = await api.get('/api/v1/products').query({ city: 'Bengaluru' });
    expect(cityFilter.body.data.items).toHaveLength(1);
  });

  it('marks a listing sold and hides/unhides it', async () => {
    const seller = await registerUser();
    const category = await createCategory('Mobiles');
    const product = await createProduct(seller.user.id, category._id.toString());

    const sold = await api
      .patch(`/api/v1/products/${product._id}/sold`)
      .set(auth(seller.token));
    expect(sold.status).toBe(200);
    expect(sold.body.data.product.status).toBe('sold');

    const hideSold = await api
      .patch(`/api/v1/products/${product._id}/hide`)
      .set(auth(seller.token));
    expect(hideSold.status).toBe(422);

    const second = await createProduct(seller.user.id, category._id.toString());
    const hide = await api
      .patch(`/api/v1/products/${second._id}/hide`)
      .set(auth(seller.token));
    expect(hide.status).toBe(200);
    expect(hide.body.data.product.status).toBe('hidden');

    const publicView = await api.get(`/api/v1/products/${second._id}`);
    expect(publicView.status).toBe(404);

    const unhide = await api
      .patch(`/api/v1/products/${second._id}/unhide`)
      .set(auth(seller.token));
    expect(unhide.status).toBe(200);
    expect(unhide.body.data.product.status).toBe('active');
  });

  it('uploads listing images securely', async () => {
    const seller = await registerUser();

    const response = await api
      .post('/api/v1/products/images')
      .set(auth(seller.token))
      .attach('images', ONE_PIXEL_PNG, {
        filename: 'pixel.png',
        contentType: 'image/png',
      });

    expect(response.status).toBe(201);
    expect(response.body.data.images).toHaveLength(1);
    expect(response.body.data.images[0].url).toMatch(/^\/uploads\/products\//);
    expect(response.body.data.images[0].publicId).toMatch(/^local:products\//);
  });

  it('rejects untrusted image URLs and validation errors', async () => {
    const seller = await registerUser();
    const category = await createCategory('Mobiles');

    const badImages = await api
      .post('/api/v1/products')
      .set(auth(seller.token))
      .send({
        ...baseProduct,
        category: category._id.toString(),
        images: ['https://evil.example.com/tracker.png'],
      });
    expect(badImages.status).toBe(422);

    const badInput = await api
      .post('/api/v1/products')
      .set(auth(seller.token))
      .send({
        ...baseProduct,
        title: 'x',
        category: category._id.toString(),
      });
    expect(badInput.status).toBe(422);
  });

  it('returns my listings including hidden ones', async () => {
    const seller = await registerUser();
    const category = await createCategory('Mobiles');
    const active = await createProduct(seller.user.id, category._id.toString());
    const hidden = await createProduct(seller.user.id, category._id.toString(), {
      status: 'hidden',
    });

    const response = await api
      .get('/api/v1/products/my/listings')
      .set(auth(seller.token));

    expect(response.status).toBe(200);
    const ids = response.body.data.items.map((item: { id: string }) => item.id);
    expect(ids).toContain(active._id.toString());
    expect(ids).toContain(hidden._id.toString());
  });
});
