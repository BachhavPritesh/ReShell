import { describe, expect, it } from 'vitest';
import { api, auth, createCategory, createProduct, registerUser } from './helpers';

describe('Wishlist', () => {
  it('adds, checks, lists, and removes a wishlist item', async () => {
    const seller = await registerUser();
    const buyer = await registerUser();
    const category = await createCategory('Mobiles');
    const product = await createProduct(seller.user.id, category._id.toString());

    const add = await api
      .post(`/api/v1/wishlist/${product._id}`)
      .set(auth(buyer.token));
    expect(add.status).toBe(201);
    expect(add.body.data.item.product.id).toBe(product._id.toString());

    const check = await api
      .get(`/api/v1/wishlist/${product._id}`)
      .set(auth(buyer.token));
    expect(check.status).toBe(200);
    expect(check.body.data.wishlisted).toBe(true);

    const list = await api.get('/api/v1/wishlist').set(auth(buyer.token));
    expect(list.status).toBe(200);
    expect(list.body.data.items).toHaveLength(1);

    const remove = await api
      .delete(`/api/v1/wishlist/${product._id}`)
      .set(auth(buyer.token));
    expect(remove.status).toBe(200);
    expect(remove.body.data.removed).toBe(true);

    const after = await api
      .get(`/api/v1/wishlist/${product._id}`)
      .set(auth(buyer.token));
    expect(after.body.data.wishlisted).toBe(false);
  });

  it('prevents duplicate wishlist entries', async () => {
    const seller = await registerUser();
    const buyer = await registerUser();
    const category = await createCategory('Mobiles');
    const product = await createProduct(seller.user.id, category._id.toString());

    await api.post(`/api/v1/wishlist/${product._id}`).set(auth(buyer.token));
    const duplicate = await api
      .post(`/api/v1/wishlist/${product._id}`)
      .set(auth(buyer.token));

    expect(duplicate.status).toBe(201);

    const list = await api.get('/api/v1/wishlist').set(auth(buyer.token));
    expect(list.body.data.items).toHaveLength(1);
  });

  it('requires authentication', async () => {
    const response = await api.get('/api/v1/wishlist');
    expect(response.status).toBe(401);
  });
});
