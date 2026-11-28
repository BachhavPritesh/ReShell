import { describe, expect, it } from 'vitest';
import { api, auth, createCategory, createProduct, registerUser } from './helpers';

const SAMPLE_ADDRESS = {
  fullName: 'Riya Kapoor',
  phone: '+91 98765 43210',
  addressLine1: '42 Linking Road, Bandra West',
  addressLine2: 'Near National College',
  city: 'Mumbai',
  state: 'Maharashtra',
  postalCode: '400050',
};

describe('Direct buy & orders', () => {
  it('lets a buyer submit a buy request with shipping address and seller accept it', async () => {
    const seller = await registerUser();
    const buyer = await registerUser();
    const category = await createCategory('Electronics');
    const product = await createProduct(seller.user.id, category._id.toString());

    const created = await api
      .post('/api/v1/orders')
      .set(auth(buyer.token))
      .send({
        productId: product._id.toString(),
        shippingAddress: SAMPLE_ADDRESS,
        note: 'Please pack carefully',
      });

    expect(created.status).toBe(201);
    expect(created.body.data.order.status).toBe('pending');
    expect(created.body.data.order.shippingAddress.city).toBe('Mumbai');

    const orderId = created.body.data.order.id as string;

    // Duplicate pending request by same buyer is rejected
    const duplicate = await api
      .post('/api/v1/orders')
      .set(auth(buyer.token))
      .send({
        productId: product._id.toString(),
        shippingAddress: SAMPLE_ADDRESS,
      });
    expect(duplicate.status).toBe(409);

    // Seller received a "New buy request" notification
    const sellerNotifs = await api
      .get('/api/v1/notifications')
      .set(auth(seller.token));
    expect(sellerNotifs.status).toBe(200);
    expect(sellerNotifs.body.data.notifications).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: 'order',
          title: 'New buy request',
        }),
      ]),
    );

    // Seller sees incoming request
    const sellerList = await api
      .get('/api/v1/orders?role=seller')
      .set(auth(seller.token));
    expect(sellerList.status).toBe(200);
    expect(sellerList.body.data.items).toHaveLength(1);

    // Seller accepts request
    const accepted = await api
      .patch(`/api/v1/orders/${orderId}/accept`)
      .set(auth(seller.token));
    expect(accepted.status).toBe(200);
    expect(accepted.body.data.order.status).toBe('accepted');

    // Buyer received an "Order accepted!" notification
    const buyerNotifs = await api
      .get('/api/v1/notifications')
      .set(auth(buyer.token));
    expect(buyerNotifs.status).toBe(200);
    expect(buyerNotifs.body.data.notifications).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: 'order',
          title: 'Order accepted!',
        }),
      ]),
    );

    // Product is now marked sold
    const productRes = await api
      .get(`/api/v1/products/${product._id}`)
      .set(auth(seller.token));
    expect(productRes.status).toBe(200);
    expect(productRes.body.data.product.status).toBe('sold');

    // Buyer sees accepted order in their cart/orders
    const buyerAccepted = await api
      .get('/api/v1/orders?role=buyer&status=accepted')
      .set(auth(buyer.token));
    expect(buyerAccepted.status).toBe(200);
    expect(buyerAccepted.body.data.items).toHaveLength(1);
    expect(buyerAccepted.body.data.items[0].id).toBe(orderId);
  });

  it('auto-declines competing pending requests when one is accepted', async () => {
    const seller = await registerUser();
    const buyerOne = await registerUser();
    const buyerTwo = await registerUser();
    const category = await createCategory('Mobiles');
    const product = await createProduct(seller.user.id, category._id.toString());

    const first = await api
      .post('/api/v1/orders')
      .set(auth(buyerOne.token))
      .send({ productId: product._id.toString(), shippingAddress: SAMPLE_ADDRESS });
    const second = await api
      .post('/api/v1/orders')
      .set(auth(buyerTwo.token))
      .send({ productId: product._id.toString(), shippingAddress: SAMPLE_ADDRESS });

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);

    const accept = await api
      .patch(`/api/v1/orders/${first.body.data.order.id}/accept`)
      .set(auth(seller.token));
    expect(accept.status).toBe(200);

    const secondOrder = await api
      .get(`/api/v1/orders/${second.body.data.order.id}`)
      .set(auth(buyerTwo.token));
    expect(secondOrder.status).toBe(200);
    expect(secondOrder.body.data.order.status).toBe('rejected');
  });

  it('lets a seller decline or a buyer cancel a pending request', async () => {
    const seller = await registerUser();
    const buyer = await registerUser();
    const category = await createCategory('Books');
    const product = await createProduct(seller.user.id, category._id.toString());

    const created = await api
      .post('/api/v1/orders')
      .set(auth(buyer.token))
      .send({ productId: product._id.toString(), shippingAddress: SAMPLE_ADDRESS });
    const orderId = created.body.data.order.id as string;

    const declined = await api
      .patch(`/api/v1/orders/${orderId}/reject`)
      .set(auth(seller.token))
      .send({ reason: 'Out of town this week' });
    expect(declined.status).toBe(200);
    expect(declined.body.data.order.status).toBe('rejected');

    // Buyer can submit a new request after decline and cancel it
    const second = await api
      .post('/api/v1/orders')
      .set(auth(buyer.token))
      .send({ productId: product._id.toString(), shippingAddress: SAMPLE_ADDRESS });
    expect(second.status).toBe(201);

    const cancelled = await api
      .patch(`/api/v1/orders/${second.body.data.order.id}/cancel`)
      .set(auth(buyer.token));
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.data.order.status).toBe('cancelled');
  });

  it('prevents buying your own listing', async () => {
    const seller = await registerUser();
    const category = await createCategory('Sports');
    const product = await createProduct(seller.user.id, category._id.toString());

    const res = await api
      .post('/api/v1/orders')
      .set(auth(seller.token))
      .send({ productId: product._id.toString(), shippingAddress: SAMPLE_ADDRESS });
    expect(res.status).toBe(400);
  });
});
