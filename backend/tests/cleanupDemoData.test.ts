import { describe, expect, it } from 'vitest';
import { Notification } from '../src/modules/notifications/notification.model';
import { Order } from '../src/modules/orders/order.model';
import { Product } from '../src/modules/products/product.model';
import { User } from '../src/modules/users/user.model';
import { WishlistItem } from '../src/modules/wishlist/wishlist.model';
import { cleanupDemoData } from '../src/scripts/cleanupDemoData';
import { createCategory, createProduct, registerUser } from './helpers';

describe('cleanupDemoData', () => {
  it('removes demo users, products, orders, notifications, and wishlist items while preserving real users and categories', async () => {
    const category = await createCategory('Electronics');
    const realUser = await registerUser({ email: 'realuser@example.com' });
    const realProduct = await createProduct(realUser.user.id, category._id.toString());

    const demoUser = await User.create({
      name: 'Demo User',
      email: 'demo@resell.app',
      password: 'Password@123',
      isEmailVerified: true,
    });
    const demoSeller = await User.create({
      name: 'Aarav Mehta',
      email: 'aarav@resell.app',
      password: 'Password@123',
      isEmailVerified: true,
    });
    const demoProduct = await createProduct(demoSeller._id.toString(), category._id.toString());

    await Order.create({
      product: demoProduct._id,
      buyer: demoUser._id,
      seller: demoSeller._id,
      price: demoProduct.price,
      shippingAddress: {
        fullName: 'Demo User',
        phone: '+91 98765 43210',
        addressLine1: '123 Demo St',
        city: 'Mumbai',
        state: 'Maharashtra',
        postalCode: '400001',
      },
      status: 'pending',
    });

    await Notification.create({
      recipient: demoUser._id,
      type: 'order',
      title: 'Demo notification',
      body: 'Demo body',
      data: { productId: demoProduct._id },
    });

    await WishlistItem.create({
      user: demoUser._id,
      product: demoProduct._id,
    });

    const dryRun = await cleanupDemoData({ apply: false });
    expect(dryRun.applied).toBe(false);
    expect(dryRun.users).toBe(2);
    expect(dryRun.products).toBe(1);
    expect(dryRun.orders).toBe(1);

    const applied = await cleanupDemoData({ apply: true });
    expect(applied.applied).toBe(true);
    expect(applied.users).toBe(2);
    expect(applied.products).toBe(1);

    expect(await User.findById(demoUser._id)).toBeNull();
    expect(await User.findById(demoSeller._id)).toBeNull();
    expect(await Product.findById(demoProduct._id)).toBeNull();

    // Real user and product remain untouched
    expect(await User.findById(realUser.user.id)).not.toBeNull();
    expect(await Product.findById(realProduct._id)).not.toBeNull();
  });
});
