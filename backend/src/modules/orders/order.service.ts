import type { QueryFilter } from 'mongoose';
import type { z } from 'zod';
import { emitToUser } from '../../sockets/emitter';
import { ApiError } from '../../utils/ApiError';
import { buildPaginationMeta, getPagination } from '../../utils/pagination';
import { createNotification } from '../notifications/notification.service';
import { Product } from '../products/product.model';
import { User } from '../users/user.model';
import { Order, type IOrder, type OrderDocument } from './order.model';
import type { createOrderSchema, listOrdersQuerySchema } from './order.validation';

type CreateOrderInput = z.infer<typeof createOrderSchema>;
type ListOrdersQuery = z.infer<typeof listOrdersQuerySchema>;

const USER_FIELDS = 'name avatar rating reviewCount isEmailVerified location createdAt';
const PRODUCT_FIELDS = 'title price originalPrice images condition location status category seller createdAt';

function populateOrder(orderId: string) {
  return Order.findById(orderId)
    .populate({
      path: 'product',
      select: PRODUCT_FIELDS,
      populate: { path: 'category', select: 'name slug icon' },
    })
    .populate('buyer', USER_FIELDS)
    .populate('seller', USER_FIELDS);
}

function idOf(value: OrderDocument['buyer'] | OrderDocument['seller']): string {
  const ref = value as unknown as { _id?: unknown } | string;
  return String(typeof ref === 'object' && ref?._id ? ref._id : ref);
}

export async function createOrder(buyerId: string, input: CreateOrderInput) {
  const product = await Product.findById(input.productId);
  if (!product || product.status === 'deleted') {
    throw ApiError.notFound('Listing not found');
  }
  if (product.status !== 'active') {
    throw ApiError.conflict('This item is no longer available for purchase');
  }

  const sellerId = product.seller.toString();
  if (sellerId === buyerId) {
    throw ApiError.badRequest('You cannot buy your own listing');
  }

  const existingPending = await Order.findOne({
    product: product._id,
    buyer: buyerId,
    status: 'pending',
  });
  if (existingPending) {
    throw ApiError.conflict('You already have a pending buy request for this item');
  }

  const buyer = await User.findById(buyerId).select('name');

  const order = await Order.create({
    product: product._id,
    buyer: buyerId,
    seller: product.seller,
    price: product.price,
    shippingAddress: input.shippingAddress,
    note: input.note ?? '',
    status: 'pending',
  });

  const populated = await populateOrder(order._id.toString());

  await createNotification({
    recipient: sellerId,
    type: 'order',
    title: 'New buy request',
    body: `${buyer?.name ?? 'A buyer'} requested to buy "${product.title}"`,
    data: { orderId: order._id, productId: product._id },
  });

  emitToUser(sellerId, 'order:created', { orderId: order._id.toString() });
  emitToUser(buyerId, 'order:created', { orderId: order._id.toString() });

  return populated;
}

export async function listOrders(userId: string, query: ListOrdersQuery) {
  const { page, limit, skip } = getPagination(query, 50, 100);
  const filter: QueryFilter<IOrder> = {};

  if (query.role === 'buyer') {
    filter.buyer = userId;
  } else if (query.role === 'seller') {
    filter.seller = userId;
  } else {
    filter.$or = [{ buyer: userId }, { seller: userId }];
  }

  if (query.status) {
    filter.status = query.status;
  }

  const [items, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate({
        path: 'product',
        select: PRODUCT_FIELDS,
        populate: { path: 'category', select: 'name slug icon' },
      })
      .populate('buyer', USER_FIELDS)
      .populate('seller', USER_FIELDS),
    Order.countDocuments(filter),
  ]);

  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function getOrderById(userId: string, orderId: string) {
  const order = await populateOrder(orderId);
  if (!order) throw ApiError.notFound('Order not found');

  const buyerId = idOf(order.buyer);
  const sellerId = idOf(order.seller);
  if (buyerId !== userId && sellerId !== userId) {
    throw ApiError.forbidden('You do not have access to this order');
  }

  return order;
}

export async function acceptOrder(sellerId: string, orderId: string) {
  const order = await Order.findById(orderId);
  if (!order) throw ApiError.notFound('Order not found');
  if (order.seller.toString() !== sellerId) {
    throw ApiError.forbidden('Only the seller can accept this request');
  }
  if (order.status !== 'pending') {
    throw ApiError.conflict(`Order is already ${order.status}`);
  }

  const product = await Product.findById(order.product);
  if (!product || product.status === 'deleted') {
    throw ApiError.notFound('Listing not found');
  }
  if (product.status !== 'active') {
    throw ApiError.conflict('This listing is no longer active');
  }

  const now = new Date();
  order.status = 'accepted';
  order.acceptedAt = now;
  await order.save();

  product.status = 'sold';
  product.soldAt = now;
  await product.save();

  // Auto-decline competing pending requests for the same listing.
  const otherPending = await Order.find({
    product: product._id,
    _id: { $ne: order._id },
    status: 'pending',
  });

  if (otherPending.length > 0) {
    await Order.updateMany(
      { _id: { $in: otherPending.map((item) => item._id) } },
      {
        $set: {
          status: 'rejected',
          rejectedAt: now,
          rejectionReason: 'Item was sold to another buyer',
        },
      },
    );

    await Promise.all(
      otherPending.map(async (other) => {
        const otherBuyerId = other.buyer.toString();
        await createNotification({
          recipient: otherBuyerId,
          type: 'order',
          title: 'Request declined',
          body: `"${product.title}" was sold to another buyer.`,
          data: { orderId: other._id, productId: product._id },
        });
        emitToUser(otherBuyerId, 'order:updated', { orderId: other._id.toString() });
      }),
    );
  }

  const seller = await User.findById(sellerId).select('name');
  const buyerId = order.buyer.toString();

  await createNotification({
    recipient: buyerId,
    type: 'order',
    title: 'Order accepted!',
    body: `${seller?.name ?? 'The seller'} accepted your request for "${product.title}". It is now in your cart.`,
    data: { orderId: order._id, productId: product._id },
  });

  emitToUser(buyerId, 'order:updated', { orderId: order._id.toString() });
  emitToUser(sellerId, 'order:updated', { orderId: order._id.toString() });

  return populateOrder(order._id.toString());
}

export async function rejectOrder(sellerId: string, orderId: string, reason = '') {
  const order = await Order.findById(orderId);
  if (!order) throw ApiError.notFound('Order not found');
  if (order.seller.toString() !== sellerId) {
    throw ApiError.forbidden('Only the seller can decline this request');
  }
  if (order.status !== 'pending') {
    throw ApiError.conflict(`Order is already ${order.status}`);
  }

  order.status = 'rejected';
  order.rejectedAt = new Date();
  order.rejectionReason = reason;
  await order.save();

  const product = await Product.findById(order.product).select('title');
  const buyerId = order.buyer.toString();

  await createNotification({
    recipient: buyerId,
    type: 'order',
    title: 'Request declined',
    body: reason
      ? `Your request for "${product?.title ?? 'item'}" was declined: ${reason}`
      : `Your request for "${product?.title ?? 'item'}" was declined by the seller.`,
    data: { orderId: order._id, productId: order.product },
  });

  emitToUser(buyerId, 'order:updated', { orderId: order._id.toString() });
  emitToUser(sellerId, 'order:updated', { orderId: order._id.toString() });

  return populateOrder(order._id.toString());
}

export async function cancelOrder(buyerId: string, orderId: string) {
  const order = await Order.findById(orderId);
  if (!order) throw ApiError.notFound('Order not found');
  if (order.buyer.toString() !== buyerId) {
    throw ApiError.forbidden('Only the buyer can cancel this request');
  }
  if (order.status !== 'pending') {
    throw ApiError.conflict(`Cannot cancel an order that is ${order.status}`);
  }

  order.status = 'cancelled';
  await order.save();

  const sellerId = order.seller.toString();
  emitToUser(buyerId, 'order:updated', { orderId: order._id.toString() });
  emitToUser(sellerId, 'order:updated', { orderId: order._id.toString() });

  return populateOrder(order._id.toString());
}
