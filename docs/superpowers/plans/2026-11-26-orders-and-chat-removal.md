# Orders + Chat Removal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove chat end-to-end, replace it with a buyer/seller order flow (request → approve/reject/cancel with delivery details), add a `reserved` listing state, and remove all demo/seed data from the codebase and local persistence.

**Architecture:** A new `orders` module owns order documents, lifecycle transitions, notifications, and `order:updated` socket events. Product status gains `reserved`; only `active` products can be requested. The Chats tab becomes Orders. Seed-backed Zustand stores initialize empty with a persist migration. A dry-run-first cleanup script removes existing demo rows from MongoDB.

**Tech Stack:** Express 5 + Zod 4 + Mongoose 9 + Socket.IO + Vitest (backend); Expo SDK 58 + Expo Router + React Query + Zustand + react-hook-form + zod + Jest (frontend).

**Spec:** `docs/superpowers/specs/2026-11-26-orders-and-chat-removal-design.md`

---

## Global Constraints

- No payment processing. The order is a purchase request only.
- One pending order per listing, enforced by a partial unique index and atomic product reserve.
- Buyer cannot order their own listing.
- Only `active` products can be requested. `reserved`, `sold`, `hidden`, `deleted` → `409`.
- Seller cannot edit, hide, delete, or manually mark a reserved listing sold. They must approve/reject the pending order.
- Reserved listings are visible by direct product detail to all viewers, with Buy disabled and a “Reserved” label. They are excluded from Browse/Search because listing queries stay `status: 'active'`.
- Notifications: seller on request; buyer on approve/reject; seller on buyer cancel; buyer on admin moderation cancel.
- Order notifications are informational only and have **no** frontend target/deep link.
- Demo cleanup is dry-run by default. **Never run the cleanup script with `--apply` without explicit user approval.**
- Keep categories and the admin account (configuration, not demo data).
- Backend commands: `npm test -- <file>`, `npm run typecheck`, `npm run build`.
- Frontend commands: `npx jest <file> --runInBand`, `npx tsc --noEmit`, `npx expo lint`.
- Baseline note: the repo has an initial commit, but `backend/`, `docs/`, and `frontend/` are currently untracked and there is no `.gitignore`. Checkpoints below use verification commands. If commits are desired, first add a `.gitignore` and commit the baseline; do not `git add backend/` blindly because it contains `node_modules/`.

---

## File Structure Map

### Backend — new

- `backend/src/modules/orders/order.model.ts` — schema, statuses, indexes, JSON transform.
- `backend/src/modules/orders/order.validation.ts` — Zod schemas for create/list/params.
- `backend/src/modules/orders/order.service.ts` — create/list/summary/detail/approve/reject/cancel, notifications, socket emit.
- `backend/src/modules/orders/order.controller.ts` — Express handlers.
- `backend/src/modules/orders/order.routes.ts` — authenticated routes.
- `backend/src/scripts/cleanupDemoData.ts` — dry-run-first demo cleanup.
- `backend/tests/orders.test.ts` — order API + lifecycle tests.
- `backend/tests/cleanupDemoData.test.ts` — cleanup selection test.

### Backend — modified

- `backend/src/routes.ts` — mount `/orders`; remove `/chat` in Phase 3.
- `backend/src/modules/products/product.model.ts` — add `reserved`.
- `backend/src/modules/products/product.service.ts` — reserved visibility + seller mutation blocks.
- `backend/src/modules/admin/admin.service.ts` — remove conversation stat; cancel pending orders on moderation hide/delete.
- `backend/src/modules/notifications/notification.model.ts` — add `order`/`orderId`; remove `message`/`conversationId`.
- `backend/src/sockets/socket.ts` — remove chat handlers in Phase 3.
- `backend/src/sockets/emitter.ts` — remove `emitToConversation` in Phase 3.
- `backend/src/docs/openapi.ts` — remove chat paths/schemas; add orders; update notification schema.
- `backend/src/scripts/seed.ts` — remove demo seeding.
- `backend/package.json` — add `cleanup:demo`.

### Backend — deleted (Phase 3/4)

- `backend/src/modules/chat/**`
- `backend/tests/chat.test.ts`
- `backend/src/scripts/seedDemo.ts`

### Frontend — new

- `frontend/src/types/order.ts`
- `frontend/src/services/orderService.ts`
- `frontend/src/hooks/queries/useOrders.ts`
- `frontend/src/hooks/mutations/useOrderMutations.ts`
- `frontend/src/app/(tabs)/orders.tsx`
- `frontend/src/app/orders/[id].tsx`
- `frontend/src/features/orders/OrdersScreen.tsx`
- `frontend/src/features/orders/OrderCard.tsx`
- `frontend/src/features/orders/OrderDetailScreen.tsx`
- `frontend/src/features/orders/OrderStatusBadge.tsx`
- `frontend/src/features/orders/BuySheet.tsx`
- `frontend/src/features/orders/buySchema.ts`
- `frontend/src/__tests__/orderMappers.test.ts`
- `frontend/src/__tests__/buySchema.test.ts`

### Frontend — modified

- `frontend/src/types/index.ts`, `types/product.ts`, `types/notification.ts`
- `frontend/src/services/mappers.ts`, `services/index.ts`, `services/socket.ts`
- `frontend/src/hooks/queryKeys.ts`, `hooks/index.ts`, `hooks/mutations/useListingMutations.ts`
- `frontend/src/components/navigation/AppTabBar.tsx`
- `frontend/src/app/(tabs)/_layout.tsx`, `app/_layout.tsx`
- `frontend/src/features/products/ProductDetailsScreen.tsx`
- `frontend/src/features/listings/MyListingsScreen.tsx`
- `frontend/src/features/profile/ProfileScreen.tsx`
- `frontend/src/features/notifications/NotificationsScreen.tsx`
- `frontend/src/components/notifications/NotificationItem.tsx`
- `frontend/src/components/product/ProductCard.tsx`
- `frontend/src/providers/BackendSync.tsx`
- `frontend/src/store/favoritesStore.ts`, `store/notificationsStore.ts`, `store/listingsStore.ts`
- `frontend/src/__tests__/stores.test.ts`

### Frontend — deleted

- `frontend/src/app/(tabs)/chats.tsx`
- `frontend/src/app/chat/[id].tsx`
- `frontend/src/features/chat/**`
- `frontend/src/components/chat/**`
- `frontend/src/hooks/mutations/useChatMutations.ts`
- `frontend/src/hooks/queries/useChat.ts`
- `frontend/src/services/chatService.ts`
- `frontend/src/store/chatStore.ts`, `store/typingStore.ts`
- `frontend/src/types/chat.ts`
- `frontend/src/data/seed/**`
- `frontend/src/data/mockDb.ts`
- `frontend/src/__tests__/chatStore.test.ts`

---

## Phase 1 — Backend Orders (additive; chat still works)

### Task 1: Order model, validation, create/list/detail/summary

**Files:**
- Create: `backend/src/modules/orders/order.model.ts`
- Create: `backend/src/modules/orders/order.validation.ts`
- Create: `backend/src/modules/orders/order.service.ts`
- Create: `backend/src/modules/orders/order.controller.ts`
- Create: `backend/src/modules/orders/order.routes.ts`
- Modify: `backend/src/routes.ts`
- Modify: `backend/src/modules/notifications/notification.model.ts`
- Create: `backend/tests/orders.test.ts`

- [ ] **Step 1: Write the failing order API tests**

Create `backend/tests/orders.test.ts`:

```ts
import { describe, expect, it } from 'vitest';

import { Notification } from '../src/modules/notifications/notification.model';
import { Product } from '../src/modules/products/product.model';
import {
  api,
  auth,
  createCategory,
  createProduct,
  registerUser,
} from './helpers';

const delivery = {
  addressLine1: '12 MG Road',
  city: 'Pune',
  state: 'Maharashtra',
  postalCode: '411001',
  phone: '+91 98765 43210',
};

async function setup() {
  const seller = await registerUser({ name: 'Seller' });
  const buyer = await registerUser({ name: 'Buyer' });
  const category = await createCategory('Orders Category');
  const product = await createProduct(seller.user.id, category._id.toString(), {
    title: 'Order Test Phone',
    price: 15000,
  });
  return { seller, buyer, category, product };
}

async function createPendingOrder() {
  const context = await setup();
  const response = await api
    .post('/api/v1/orders')
    .set(auth(context.buyer.token))
    .send({ productId: context.product.id, delivery });
  expect(response.status).toBe(201);
  return { ...context, order: response.body.data.order };
}

describe('orders', () => {
  it('creates a pending order, reserves the listing, and notifies the seller', async () => {
    const { seller, buyer, product } = await setup();

    const response = await api
      .post('/api/v1/orders')
      .set(auth(buyer.token))
      .send({ productId: product.id, delivery });

    expect(response.status).toBe(201);
    expect(response.body.data.order.status).toBe('pending');
    expect(response.body.data.order.buyer.id).toBe(buyer.user.id);
    expect(response.body.data.order.seller.id).toBe(seller.user.id);
    expect(response.body.data.order.amount).toBe(15000);

    const updated = await Product.findById(product._id);
    expect(updated?.status).toBe('reserved');

    const notification = await Notification.findOne({
      recipient: seller.user.id,
      type: 'order',
    });
    expect(notification?.title).toBe('New order request');
  });

  it('rejects buying your own listing', async () => {
    const { seller, product } = await setup();
    const response = await api
      .post('/api/v1/orders')
      .set(auth(seller.token))
      .send({ productId: product.id, delivery });
    expect(response.status).toBe(422);
  });

  it('rejects a second pending request for the same listing', async () => {
    const { buyer, product } = await setup();
    const secondBuyer = await registerUser({ name: 'Second Buyer' });

    const first = await api
      .post('/api/v1/orders')
      .set(auth(buyer.token))
      .send({ productId: product.id, delivery });
    expect(first.status).toBe(201);

    const second = await api
      .post('/api/v1/orders')
      .set(auth(secondBuyer.token))
      .send({ productId: product.id, delivery });
    expect(second.status).toBe(409);
    expect((await Product.findById(product._id))?.status).toBe('reserved');
  });

  it('validates delivery details', async () => {
    const { buyer, product } = await setup();
    const response = await api
      .post('/api/v1/orders')
      .set(auth(buyer.token))
      .send({ productId: product.id, delivery: { city: 'Pune' } });
    expect(response.status).toBe(422);
  });

  it('lists buying and selling orders by role', async () => {
    const { seller, buyer } = await createPendingOrder();
    const outsider = await registerUser({ name: 'Outsider' });

    const buying = await api
      .get('/api/v1/orders?role=buying')
      .set(auth(buyer.token));
    expect(buying.status).toBe(200);
    expect(buying.body.data.items).toHaveLength(1);
    expect(buying.body.data.items[0].buyer.id).toBe(buyer.user.id);

    const selling = await api
      .get('/api/v1/orders?role=selling')
      .set(auth(seller.token));
    expect(selling.status).toBe(200);
    expect(selling.body.data.items).toHaveLength(1);
    expect(selling.body.data.items[0].seller.id).toBe(seller.user.id);

    const empty = await api
      .get('/api/v1/orders?role=buying')
      .set(auth(outsider.token));
    expect(empty.body.data.items).toHaveLength(0);
  });

  it('returns pending order counts', async () => {
    const { seller, buyer } = await createPendingOrder();
    const response = await api
      .get('/api/v1/orders/summary')
      .set(auth(buyer.token));
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({ pendingBuying: 1, pendingSelling: 0 });

    const sellerResponse = await api
      .get('/api/v1/orders/summary')
      .set(auth(seller.token));
    expect(sellerResponse.body.data).toEqual({
      pendingBuying: 0,
      pendingSelling: 1,
    });
  });

  it('hides an order from outsiders', async () => {
    const { order } = await createPendingOrder();
    const outsider = await registerUser({ name: 'Outsider' });
    const response = await api
      .get(`/api/v1/orders/${order.id}`)
      .set(auth(outsider.token));
    expect(response.status).toBe(403);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `cd backend && npm test -- tests/orders.test.ts`

Expected: FAIL — `POST /api/v1/orders` returns 404 because the route does not exist.

- [ ] **Step 3: Add the order model**

Create `backend/src/modules/orders/order.model.ts`:

```ts
import { Schema, Types, model, type HydratedDocument, type Model } from 'mongoose';

import { applyJsonTransform } from '../../utils/mongoose';

export const ORDER_STATUSES = ['pending', 'confirmed', 'rejected', 'cancelled'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface IDeliveryDetails {
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
  phone: string;
}

export interface IOrder {
  product: Types.ObjectId;
  buyer: Types.ObjectId;
  seller: Types.ObjectId;
  amount: number;
  delivery: IDeliveryDetails;
  note?: string;
  status: OrderStatus;
  respondedAt?: Date | null;
  cancelledAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export type OrderDocument = HydratedDocument<IOrder>;
export type OrderModel = Model<IOrder>;

const deliverySchema = new Schema<IDeliveryDetails>(
  {
    addressLine1: { type: String, required: true, trim: true, maxlength: 200 },
    addressLine2: { type: String, trim: true, maxlength: 200, default: '' },
    city: { type: String, required: true, trim: true, maxlength: 80 },
    state: { type: String, required: true, trim: true, maxlength: 80 },
    postalCode: { type: String, required: true, trim: true, maxlength: 12 },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
  },
  { _id: false },
);

const orderSchema = new Schema<IOrder, OrderModel>(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    buyer: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    seller: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    amount: { type: Number, required: true, min: 0 },
    delivery: { type: deliverySchema, required: true },
    note: { type: String, trim: true, maxlength: 300, default: '' },
    status: { type: String, enum: ORDER_STATUSES, default: 'pending', index: true },
    respondedAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
  },
  { timestamps: true },
);

orderSchema.index({ buyer: 1, createdAt: -1 });
orderSchema.index({ seller: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index(
  { product: 1 },
  { unique: true, partialFilterExpression: { status: 'pending' } },
);

applyJsonTransform(orderSchema);

export const Order = model<IOrder, OrderModel>('Order', orderSchema);
```

- [ ] **Step 4: Add validation**

Create `backend/src/modules/orders/order.validation.ts`:

```ts
import { z } from 'zod';

import { ORDER_STATUSES } from './order.model';

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid id');

const deliverySchema = z.object({
  addressLine1: z.string().trim().min(3).max(200),
  addressLine2: z.string().trim().max(200).optional(),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  postalCode: z
    .string()
    .trim()
    .min(3)
    .max(12)
    .regex(/^[A-Za-z0-9\s-]+$/, 'Invalid postal code'),
  phone: z
    .string()
    .trim()
    .min(7)
    .max(20)
    .regex(/^\+?[0-9\s-]{7,20}$/, 'Invalid phone number'),
});

export const createOrderSchema = z.object({
  productId: objectIdSchema,
  delivery: deliverySchema,
  note: z.string().trim().max(300).optional(),
});

export const orderIdParamSchema = z.object({
  id: objectIdSchema,
});

export const listOrdersQuerySchema = z.object({
  role: z.enum(['buying', 'selling']).default('buying'),
  status: z.enum(ORDER_STATUSES).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
```

- [ ] **Step 5: Add the notification model changes**

Modify `backend/src/modules/notifications/notification.model.ts` to add the
order type/data now, but keep `message` and `conversationId` until Task 11 so
the still-existing chat module compiles:

```ts
export const NOTIFICATION_TYPES = [
  'message',
  'listing',
  'product',
  'system',
  'moderation',
  'order',
] as const;
```

Replace `INotificationData` with:

```ts
export interface INotificationData {
  conversationId?: Types.ObjectId | null;
  orderId?: Types.ObjectId | null;
  productId?: Types.ObjectId | null;
  reportId?: Types.ObjectId | null;
}
```

Replace `notificationDataSchema` with:

```ts
const notificationDataSchema = new Schema<INotificationData>(
  {
    conversationId: { type: Schema.Types.ObjectId, ref: 'Conversation', default: null },
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', default: null },
    productId: { type: Schema.Types.ObjectId, ref: 'Product', default: null },
    reportId: { type: Schema.Types.ObjectId, ref: 'Report', default: null },
  },
  { _id: false },
);
```

- [ ] **Step 6: Implement the service (create/list/summary/detail only)**

Create `backend/src/modules/orders/order.service.ts`:

```ts
import { Types } from 'mongoose';
import type { z } from 'zod';

import { emitToUser } from '../../sockets/emitter';
import { ApiError } from '../../utils/ApiError';
import { buildPaginationMeta, getPagination } from '../../utils/pagination';
import { createNotification } from '../notifications/notification.service';
import { Product } from '../products/product.model';
import { User } from '../users/user.model';
import { Order, type OrderDocument } from './order.model';
import type { createOrderSchema, listOrdersQuerySchema } from './order.validation';

type CreateOrderInput = z.infer<typeof createOrderSchema>;
type ListOrdersQuery = z.infer<typeof listOrdersQuerySchema>;

const ORDER_POPULATE = [
  { path: 'product' },
  { path: 'buyer', select: 'name avatar phone' },
  { path: 'seller', select: 'name avatar phone' },
];

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: number }).code === 11000
  );
}

async function populateOrder(orderId: string | Types.ObjectId) {
  const order = await Order.findById(orderId).populate(ORDER_POPULATE);
  if (!order) throw ApiError.notFound('Order not found');
  return order;
}

export async function emitOrderUpdated(order: OrderDocument): Promise<void> {
  const payload = {
    orderId: String(order._id),
    productId: String(order.product),
    status: order.status,
  };
  emitToUser(String(order.buyer), 'order:updated', payload);
  emitToUser(String(order.seller), 'order:updated', payload);
}

export async function createOrder(buyerId: string, input: CreateOrderInput) {
  const product = await Product.findOne({
    _id: input.productId,
    status: { $ne: 'deleted' },
  });
  if (!product) throw ApiError.notFound('Listing not found');
  if (String(product.seller) === buyerId) {
    throw ApiError.unprocessable('You cannot buy your own listing');
  }

  const reserved = await Product.findOneAndUpdate(
    { _id: product._id, status: 'active' },
    { $set: { status: 'reserved' } },
    { returnDocument: 'after' },
  );
  if (!reserved) throw ApiError.conflict('This listing is no longer available');

  let order: OrderDocument;
  try {
    order = await Order.create({
      product: product._id,
      buyer: buyerId,
      seller: product.seller,
      amount: product.price,
      delivery: input.delivery,
      note: input.note ?? '',
    });
  } catch (error) {
    if (!isDuplicateKeyError(error)) {
      const pending = await Order.exists({ product: product._id, status: 'pending' });
      if (!pending) {
        await Product.updateOne(
          { _id: product._id, status: 'reserved' },
          { $set: { status: 'active' } },
        );
      }
    }
    if (isDuplicateKeyError(error)) {
      throw ApiError.conflict('This listing already has a pending request');
    }
    throw error;
  }

  const buyer = await User.findById(buyerId).select('name');
  await createNotification({
    recipient: order.seller,
    type: 'order',
    title: 'New order request',
    body: `"${buyer?.name ?? 'A buyer'}" wants to buy "${product.title}" for ₹${product.price}.`,
    data: { orderId: order._id, productId: product._id },
  });

  await emitOrderUpdated(order);
  return populateOrder(order._id);
}

export async function getOrders(userId: string, query: ListOrdersQuery) {
  const { page, limit, skip } = getPagination(query, 20, 100);
  const filter: Record<string, unknown> =
    query.role === 'selling' ? { seller: userId } : { buyer: userId };
  if (query.status) filter.status = query.status;

  const [items, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate(ORDER_POPULATE),
    Order.countDocuments(filter),
  ]);

  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function getOrderSummary(userId: string) {
  const [pendingBuying, pendingSelling] = await Promise.all([
    Order.countDocuments({ buyer: userId, status: 'pending' }),
    Order.countDocuments({ seller: userId, status: 'pending' }),
  ]);
  return { pendingBuying, pendingSelling };
}

export async function getOrder(userId: string, orderId: string) {
  const order = await Order.findById(orderId);
  if (!order) throw ApiError.notFound('Order not found');
  if (String(order.buyer) !== userId && String(order.seller) !== userId) {
    throw ApiError.forbidden('You cannot view this order');
  }
  return populateOrder(order._id);
}
```

- [ ] **Step 7: Add the controller and routes**

Create `backend/src/modules/orders/order.controller.ts`:

```ts
import type { Request, Response } from 'express';

import { sendCreated, sendSuccess } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import * as orderService from './order.service';

export const create = asyncHandler(async (req: Request, res: Response) => {
  const order = await orderService.createOrder(req.user!._id.toString(), req.body);
  return sendCreated(res, { order }, 'Order request sent');
});

export const list = asyncHandler(async (req: Request, res: Response) => {
  const { items, meta } = await orderService.getOrders(
    req.user!._id.toString(),
    req.validatedQuery,
  );
  return sendSuccess(res, { items }, 'Orders fetched', 200, meta);
});

export const summary = asyncHandler(async (req: Request, res: Response) => {
  const data = await orderService.getOrderSummary(req.user!._id.toString());
  return sendSuccess(res, data, 'Order summary fetched');
});

export const getOne = asyncHandler(async (req: Request, res: Response) => {
  const order = await orderService.getOrder(
    req.user!._id.toString(),
    req.params.id as string,
  );
  return sendSuccess(res, { order }, 'Order fetched');
});
```

Create `backend/src/modules/orders/order.routes.ts`:

```ts
import { Router } from 'express';

import { authenticate } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import * as orderController from './order.controller';
import {
  createOrderSchema,
  listOrdersQuerySchema,
  orderIdParamSchema,
} from './order.validation';

const router = Router();

router.use(authenticate);

router.get('/summary', orderController.summary);
router.get('/', validate(listOrdersQuerySchema, 'query'), orderController.list);
router.post('/', validate(createOrderSchema), orderController.create);
router.get(
  '/:id',
  validate(orderIdParamSchema, 'params'),
  orderController.getOne,
);

export default router;
```

Modify `backend/src/routes.ts`:

```ts
import orderRoutes from './modules/orders/order.routes';
// ...
router.use('/orders', orderRoutes);
```

- [ ] **Step 8: Run the tests and typecheck**

Run:

```bash
cd backend && npm test -- tests/orders.test.ts
cd backend && npm run typecheck
```

Expected: 7 order tests pass; typecheck passes.

- [ ] **Step 9: Checkpoint**

Run `cd backend && npm test -- tests/orders.test.ts && npm run typecheck`.

---

### Task 2: Approve / reject / cancel lifecycle

**Files:**
- Modify: `backend/src/modules/orders/order.service.ts`
- Modify: `backend/src/modules/orders/order.controller.ts`
- Modify: `backend/src/modules/orders/order.routes.ts`
- Modify: `backend/tests/orders.test.ts`

- [ ] **Step 1: Add failing lifecycle tests**

Append to `backend/tests/orders.test.ts`:

```ts
describe('order lifecycle', () => {
  it('lets the seller approve, marking the listing sold and notifying the buyer', async () => {
    const { seller, buyer, product, order } = await createPendingOrder();

    const response = await api
      .patch(`/api/v1/orders/${order.id}/approve`)
      .set(auth(seller.token));
    expect(response.status).toBe(200);
    expect(response.body.data.order.status).toBe('confirmed');
    expect((await Product.findById(product._id))?.status).toBe('sold');

    const notification = await Notification.findOne({
      recipient: buyer.user.id,
      type: 'order',
      title: 'Order confirmed',
    });
    expect(notification).not.toBeNull();
  });

  it('lets the seller reject, returning the listing to active', async () => {
    const { seller, buyer, product, order } = await createPendingOrder();

    const response = await api
      .patch(`/api/v1/orders/${order.id}/reject`)
      .set(auth(seller.token));
    expect(response.status).toBe(200);
    expect(response.body.data.order.status).toBe('rejected');
    expect((await Product.findById(product._id))?.status).toBe('active');

    const notification = await Notification.findOne({
      recipient: buyer.user.id,
      type: 'order',
      title: 'Order declined',
    });
    expect(notification).not.toBeNull();
  });

  it('lets the buyer cancel, returning the listing to active and notifying the seller', async () => {
    const { seller, buyer, product, order } = await createPendingOrder();

    const response = await api
      .patch(`/api/v1/orders/${order.id}/cancel`)
      .set(auth(buyer.token));
    expect(response.status).toBe(200);
    expect(response.body.data.order.status).toBe('cancelled');
    expect((await Product.findById(product._id))?.status).toBe('active');

    const notification = await Notification.findOne({
      recipient: seller.user.id,
      type: 'order',
      title: 'Order cancelled',
    });
    expect(notification).not.toBeNull();
  });

  it('rejects actions from the wrong actor', async () => {
    const { seller, buyer, order } = await createPendingOrder();

    const buyerApprove = await api
      .patch(`/api/v1/orders/${order.id}/approve`)
      .set(auth(buyer.token));
    expect(buyerApprove.status).toBe(403);

    const sellerCancel = await api
      .patch(`/api/v1/orders/${order.id}/cancel`)
      .set(auth(seller.token));
    expect(sellerCancel.status).toBe(403);
  });

  it('rejects a second transition on a terminal order', async () => {
    const { seller, order } = await createPendingOrder();
    const first = await api
      .patch(`/api/v1/orders/${order.id}/approve`)
      .set(auth(seller.token));
    expect(first.status).toBe(200);

    const second = await api
      .patch(`/api/v1/orders/${order.id}/reject`)
      .set(auth(seller.token));
    expect(second.status).toBe(409);
  });

  it('returns 409 when the listing is no longer reserved', async () => {
    const { seller, product, order } = await createPendingOrder();
    await Product.updateOne({ _id: product._id }, { $set: { status: 'active' } });

    const response = await api
      .patch(`/api/v1/orders/${order.id}/approve`)
      .set(auth(seller.token));
    expect(response.status).toBe(409);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `cd backend && npm test -- tests/orders.test.ts`

Expected: FAIL — approve/reject/cancel routes return 404.

- [ ] **Step 3: Implement the transitions**

Add to `backend/src/modules/orders/order.service.ts`:

```ts
async function getPendingOrderForActor(
  orderId: string,
  actorId: string,
  role: 'seller' | 'buyer',
) {
  const order = await Order.findById(orderId);
  if (!order) throw ApiError.notFound('Order not found');

  const isSeller = String(order.seller) === actorId;
  const isBuyer = String(order.buyer) === actorId;
  if (role === 'seller' && !isSeller) {
    throw ApiError.forbidden('Only the seller can perform this action');
  }
  if (role === 'buyer' && !isBuyer) {
    throw ApiError.forbidden('Only the buyer can perform this action');
  }
  if (order.status !== 'pending') {
    throw ApiError.conflict('This order is no longer pending');
  }
  return order;
}

async function releaseProduct(productId: Types.ObjectId): Promise<void> {
  await Product.updateOne(
    { _id: productId, status: 'reserved' },
    { $set: { status: 'active' } },
  );
}

export async function approveOrder(sellerId: string, orderId: string) {
  const order = await getPendingOrderForActor(orderId, sellerId, 'seller');

  const product = await Product.findOneAndUpdate(
    { _id: order.product, status: 'reserved' },
    { $set: { status: 'sold', soldAt: new Date() } },
    { returnDocument: 'after' },
  );
  if (!product) throw ApiError.conflict('This listing is no longer reserved');

  const updated = await Order.findOneAndUpdate(
    { _id: order._id, status: 'pending' },
    { $set: { status: 'confirmed', respondedAt: new Date() } },
    { returnDocument: 'after' },
  );
  if (!updated) {
    await Product.updateOne(
      { _id: order.product, status: 'sold' },
      { $set: { status: 'reserved', soldAt: null } },
    );
    throw ApiError.conflict('This order is no longer pending');
  }

  await createNotification({
    recipient: updated.buyer,
    type: 'order',
    title: 'Order confirmed',
    body: `Your order for "${product.title}" was confirmed by the seller.`,
    data: { orderId: updated._id, productId: updated.product },
  });

  await emitOrderUpdated(updated);
  return populateOrder(updated._id);
}

export async function rejectOrder(sellerId: string, orderId: string) {
  const order = await getPendingOrderForActor(orderId, sellerId, 'seller');

  const updated = await Order.findOneAndUpdate(
    { _id: order._id, status: 'pending' },
    { $set: { status: 'rejected', respondedAt: new Date() } },
    { returnDocument: 'after' },
  );
  if (!updated) throw ApiError.conflict('This order is no longer pending');

  const product = await Product.findOneAndUpdate(
    { _id: order.product, status: 'reserved' },
    { $set: { status: 'active' } },
    { returnDocument: 'after' },
  );
  if (!product) {
    await releaseProduct(order.product);
  }

  await createNotification({
    recipient: updated.buyer,
    type: 'order',
    title: 'Order declined',
    body: `The seller declined your order for "${product?.title ?? 'the listing'}".`,
    data: { orderId: updated._id, productId: updated.product },
  });

  await emitOrderUpdated(updated);
  return populateOrder(updated._id);
}

export async function cancelOrder(buyerId: string, orderId: string) {
  const order = await getPendingOrderForActor(orderId, buyerId, 'buyer');

  const updated = await Order.findOneAndUpdate(
    { _id: order._id, status: 'pending' },
    { $set: { status: 'cancelled', cancelledAt: new Date() } },
    { returnDocument: 'after' },
  );
  if (!updated) throw ApiError.conflict('This order is no longer pending');

  const product = await Product.findOneAndUpdate(
    { _id: order.product, status: 'reserved' },
    { $set: { status: 'active' } },
    { returnDocument: 'after' },
  );
  if (!product) {
    await releaseProduct(order.product);
  }

  await createNotification({
    recipient: updated.seller,
    type: 'order',
    title: 'Order cancelled',
    body: `The buyer cancelled the order for "${product?.title ?? 'the listing'}".`,
    data: { orderId: updated._id, productId: updated.product },
  });

  await emitOrderUpdated(updated);
  return populateOrder(updated._id);
}
```

- [ ] **Step 4: Add controller handlers and routes**

Append to `backend/src/modules/orders/order.controller.ts`:

```ts
export const approve = asyncHandler(async (req: Request, res: Response) => {
  const order = await orderService.approveOrder(
    req.user!._id.toString(),
    req.params.id as string,
  );
  return sendSuccess(res, { order }, 'Order approved');
});

export const reject = asyncHandler(async (req: Request, res: Response) => {
  const order = await orderService.rejectOrder(
    req.user!._id.toString(),
    req.params.id as string,
  );
  return sendSuccess(res, { order }, 'Order declined');
});

export const cancel = asyncHandler(async (req: Request, res: Response) => {
  const order = await orderService.cancelOrder(
    req.user!._id.toString(),
    req.params.id as string,
  );
  return sendSuccess(res, { order }, 'Order cancelled');
});
```

Add to `backend/src/modules/orders/order.routes.ts` **before** the `GET /:id` route:

```ts
router.patch(
  '/:id/approve',
  validate(orderIdParamSchema, 'params'),
  orderController.approve,
);
router.patch(
  '/:id/reject',
  validate(orderIdParamSchema, 'params'),
  orderController.reject,
);
router.patch(
  '/:id/cancel',
  validate(orderIdParamSchema, 'params'),
  orderController.cancel,
);
```

- [ ] **Step 5: Run the tests and typecheck**

Run:

```bash
cd backend && npm test -- tests/orders.test.ts
cd backend && npm run typecheck
```

Expected: all order tests pass; typecheck passes.

---

### Task 3: Reserved product rules + admin moderation

**Files:**
- Modify: `backend/src/modules/products/product.model.ts`
- Modify: `backend/src/modules/products/product.service.ts`
- Modify: `backend/src/modules/admin/admin.service.ts`
- Modify: `backend/tests/products.test.ts`
- Modify: `backend/tests/admin.test.ts`
- Modify: `backend/tests/orders.test.ts`

- [ ] **Step 1: Add failing reserved-product tests**

Append to `backend/tests/products.test.ts`:

```ts
describe('reserved listings', () => {
  it('allows direct viewing but excludes reserved listings from browse', async () => {
    const seller = await registerUser();
    const category = await createCategory('Reserved Category');
    const product = await createProduct(seller.user.id, category._id.toString(), {
      title: 'Reserved Test Item',
      status: 'reserved',
    });

    const detail = await api.get(`/api/v1/products/${product._id}`);
    expect(detail.status).toBe(200);
    expect(detail.body.data.product.status).toBe('reserved');

    const browse = await api.get('/api/v1/products');
    expect(
      browse.body.data.items.some(
        (item: { id: string }) => item.id === product.id,
      ),
    ).toBe(false);
  });

  it('blocks seller mutations while reserved', async () => {
    const seller = await registerUser();
    const category = await createCategory('Reserved Mutations');
    const product = await createProduct(seller.user.id, category._id.toString(), {
      status: 'reserved',
    });

    const update = await api
      .patch(`/api/v1/products/${product._id}`)
      .set(auth(seller.token))
      .send({ price: 500 });
    expect(update.status).toBe(409);

    const sold = await api
      .patch(`/api/v1/products/${product._id}/sold`)
      .set(auth(seller.token));
    expect(sold.status).toBe(409);

    const hide = await api
      .patch(`/api/v1/products/${product._id}/hide`)
      .set(auth(seller.token));
    expect(hide.status).toBe(409);

    const remove = await api
      .delete(`/api/v1/products/${product._id}`)
      .set(auth(seller.token));
    expect(remove.status).toBe(409);
  });
});
```

At the top of `backend/tests/admin.test.ts`, add:

```ts
import { Notification } from '../src/modules/notifications/notification.model';
import { Order } from '../src/modules/orders/order.model';
```

Append to `backend/tests/admin.test.ts`:

```ts
it('cancels a pending order when moderation hides a reserved listing', async () => {
  const seller = await registerUser();
  const buyer = await registerUser();
  const admin = await createAdmin('reserved-admin@example.com');
  const category = await createCategory('Reserved Admin');
  const product = await createProduct(seller.user.id, category._id.toString(), {
    status: 'reserved',
  });
  const order = await Order.create({
    product: product._id,
    buyer: buyer.user.id,
    seller: seller.user.id,
    amount: product.price,
    delivery: {
      addressLine1: '12 MG Road',
      city: 'Pune',
      state: 'Maharashtra',
      postalCode: '411001',
      phone: '9876543210',
    },
  });

  const response = await api
    .patch(`/api/v1/admin/products/${product._id}/moderate`)
    .set(auth(admin.token))
    .send({ action: 'hide', reason: 'Policy violation' });
  expect(response.status).toBe(200);

  const updated = await Order.findById(order._id);
  expect(updated?.status).toBe('cancelled');
  expect(updated?.cancelledAt).toBeTruthy();

  const notification = await Notification.findOne({
    recipient: buyer.user.id,
    type: 'order',
    title: 'Order cancelled',
  });
  expect(notification).not.toBeNull();
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run:

```bash
cd backend && npm test -- tests/products.test.ts tests/admin.test.ts
```

Expected: FAIL — reserved is rejected by the product enum or the visibility/mutation rules are wrong.

- [ ] **Step 3: Add the reserved status**

Modify `backend/src/modules/products/product.model.ts`:

```ts
export const PRODUCT_STATUSES = ['active', 'sold', 'hidden', 'deleted', 'reserved'] as const;
```

- [ ] **Step 4: Update product service rules**

In `backend/src/modules/products/product.service.ts`:

`getProductById` — replace the status gate with:

```ts
if (
  product.status !== 'active' &&
  product.status !== 'reserved' &&
  !isOwner &&
  role !== 'admin'
) {
  throw ApiError.notFound('Listing not found');
}
```

`updateProduct` — after the ownership check:

```ts
if (product.status === 'reserved') {
  throw ApiError.conflict(
    'This listing has a pending order. Approve or reject it in Orders.',
  );
}
```

`markProductSold` — after the ownership check:

```ts
if (product.status === 'reserved') {
  throw ApiError.conflict(
    'This listing has a pending order. Approve or reject it in Orders.',
  );
}
```

`hideProduct` — after the ownership check:

```ts
if (product.status === 'reserved') {
  throw ApiError.conflict('Reserved listings cannot be hidden');
}
```

`deleteProduct` — after the ownership check:

```ts
if (product.status === 'reserved') {
  throw ApiError.conflict('Reserved listings cannot be deleted');
}
```

- [ ] **Step 5: Update admin moderation and stats**

In `backend/src/modules/admin/admin.service.ts`:

Add imports:

```ts
import { emitToUser } from '../../sockets/emitter';
import { Order } from '../orders/order.model';
```

Add a helper before `moderateProduct`:

```ts
async function cancelPendingOrderForModeration(
  product: ProductDocument,
  reason?: string,
): Promise<void> {
  const pending = await Order.findOneAndUpdate(
    { product: product._id, status: 'pending' },
    { $set: { status: 'cancelled', cancelledAt: new Date() } },
    { returnDocument: 'after' },
  );
  if (!pending) return;

  await createNotification({
    recipient: pending.buyer,
    type: 'order',
    title: 'Order cancelled',
    body: `The listing "${product.title}" was removed by moderation${
      reason ? `: ${reason}` : '.'
    }`,
    data: { orderId: pending._id, productId: pending.product },
  });

  const payload = {
    orderId: String(pending._id),
    productId: String(pending.product),
    status: pending.status,
  };
  emitToUser(String(pending.buyer), 'order:updated', payload);
  emitToUser(String(pending.seller), 'order:updated', payload);
}
```

In the `hide` case, before `product.status = 'hidden'`:

```ts
if (product.status === 'reserved') {
  await cancelPendingOrderForModeration(product, input.reason);
}
```

In the `delete` case, before `product.status = 'deleted'`:

```ts
if (product.status === 'reserved') {
  await cancelPendingOrderForModeration(product, input.reason);
}
```

In `getStats()`, remove `Conversation` from the import and change:

```ts
const [
  totalUsers,
  activeUsers,
  suspendedUsers,
  totalListings,
  activeListings,
  pendingReports,
] = await Promise.all([
  User.countDocuments(),
  User.countDocuments({ isActive: true, isSuspended: false }),
  User.countDocuments({ isSuspended: true }),
  Product.countDocuments({ status: { $ne: 'deleted' } }),
  Product.countDocuments({ status: 'active' }),
  Report.countDocuments({ status: 'pending' }),
]);

return {
  users: { total: totalUsers, active: activeUsers, suspended: suspendedUsers },
  listings: { total: totalListings, active: activeListings },
  reports: { pending: pendingReports },
};
```

- [ ] **Step 6: Run the tests and typecheck**

Run:

```bash
cd backend && npm test -- tests/products.test.ts tests/admin.test.ts tests/orders.test.ts
cd backend && npm run typecheck
```

Expected: all pass.

---

## Phase 2 — Frontend Orders (additive; chat files still exist but Chats tab is replaced)

### Task 4: Order types, mappers, service

**Files:**
- Create: `frontend/src/types/order.ts`
- Modify: `frontend/src/types/index.ts`
- Modify: `frontend/src/types/product.ts`
- Modify: `frontend/src/types/notification.ts`
- Modify: `frontend/src/components/notifications/NotificationItem.tsx` (minimal order label/icon only)
- Modify: `frontend/src/features/listings/MyListingsScreen.tsx` (temporary `reserved` empty-copy entry only)
- Modify: `frontend/src/services/mappers.ts`
- Create: `frontend/src/services/orderService.ts`
- Modify: `frontend/src/services/index.ts`
- Create: `frontend/src/__tests__/orderMappers.test.ts`

- [ ] **Step 1: Write the failing mapper tests**

Create `frontend/src/__tests__/orderMappers.test.ts`:

```ts
import { mapApiNotification, mapApiOrder, mapApiOrderSummary } from '@/services/mappers';
import type { ApiOrder } from '@/services/mappers';

const apiOrder: ApiOrder = {
  id: 'order-1',
  product: {
    id: 'product-1',
    title: 'iPhone 13',
    description: 'Great condition',
    price: 42000,
    category: { id: 'cat-1', name: 'Mobiles', slug: 'mobiles' },
    condition: 'good',
    brand: 'Apple',
    images: [{ url: '/uploads/products/phone.png', publicId: 'local:phone' }],
    location: { city: 'Pune', state: 'Maharashtra' },
    seller: { id: 'seller-1', name: 'Aarav' },
    status: 'reserved',
    createdAt: '2026-11-20T10:00:00.000Z',
    views: 12,
  },
  buyer: {
    id: 'buyer-1',
    name: 'Riya',
    avatar: { url: '/uploads/avatars/riya.png' },
    phone: '9876543210',
  },
  seller: {
    id: 'seller-1',
    name: 'Aarav',
    avatar: null,
    phone: '9123456780',
  },
  amount: 42000,
  delivery: {
    addressLine1: '12 MG Road',
    city: 'Pune',
    state: 'Maharashtra',
    postalCode: '411001',
    phone: '9876543210',
  },
  note: 'Pack carefully',
  status: 'pending',
  createdAt: '2026-11-21T10:00:00.000Z',
};

describe('order mappers', () => {
  it('maps an order with its product, parties, and delivery', () => {
    const order = mapApiOrder(apiOrder);
    expect(order.id).toBe('order-1');
    expect(order.product?.status).toBe('reserved');
    expect(order.buyer.avatarUrl).toContain('/uploads/avatars/riya.png');
    expect(order.seller.avatarUrl).toBeUndefined();
    expect(order.delivery.postalCode).toBe('411001');
  });

  it('maps a missing product to null', () => {
    const order = mapApiOrder({ ...apiOrder, product: null });
    expect(order.product).toBeNull();
  });

  it('maps order summaries', () => {
    expect(
      mapApiOrderSummary({ pendingBuying: 2, pendingSelling: 3 }),
    ).toEqual({ pendingBuying: 2, pendingSelling: 3 });
  });

  it('maps order notifications without a deep-link target', () => {
    const notification = mapApiNotification({
      id: 'notification-1',
      type: 'order',
      title: 'Order confirmed',
      body: 'Your order was confirmed.',
      data: { orderId: 'order-1', productId: 'product-1' },
      createdAt: '2026-11-21T10:00:00.000Z',
    });
    expect(notification.type).toBe('order');
    expect(notification.target).toBeUndefined();
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `cd frontend && npx jest src/__tests__/orderMappers.test.ts --runInBand`

Expected: FAIL — `mapApiOrder` is not exported.

- [ ] **Step 3: Add the order types**

Create `frontend/src/types/order.ts`:

```ts
import type { Product } from './product';

export type OrderStatus = 'pending' | 'confirmed' | 'rejected' | 'cancelled';
export type OrderRole = 'buying' | 'selling';

export type DeliveryDetails = {
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
  phone: string;
};

export type OrderParty = {
  id: string;
  name: string;
  avatarUrl?: string;
  phone?: string;
};

export type Order = {
  id: string;
  product: Product | null;
  buyer: OrderParty;
  seller: OrderParty;
  amount: number;
  delivery: DeliveryDetails;
  note?: string;
  status: OrderStatus;
  createdAt: string;
  respondedAt?: string;
  cancelledAt?: string;
};

export type OrderSummary = {
  pendingBuying: number;
  pendingSelling: number;
};
```

Modify `frontend/src/types/index.ts`:

```ts
export * from './chat';
export * from './listing';
export * from './notification';
export * from './order';
export * from './product';
export * from './seller';
export * from './user';
export type { ThemePreference, ResolvedTheme } from '@/utils/theme';
```

Modify `frontend/src/types/product.ts`:

```ts
export type ListingStatus = 'active' | 'reserved' | 'sold' | 'inactive';
```

Also add a temporary `reserved` entry to `EMPTY_COPY` in
`frontend/src/features/listings/MyListingsScreen.tsx` so the existing
`Record<ListingStatus, ...>` still typechecks:

```ts
  reserved: {
    title: 'No reserved listings',
    description:
      'Listings with a pending buyer request will appear here until you approve or decline it.',
  },
```

Task 9 completes the Reserved tab UI; this entry only keeps Task 4 green.

Modify `frontend/src/types/notification.ts` to add `order` now, but keep `message` and the chat target until Task 10 so the existing chat notification UI still typechecks:

```ts
export type NotificationType = 'order' | 'message' | 'listing' | 'price' | 'system';

export type NotificationTarget =
  | { type: 'chat'; id: string }
  | { type: 'product'; id: string }
  | { type: 'listings' }
  | { type: 'settings' };
```

Because `NotificationType` now includes `order`, update
`frontend/src/components/notifications/NotificationItem.tsx` minimally so it
still compiles:

1. Import `Package` from `lucide-react-native`.
2. Add `order: 'Order'` to `TYPE_LABELS`.
3. Add `case 'order': return { icon: Package, color: colors.primary };` to
   `visualFor`.

Task 10 removes the `message` label/case and finalizes the filter tabs.

- [ ] **Step 4: Add the API mapper types and functions**

In `frontend/src/services/mappers.ts`:

Add `reserved: 'reserved'` to `API_TO_APP_STATUS`.

Add after `ApiProduct`:

```ts
export type ApiOrderParty = {
  id: string;
  name: string;
  avatar?: { url: string } | null;
  phone?: string;
};

export type ApiOrder = {
  id: string;
  product: ApiProduct | null;
  buyer: ApiOrderParty;
  seller: ApiOrderParty;
  amount: number;
  delivery: {
    addressLine1: string;
    addressLine2?: string;
    city: string;
    state: string;
    postalCode: string;
    phone: string;
  };
  note?: string;
  status: string;
  createdAt: string;
  respondedAt?: string | null;
  cancelledAt?: string | null;
};

export type ApiOrderSummary = {
  pendingBuying: number;
  pendingSelling: number;
};
```

Add imports at the top for `Order`, `OrderParty`, `OrderStatus`, `OrderSummary`:

```ts
import type {
  // ...existing types
  Order,
  OrderParty,
  OrderStatus,
  OrderSummary,
} from '@/types';
```

Add before `mapApiNotification`:

```ts
function mapOrderParty(party: ApiOrderParty): OrderParty {
  return {
    id: party.id,
    name: party.name,
    avatarUrl: absoluteImageUrl(party.avatar?.url) ?? undefined,
    phone: party.phone ?? undefined,
  };
}

export function mapApiOrder(order: ApiOrder): Order {
  return {
    id: order.id,
    product: order.product ? mapApiProduct(order.product) : null,
    buyer: mapOrderParty(order.buyer),
    seller: mapOrderParty(order.seller),
    amount: order.amount,
    delivery: {
      addressLine1: order.delivery.addressLine1,
      addressLine2: order.delivery.addressLine2 || undefined,
      city: order.delivery.city,
      state: order.delivery.state,
      postalCode: order.delivery.postalCode,
      phone: order.delivery.phone,
    },
    note: order.note || undefined,
    status: order.status as OrderStatus,
    createdAt: order.createdAt,
    respondedAt: order.respondedAt ?? undefined,
    cancelledAt: order.cancelledAt ?? undefined,
  };
}

export function mapApiOrderSummary(summary: ApiOrderSummary): OrderSummary {
  return {
    pendingBuying: summary.pendingBuying,
    pendingSelling: summary.pendingSelling,
  };
}
```

Replace `mapApiNotification` with:

```ts
export function mapApiNotification(notification: ApiNotification): AppNotification {
  const type =
    notification.type === 'order'
      ? 'order'
      : notification.type === 'listing'
        ? 'listing'
        : notification.type === 'product'
          ? 'price'
          : 'system';

  const target =
    notification.type === 'order'
      ? undefined
      : notification.data?.productId
        ? ({ type: 'product', id: notification.data.productId } as const)
        : type === 'listing'
          ? ({ type: 'listings' } as const)
          : ({ type: 'settings' } as const);

  return {
    id: notification.id,
    type,
    title: notification.title,
    body: notification.body,
    createdAt: notification.createdAt,
    read: Boolean(notification.readAt),
    target,
  };
}
```

- [ ] **Step 5: Add the order service**

Create `frontend/src/services/orderService.ts`:

```ts
import type {
  DeliveryDetails,
  Order,
  OrderRole,
  OrderStatus,
  OrderSummary,
} from '@/types';

import { apiRequest, apiRequestWithMeta } from './apiClient';
import {
  mapApiOrder,
  mapApiOrderSummary,
  type ApiOrder,
  type ApiOrderSummary,
} from './mappers';

export type CreateOrderInput = {
  productId: string;
  delivery: DeliveryDetails;
  note?: string;
};

type OrderListPayload = { items: ApiOrder[] };

export const orderService = {
  async create(input: CreateOrderInput): Promise<Order> {
    const payload = await apiRequest<{ order: ApiOrder }>('/orders', {
      method: 'POST',
      body: input,
    });
    return mapApiOrder(payload.order);
  },

  async list(role: OrderRole, status?: OrderStatus | 'all') {
    const params = new URLSearchParams({ role });
    if (status && status !== 'all') params.set('status', status);
    const { data, meta } = await apiRequestWithMeta<OrderListPayload>(
      `/orders?${params.toString()}`,
    );
    return { items: data.items.map(mapApiOrder), meta };
  },

  async summary(): Promise<OrderSummary> {
    const payload = await apiRequest<ApiOrderSummary>('/orders/summary');
    return mapApiOrderSummary(payload);
  },

  async get(id: string): Promise<Order> {
    const payload = await apiRequest<{ order: ApiOrder }>(`/orders/${id}`);
    return mapApiOrder(payload.order);
  },

  async approve(id: string): Promise<Order> {
    const payload = await apiRequest<{ order: ApiOrder }>(`/orders/${id}/approve`, {
      method: 'PATCH',
    });
    return mapApiOrder(payload.order);
  },

  async reject(id: string): Promise<Order> {
    const payload = await apiRequest<{ order: ApiOrder }>(`/orders/${id}/reject`, {
      method: 'PATCH',
    });
    return mapApiOrder(payload.order);
  },

  async cancel(id: string): Promise<Order> {
    const payload = await apiRequest<{ order: ApiOrder }>(`/orders/${id}/cancel`, {
      method: 'PATCH',
    });
    return mapApiOrder(payload.order);
  },
};
```

Modify `frontend/src/services/index.ts`:

```ts
export * from './authService';
export * from './chatService';
export * from './listingService';
export * from './orderService';
export * from './productService';
export * from './profileService';
export * from './reportService';
```

- [ ] **Step 6: Run the mapper tests and typecheck**

Run:

```bash
cd frontend && npx jest src/__tests__/orderMappers.test.ts --runInBand
cd frontend && npx tsc --noEmit
```

Expected: 4 tests pass; typecheck passes.

---

### Task 5: Query keys, hooks, and invalidation

**Files:**
- Modify: `frontend/src/hooks/queryKeys.ts`
- Create: `frontend/src/hooks/queries/useOrders.ts`
- Create: `frontend/src/hooks/mutations/useOrderMutations.ts`
- Modify: `frontend/src/hooks/index.ts`
- Modify: `frontend/src/hooks/mutations/useListingMutations.ts`

- [ ] **Step 1: Add query keys**

Modify `frontend/src/hooks/queryKeys.ts`:

```ts
import type { OrderRole, OrderStatus, ProductFilters, SortOption } from '@/types';

export const queryKeys = {
  products: ['products'] as const,
  myListings: ['products', 'mine'] as const,
  wishlist: ['wishlist'] as const,
  productSearch: (filters: ProductFilters, sort: SortOption) =>
    ['products', 'search', filters, sort] as const,
  product: (id: string) => ['product', id] as const,
  seller: (id: string) => ['seller', id] as const,
  orders: ['orders'] as const,
  ordersList: (role: OrderRole, status?: OrderStatus | 'all') =>
    ['orders', 'list', role, status ?? 'all'] as const,
  order: (id: string) => ['orders', 'detail', id] as const,
  orderSummary: ['orders', 'summary'] as const,
  conversations: ['conversations'] as const,
  conversation: (id: string) => ['conversation', id] as const,
  messages: (conversationId: string) => ['messages', conversationId] as const,
};
```

- [ ] **Step 2: Add query hooks**

Create `frontend/src/hooks/queries/useOrders.ts`:

```ts
import { useQuery } from '@tanstack/react-query';

import { orderService } from '@/services';
import { useAuthStore } from '@/store/authStore';
import type { OrderRole, OrderStatus } from '@/types';

import { queryKeys } from '../queryKeys';

export function useOrdersQuery(
  role: OrderRole,
  status: OrderStatus | 'all' = 'all',
) {
  const token = useAuthStore((state) => state.token);
  return useQuery({
    queryKey: queryKeys.ordersList(role, status),
    queryFn: () => orderService.list(role, status),
    enabled: Boolean(token),
    staleTime: 15_000,
  });
}

export function useOrderQuery(id: string | undefined) {
  const token = useAuthStore((state) => state.token);
  return useQuery({
    queryKey: queryKeys.order(id ?? ''),
    queryFn: () => orderService.get(id as string),
    enabled: Boolean(token && id),
    staleTime: 15_000,
  });
}

export function useOrderSummaryQuery() {
  const token = useAuthStore((state) => state.token);
  return useQuery({
    queryKey: queryKeys.orderSummary,
    queryFn: orderService.summary,
    enabled: Boolean(token),
    staleTime: 15_000,
  });
}
```

- [ ] **Step 3: Add mutation hooks**

Create `frontend/src/hooks/mutations/useOrderMutations.ts`:

```ts
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { orderService, type CreateOrderInput } from '@/services';

import { queryKeys } from '../queryKeys';

function useInvalidateOrderQueries() {
  const queryClient = useQueryClient();
  return (productId?: string) => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.orders });
    void queryClient.invalidateQueries({ queryKey: queryKeys.products });
    void queryClient.invalidateQueries({ queryKey: queryKeys.myListings });
    void queryClient.invalidateQueries({ queryKey: queryKeys.wishlist });
    if (productId) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.product(productId) });
    }
  };
}

export function useCreateOrderMutation() {
  const invalidate = useInvalidateOrderQueries();
  return useMutation({
    mutationFn: (input: CreateOrderInput) => orderService.create(input),
    onSuccess: (_order, input) => invalidate(input.productId),
  });
}

export function useApproveOrderMutation() {
  const invalidate = useInvalidateOrderQueries();
  return useMutation({
    mutationFn: (id: string) => orderService.approve(id),
    onSuccess: (order) => invalidate(order.product?.id),
  });
}

export function useRejectOrderMutation() {
  const invalidate = useInvalidateOrderQueries();
  return useMutation({
    mutationFn: (id: string) => orderService.reject(id),
    onSuccess: (order) => invalidate(order.product?.id),
  });
}

export function useCancelOrderMutation() {
  const invalidate = useInvalidateOrderQueries();
  return useMutation({
    mutationFn: (id: string) => orderService.cancel(id),
    onSuccess: (order) => invalidate(order.product?.id),
  });
}
```

- [ ] **Step 4: Update barrels and listing invalidation**

Modify `frontend/src/hooks/index.ts`:

```ts
export * from './mutations/useChatMutations';
export * from './mutations/useListingMutations';
export * from './mutations/useOrderMutations';
export * from './mutations/useProfileMutation';
export * from './queries/useChat';
export * from './queries/useFavorites';
export * from './queries/useOrders';
export * from './queries/useProducts';
export * from './queryKeys';
export * from './useDebouncedValue';
```

In `frontend/src/hooks/mutations/useListingMutations.ts`, add orders invalidation:

```ts
    queryClient.invalidateQueries({ queryKey: queryKeys.orders });
```

inside `useInvalidateProductQueries`.

- [ ] **Step 5: Typecheck**

Run: `cd frontend && npx tsc --noEmit`

Expected: passes.

---

### Task 6: Orders tab, list screen, card, status badge

**Files:**
- Create: `frontend/src/app/(tabs)/orders.tsx`
- Create: `frontend/src/features/orders/OrdersScreen.tsx`
- Create: `frontend/src/features/orders/OrderCard.tsx`
- Create: `frontend/src/features/orders/OrderStatusBadge.tsx`
- Modify: `frontend/src/app/(tabs)/_layout.tsx`
- Modify: `frontend/src/components/navigation/AppTabBar.tsx`

- [ ] **Step 1: Add the status badge**

Create `frontend/src/features/orders/OrderStatusBadge.tsx`:

```tsx
import { StyleSheet, Text, View } from 'react-native';

import { useTheme, type ThemeColors } from '@/theme';
import type { OrderStatus } from '@/types';

const STATUS_META: Record<
  OrderStatus,
  { label: string; background: keyof ThemeColors; foreground: keyof ThemeColors }
> = {
  pending: { label: 'Pending', background: 'warningSoft', foreground: 'warning' },
  confirmed: { label: 'Confirmed', background: 'successSoft', foreground: 'success' },
  rejected: { label: 'Rejected', background: 'dangerSoft', foreground: 'danger' },
  cancelled: { label: 'Cancelled', background: 'surfaceMuted', foreground: 'textSecondary' },
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const { colors, radii, spacing, typography } = useTheme();
  const meta = STATUS_META[status];

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: colors[meta.background],
          borderRadius: radii.full,
          paddingHorizontal: spacing.xs,
        },
      ]}
    >
      <Text style={[typography.micro, { color: colors[meta.foreground] }]}>
        {meta.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { paddingVertical: 2, alignSelf: 'flex-start' },
});
```

- [ ] **Step 2: Add the order card**

Create `frontend/src/features/orders/OrderCard.tsx`:

```tsx
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Package } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PriceText } from '@/components/product';
import { useTheme } from '@/theme';
import type { Order, OrderRole } from '@/types';
import { timeAgo } from '@/utils/format';

import { OrderStatusBadge } from './OrderStatusBadge';

type OrderCardProps = {
  order: Order;
  role: OrderRole;
};

export function OrderCard({ order, role }: OrderCardProps) {
  const { colors, radii, shadows, spacing, typography } = useTheme();
  const counterpart = role === 'buying' ? order.seller : order.buyer;
  const image = order.product?.images[0];

  return (
    <Pressable
      onPress={() =>
        router.push({ pathname: '/orders/[id]', params: { id: order.id } })
      }
      accessibilityRole="button"
      accessibilityLabel={`Order for ${order.product?.title ?? 'listing'}`}
      style={({ pressed }) => [
        styles.card,
        shadows.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: radii.card,
          padding: spacing.sm,
          gap: spacing.sm,
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      <View style={[styles.row, { gap: spacing.sm }]}>
        {image ? (
          <Image
            source={{ uri: image }}
            style={{
              width: 72,
              height: 72,
              borderRadius: radii.input,
              backgroundColor: colors.surfaceMuted,
            }}
            contentFit="cover"
          />
        ) : (
          <View
            style={[
              styles.thumbFallback,
              {
                borderRadius: radii.input,
                backgroundColor: colors.surfaceMuted,
              },
            ]}
          >
            <Package size={24} color={colors.textMuted} strokeWidth={1.8} />
          </View>
        )}

        <View style={{ flex: 1, gap: 4 }}>
          <Text
            numberOfLines={2}
            style={[typography.bodyStrong, { color: colors.textPrimary }]}
          >
            {order.product?.title ?? 'Listing unavailable'}
          </Text>
          <PriceText price={order.amount} size="compact" showDiscount={false} />
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            {role === 'buying' ? 'Seller' : 'Buyer'}: {counterpart.name}
          </Text>
        </View>

        <OrderStatusBadge status={order.status} />
      </View>

      <Text style={[typography.micro, { color: colors.textMuted }]}>
        {timeAgo(order.createdAt)}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: StyleSheet.hairlineWidth },
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  thumbFallback: { width: 72, height: 72, alignItems: 'center', justifyContent: 'center' },
});
```

- [ ] **Step 3: Add the list screen**

Create `frontend/src/features/orders/OrdersScreen.tsx`:

```tsx
import { router, useLocalSearchParams } from 'expo-router';
import { Package, ShoppingBag } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  View,
  type ListRenderItem,
} from 'react-native';

import {
  AppHeader,
  EmptyState,
  FilterChip,
  Screen,
  SegmentedControl,
} from '@/components/common';
import { useOrdersQuery } from '@/hooks';
import { useTheme } from '@/theme';
import type { Order, OrderRole, OrderStatus } from '@/types';

import { OrderCard } from './OrderCard';

const STATUS_FILTERS: readonly { label: string; value: OrderStatus | 'all' }[] = [
  { label: 'All', value: 'all' },
  { label: 'Pending', value: 'pending' },
  { label: 'Confirmed', value: 'confirmed' },
  { label: 'Rejected', value: 'rejected' },
  { label: 'Cancelled', value: 'cancelled' },
];

const ROLE_OPTIONS = [
  { label: 'Buying', value: 'buying' as const },
  { label: 'Selling', value: 'selling' as const },
];

export function OrdersScreen() {
  const { colors, layout, spacing } = useTheme();
  const params = useLocalSearchParams<{ role?: string }>();
  const [role, setRole] = useState<OrderRole>(
    params.role === 'selling' ? 'selling' : 'buying',
  );
  const [status, setStatus] = useState<OrderStatus | 'all'>('all');
  const query = useOrdersQuery(role, status);
  const orders = useMemo(() => query.data?.items ?? [], [query.data]);

  useEffect(() => {
    if (params.role === 'buying' || params.role === 'selling') {
      setRole(params.role);
    }
  }, [params.role]);

  const renderItem = useCallback<ListRenderItem<Order>>(
    ({ item }) => <OrderCard order={item} role={role} />,
    [role],
  );

  return (
    <Screen padded={false} edges={['top', 'left', 'right', 'bottom']}>
      <AppHeader
        variant="title"
        title="Orders"
        subtitle={`${orders.length} ${role === 'buying' ? 'purchases' : 'sales'}`}
      />

      <View
        style={{
          paddingHorizontal: layout.gutter,
          paddingTop: spacing.sm,
          gap: spacing.sm,
        }}
      >
        <SegmentedControl
          options={ROLE_OPTIONS}
          value={role}
          onChange={setRole}
        />
        <View style={styles.filters}>
          {STATUS_FILTERS.map((filter) => (
            <FilterChip
              key={filter.value}
              label={filter.label}
              selected={status === filter.value}
              onPress={() => setStatus(filter.value)}
            />
          ))}
        </View>
      </View>

      <FlatList
        data={orders}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching}
            onRefresh={() => void query.refetch()}
            tintColor={colors.primary}
          />
        }
        ListEmptyComponent={
          <EmptyState
            icon={role === 'buying' ? ShoppingBag : Package}
            title={role === 'buying' ? 'No purchases yet' : 'No orders yet'}
            description={
              role === 'buying'
                ? 'Items you request to buy will appear here.'
                : 'Buyer requests for your listings will appear here.'
            }
            actionLabel={role === 'buying' ? 'Browse listings' : 'View my listings'}
            onAction={() =>
              router.push(role === 'buying' ? '/listing' : '/profile/listings')
            }
          />
        }
        contentContainerStyle={[
          {
            paddingHorizontal: layout.gutter,
            paddingTop: spacing.sm,
            paddingBottom: spacing.xl,
          },
          orders.length === 0 ? styles.emptyContent : null,
        ]}
        showsVerticalScrollIndicator={false}
        style={styles.list}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  list: { flex: 1 },
  emptyContent: { flexGrow: 1, justifyContent: 'center' },
});
```

- [ ] **Step 4: Add the route and replace the Chats tab**

Create `frontend/src/app/(tabs)/orders.tsx`:

```tsx
import { OrdersScreen } from '@/features/orders/OrdersScreen';

export default function OrdersRoute() {
  return <OrdersScreen />;
}
```

Modify `frontend/src/app/(tabs)/_layout.tsx`:

```tsx
<Tabs.Screen name="orders" options={{ title: 'Orders' }} />
```

instead of `chats`.

Modify `frontend/src/components/navigation/AppTabBar.tsx`:

```tsx
import { ClipboardList, Heart, House, Plus, User, type LucideIcon } from 'lucide-react-native';
import { useOrderSummaryQuery } from '@/hooks';

const TAB_CONFIG: Record<string, { label: string; icon: LucideIcon }> = {
  index: { label: 'Home', icon: House },
  favorites: { label: 'Favorites', icon: Heart },
  sell: { label: 'Sell', icon: Plus },
  orders: { label: 'Orders', icon: ClipboardList },
  profile: { label: 'Profile', icon: User },
};
```

In `AppTabBar`, remove `useConversationSummariesQuery` and `unreadChats`; add:

```tsx
const orderSummary = useOrderSummaryQuery();
const pendingSelling = orderSummary.data?.pendingSelling ?? 0;
```

and change the badge prop:

```tsx
badgeCount={route.name === 'orders' ? pendingSelling : 0}
```

- [ ] **Step 5: Typecheck and lint**

Run:

```bash
cd frontend && npx tsc --noEmit
cd frontend && npx expo lint
```

Expected: passes.

---

### Task 7: Order detail and actions

**Files:**
- Create: `frontend/src/app/orders/[id].tsx`
- Create: `frontend/src/features/orders/OrderDetailScreen.tsx`
- Modify: `frontend/src/app/_layout.tsx`

- [ ] **Step 1: Add the detail route**

Create `frontend/src/app/orders/[id].tsx`:

```tsx
import { useLocalSearchParams } from 'expo-router';

import { OrderDetailScreen } from '@/features/orders/OrderDetailScreen';

export default function OrderDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <OrderDetailScreen id={id} />;
}
```

Modify `frontend/src/app/_layout.tsx`:

```tsx
<Stack.Screen
  name="orders/[id]"
  options={{ animation: 'slide_from_right' }}
/>
```

Add it inside the authenticated `Stack.Protected` block.

- [ ] **Step 2: Add the detail screen**

Create `frontend/src/features/orders/OrderDetailScreen.tsx`:

```tsx
import { router } from 'expo-router';
import { CheckCircle2, Package, XCircle } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  AppHeader,
  ConfirmDialog,
  EmptyState,
  LoadingSkeleton,
  PrimaryButton,
  Screen,
  SecondaryButton,
} from '@/components/common';
import { PriceText } from '@/components/product';
import {
  useApproveOrderMutation,
  useCancelOrderMutation,
  useOrderQuery,
  useRejectOrderMutation,
} from '@/hooks';
import { useAuthStore } from '@/store/authStore';
import { useToastStore } from '@/store/toastStore';
import { useTheme } from '@/theme';
import type { Order } from '@/types';
import { getErrorMessage } from '@/utils/errors';
import { timeAgo } from '@/utils/format';

import { OrderStatusBadge } from './OrderStatusBadge';

type Action = 'approve' | 'reject' | 'cancel';

const ACTION_COPY: Record<Action, { title: string; message: string; confirm: string }> = {
  approve: {
    title: 'Approve this order?',
    message: 'The listing will be marked sold and the buyer will be notified.',
    confirm: 'Approve',
  },
  reject: {
    title: 'Decline this order?',
    message: 'The listing will return to active and the buyer will be notified.',
    confirm: 'Decline',
  },
  cancel: {
    title: 'Cancel your request?',
    message: 'The listing will return to active and the seller will be notified.',
    confirm: 'Cancel request',
  },
};

export function OrderDetailScreen({ id }: { id: string }) {
  const { colors, radii, spacing, typography } = useTheme();
  const userId = useAuthStore((state) => state.user?.id);
  const query = useOrderQuery(id);
  const order = query.data;
  const showToast = useToastStore((state) => state.show);
  const approve = useApproveOrderMutation();
  const reject = useRejectOrderMutation();
  const cancel = useCancelOrderMutation();
  const [action, setAction] = useState<Action | null>(null);

  const runAction = useCallback(
    (next: Action) => {
      if (!order) return;
      const mutation =
        next === 'approve' ? approve : next === 'reject' ? reject : cancel;
      mutation.mutate(order.id, {
        onSuccess: () => {
          setAction(null);
          showToast({
            message:
              next === 'approve'
                ? 'Order approved'
                : next === 'reject'
                  ? 'Order declined'
                  : 'Request cancelled',
          });
        },
        onError: (error) => showToast({ message: getErrorMessage(error) }),
      });
    },
    [approve, cancel, order, reject, showToast],
  );

  if (query.isLoading) {
    return (
      <Screen>
        <AppHeader variant="back" title="Order" />
        <LoadingSkeleton variant="detail" />
      </Screen>
    );
  }

  if (query.isError || !order) {
    return (
      <Screen>
        <AppHeader variant="back" title="Order" />
        <EmptyState
          icon={Package}
          title="Order unavailable"
          description={getErrorMessage(query.error)}
          actionLabel="View orders"
          onAction={() => router.replace('/orders')}
        />
      </Screen>
    );
  }

  const isSeller = order.seller.id === userId;
  const isBuyer = order.buyer.id === userId;
  const pending = order.status === 'pending';
  const busy = approve.isPending || reject.isPending || cancel.isPending;
  const actionCopy = action ? ACTION_COPY[action] : null;

  return (
    <>
      <Screen scroll edges={['top', 'left', 'right', 'bottom']}>
        <AppHeader variant="back" title="Order" subtitle={`#${order.id.slice(-6)}`} />

        <View style={{ gap: spacing.md, paddingTop: spacing.sm }}>
          <View
            style={[
              styles.card,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radii.card,
                padding: spacing.md,
                gap: spacing.sm,
              },
            ]}
          >
            <View style={styles.statusRow}>
              <OrderStatusBadge status={order.status} />
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                {timeAgo(order.createdAt)}
              </Text>
            </View>

            <Text style={[typography.h2, { color: colors.textPrimary }]}>
              {order.product?.title ?? 'Listing unavailable'}
            </Text>
            <PriceText price={order.amount} size="large" showDiscount={false} />

            {order.product ? (
              <SecondaryButton
                label="View listing"
                onPress={() =>
                  router.push({
                    pathname: '/product/[id]',
                    params: { id: order.product!.id },
                  })
                }
              />
            ) : null}
          </View>

          <View
            style={[
              styles.card,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radii.card,
                padding: spacing.md,
                gap: spacing.xs,
              },
            ]}
          >
            <Text style={[typography.bodyStrong, { color: colors.textPrimary }]}>
              {isSeller ? 'Buyer' : 'Seller'}
            </Text>
            <Text style={[typography.body, { color: colors.textSecondary }]}>
              {isSeller ? order.buyer.name : order.seller.name}
            </Text>
            {(isSeller ? order.buyer.phone : order.seller.phone) ? (
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                {isSeller ? order.buyer.phone : order.seller.phone}
              </Text>
            ) : null}
          </View>

          <View
            style={[
              styles.card,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radii.card,
                padding: spacing.md,
                gap: spacing.xxs,
              },
            ]}
          >
            <Text style={[typography.bodyStrong, { color: colors.textPrimary }]}>
              Delivery details
            </Text>
            <Text style={[typography.body, { color: colors.textSecondary }]}>
              {order.delivery.addressLine1}
              {order.delivery.addressLine2 ? `, ${order.delivery.addressLine2}` : ''}
            </Text>
            <Text style={[typography.body, { color: colors.textSecondary }]}>
              {order.delivery.city}, {order.delivery.state} {order.delivery.postalCode}
            </Text>
            <Text style={[typography.body, { color: colors.textSecondary }]}>
              Phone: {order.delivery.phone}
            </Text>
            {order.note ? (
              <Text style={[typography.caption, { color: colors.textMuted, marginTop: spacing.xs }]}>
                Note: {order.note}
              </Text>
            ) : null}
          </View>

          {pending && isSeller ? (
            <View style={{ gap: spacing.sm }}>
              <PrimaryButton
                label="Approve order"
                onPress={() => setAction('approve')}
                loading={approve.isPending}
                icon={<CheckCircle2 size={18} color={colors.onPrimary} strokeWidth={2} />}
              />
              <SecondaryButton
                label="Decline"
                onPress={() => setAction('reject')}
                loading={reject.isPending}
                icon={<XCircle size={18} color={colors.danger} strokeWidth={2} />}
                style={{ borderColor: colors.danger }}
              />
            </View>
          ) : null}

          {pending && isBuyer ? (
            <SecondaryButton
              label="Cancel request"
              onPress={() => setAction('cancel')}
              loading={cancel.isPending}
              style={{ borderColor: colors.danger }}
            />
          ) : null}
        </View>
      </Screen>

      <ConfirmDialog
        visible={Boolean(action)}
        title={actionCopy?.title ?? ''}
        message={actionCopy?.message ?? ''}
        confirmLabel={actionCopy?.confirm ?? 'Confirm'}
        destructive={action === 'reject' || action === 'cancel'}
        loading={busy}
        onConfirm={() => {
          if (action) runAction(action);
        }}
        onClose={() => setAction(null)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: StyleSheet.hairlineWidth },
  statusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
```

- [ ] **Step 3: Typecheck**

Run: `cd frontend && npx tsc --noEmit`

Expected: passes.

---

### Task 8: Buy sheet and Product Details CTA

**Files:**
- Create: `frontend/src/features/orders/buySchema.ts`
- Create: `frontend/src/features/orders/BuySheet.tsx`
- Modify: `frontend/src/features/products/ProductDetailsScreen.tsx`
- Create: `frontend/src/__tests__/buySchema.test.ts`

- [ ] **Step 1: Write the failing schema test**

Create `frontend/src/__tests__/buySchema.test.ts`:

```ts
import { buySchema } from '@/features/orders/buySchema';

const valid = {
  addressLine1: '12 MG Road',
  city: 'Pune',
  state: 'Maharashtra',
  postalCode: '411001',
  phone: '+91 98765 43210',
};

describe('buySchema', () => {
  it('accepts valid delivery details', () => {
    expect(buySchema.safeParse(valid).success).toBe(true);
  });

  it('rejects an invalid phone number', () => {
    expect(buySchema.safeParse({ ...valid, phone: 'abc' }).success).toBe(false);
  });

  it('rejects an invalid postal code', () => {
    expect(buySchema.safeParse({ ...valid, postalCode: '!!' }).success).toBe(false);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `cd frontend && npx jest src/__tests__/buySchema.test.ts --runInBand`

Expected: FAIL — module not found.

- [ ] **Step 3: Add the schema**

Create `frontend/src/features/orders/buySchema.ts`:

```ts
import { z } from 'zod';

export const buySchema = z.object({
  addressLine1: z.string().trim().min(3, 'Enter your address.').max(200),
  addressLine2: z.string().trim().max(200).optional(),
  city: z.string().trim().min(2, 'Enter your city.').max(80),
  state: z.string().trim().min(2, 'Enter your state.').max(80),
  postalCode: z
    .string()
    .trim()
    .min(3, 'Enter your PIN code.')
    .max(12)
    .regex(/^[A-Za-z0-9\s-]+$/, 'Enter a valid PIN code.'),
  phone: z
    .string()
    .trim()
    .min(7, 'Enter your phone number.')
    .max(20)
    .regex(/^\+?[0-9\s-]{7,20}$/, 'Enter a valid phone number.'),
  note: z.string().trim().max(300).optional(),
});

export type BuyForm = z.infer<typeof buySchema>;
```

- [ ] **Step 4: Add the BuySheet**

Create `frontend/src/features/orders/BuySheet.tsx`:

```tsx
import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { CheckCircle2 } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Text, View } from 'react-native';

import { CustomInput, PrimaryButton, SecondaryButton } from '@/components/common';
import { PriceText } from '@/components/product';
import { BottomSheet } from '@/components/sheets';
import { useCreateOrderMutation } from '@/hooks';
import { useAuthStore } from '@/store/authStore';
import { useToastStore } from '@/store/toastStore';
import { useTheme } from '@/theme';
import type { Order, Product } from '@/types';
import { getErrorMessage } from '@/utils/errors';

import { buySchema, type BuyForm } from './buySchema';

type BuySheetProps = {
  product: Product;
  visible: boolean;
  onClose: () => void;
};

export function BuySheet({ product, visible, onClose }: BuySheetProps) {
  const { colors, spacing, typography } = useTheme();
  const user = useAuthStore((state) => state.user);
  const showToast = useToastStore((state) => state.show);
  const mutation = useCreateOrderMutation();
  const [created, setCreated] = useState<Order | null>(null);

  const defaultValues = useMemo<BuyForm>(
    () => ({
      addressLine1: '',
      addressLine2: '',
      city: user?.city ?? '',
      state: user?.state ?? '',
      postalCode: '',
      phone: user?.phone ?? '',
      note: '',
    }),
    [user?.city, user?.phone, user?.state],
  );

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<BuyForm>({
    resolver: zodResolver(buySchema),
    defaultValues,
    mode: 'onChange',
  });

  useEffect(() => {
    if (!visible) {
      setCreated(null);
      reset(defaultValues);
    }
  }, [defaultValues, reset, visible]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      const order = await mutation.mutateAsync({
        productId: product.id,
        delivery: {
          addressLine1: values.addressLine1,
          addressLine2: values.addressLine2 || undefined,
          city: values.city,
          state: values.state,
          postalCode: values.postalCode,
          phone: values.phone,
        },
        note: values.note || undefined,
      });
      setCreated(order);
    } catch (error) {
      showToast({ message: getErrorMessage(error) });
    }
  });

  const close = () => {
    setCreated(null);
    reset(defaultValues);
    onClose();
  };

  if (created) {
    return (
      <BottomSheet
        visible={visible}
        onClose={close}
        title="Request sent"
        subtitle="The seller will review your request."
        footer={
          <View style={{ gap: spacing.sm }}>
            <PrimaryButton
              label="View order"
              onPress={() => {
                close();
                router.push({ pathname: '/orders/[id]', params: { id: created.id } });
              }}
            />
            <SecondaryButton label="Done" onPress={close} />
          </View>
        }
      >
        <View style={{ alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.lg }}>
          <CheckCircle2 size={44} color={colors.success} strokeWidth={1.8} />
          <Text style={[typography.body, { color: colors.textSecondary, textAlign: 'center' }]}>
            Your request for “{product.title}” is pending seller approval.
          </Text>
        </View>
      </BottomSheet>
    );
  }

  return (
    <BottomSheet
      visible={visible}
      onClose={close}
      title="Buy this item"
      subtitle="Add delivery details for the seller."
      scrollable
      footer={
        <PrimaryButton
          label="Send request"
          onPress={() => void onSubmit()}
          loading={mutation.isPending}
        />
      }
    >
      <View style={{ gap: spacing.sm, paddingBottom: spacing.md }}>
        <PriceText price={product.price} size="large" />

        <Controller
          control={control}
          name="addressLine1"
          render={({ field }) => (
            <CustomInput
              label="Address line 1"
              placeholder="House, street, area"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={errors.addressLine1?.message}
            />
          )}
        />
        <Controller
          control={control}
          name="addressLine2"
          render={({ field }) => (
            <CustomInput
              label="Address line 2 (optional)"
              placeholder="Flat, landmark"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={errors.addressLine2?.message}
            />
          )}
        />
        <Controller
          control={control}
          name="city"
          render={({ field }) => (
            <CustomInput
              label="City"
              placeholder="Pune"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={errors.city?.message}
            />
          )}
        />
        <Controller
          control={control}
          name="state"
          render={({ field }) => (
            <CustomInput
              label="State"
              placeholder="Maharashtra"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={errors.state?.message}
            />
          )}
        />
        <Controller
          control={control}
          name="postalCode"
          render={({ field }) => (
            <CustomInput
              label="PIN code"
              placeholder="411001"
              keyboardType="number-pad"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={errors.postalCode?.message}
            />
          )}
        />
        <Controller
          control={control}
          name="phone"
          render={({ field }) => (
            <CustomInput
              label="Phone"
              placeholder="9876543210"
              keyboardType="phone-pad"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={errors.phone?.message}
            />
          )}
        />
        <Controller
          control={control}
          name="note"
          render={({ field }) => (
            <CustomInput
              label="Note (optional)"
              placeholder="Anything the seller should know?"
              multiline
              numberOfLines={3}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={errors.note?.message}
            />
          )}
        />
      </View>
    </BottomSheet>
  );
}

```

- [ ] **Step 5: Wire the Product Details CTA**

In `frontend/src/features/products/ProductDetailsScreen.tsx`:

1. Remove `MessageCircle` from the `lucide-react-native` import and add `ShoppingBag`.
2. Remove `useStartConversationMutation` from the hooks import.
3. Add `import { BuySheet } from '@/features/orders/BuySheet';`.
4. Remove `const startConversation = useStartConversationMutation();`.
5. Add `const [buyOpen, setBuyOpen] = useState(false);`.
6. Remove `handleChat` and add:

```tsx
  const handleBuy = useCallback(() => {
    if (!product || product.status !== 'active') return;
    if (!userId) {
      router.push('/login');
      return;
    }
    setBuyOpen(true);
  }, [product, userId]);
```

7. Update the status badge block:

```tsx
{!isAvailable ? (
  <View
    style={[
      styles.statusBadge,
      {
        backgroundColor:
          product.status === 'reserved' ? colors.warningSoft : colors.dangerSoft,
        borderRadius: radii.full,
      },
    ]}
  >
    <Text
      style={[
        typography.micro,
        styles.statusBadgeText,
        {
          color:
            product.status === 'reserved' ? colors.warning : colors.danger,
        },
      ]}
    >
      {product.status === 'reserved'
        ? 'Reserved'
        : product.status === 'sold'
          ? 'Sold'
          : 'Inactive'}
    </Text>
  </View>
) : null}
```

8. Replace the non-owner CTA:

```tsx
<PrimaryButton
  label={
    isAvailable
      ? 'Buy now'
      : product.status === 'reserved'
        ? 'Reserved'
        : product.status === 'sold'
          ? 'Item sold'
          : 'Listing inactive'
  }
  onPress={handleBuy}
  disabled={!isAvailable}
  icon={
    <ShoppingBag size={18} color={colors.onPrimary} strokeWidth={2} />
  }
  style={styles.actionButton}
/>
```

9. Add before the closing `</View>` of the screen (next to `SellerSheet`):

```tsx
<BuySheet
  product={product}
  visible={buyOpen}
  onClose={() => setBuyOpen(false)}
/>
```

- [ ] **Step 6: Run the schema test and typecheck**

Run:

```bash
cd frontend && npx jest src/__tests__/buySchema.test.ts --runInBand
cd frontend && npx tsc --noEmit
```

Expected: 3 tests pass; typecheck passes.

---

### Task 9: My Listings reserved tab + Profile Orders menu

**Files:**
- Modify: `frontend/src/features/listings/MyListingsScreen.tsx`
- Modify: `frontend/src/features/profile/ProfileScreen.tsx`
- Modify: `frontend/src/components/product/ProductCard.tsx`

- [ ] **Step 1: Update My Listings**

In `frontend/src/features/listings/MyListingsScreen.tsx`:

1. Add `ClipboardList` to the lucide import.
2. Verify the temporary `reserved` entry added in Task 4 is present in
   `EMPTY_COPY` (no change needed if it is already there).
3. Add `onViewRequest: () => void` to `ListingRowProps` and destructure it.
4. Update `statusTone`:

```ts
  const statusTone =
    item.status === 'active'
      ? { bg: colors.successSoft, text: colors.success, label: 'Active' }
      : item.status === 'reserved'
        ? { bg: colors.warningSoft, text: colors.warning, label: 'Reserved' }
        : item.status === 'sold'
          ? { bg: colors.dangerSoft, text: colors.danger, label: 'Sold' }
          : { bg: colors.surfaceMuted, text: colors.textSecondary, label: 'Inactive' };
```

5. Replace the status action block:

```tsx
{item.status === 'active' ? (
  <Pressable ...>Mark sold</Pressable>
) : item.status === 'reserved' ? (
  <Pressable
    onPress={onViewRequest}
    disabled={busy}
    accessibilityRole="button"
    accessibilityLabel={`View request for ${item.title}`}
    style={({ pressed }) => [
      styles.statusAction,
      {
        backgroundColor: colors.warningSoft,
        borderRadius: radii.input,
        opacity: busy ? 0.5 : pressed ? 0.8 : 1,
      },
    ]}
  >
    <ClipboardList size={15} color={colors.warning} strokeWidth={2} />
    <Text style={[typography.captionStrong, { color: colors.warning }]}>
      View request
    </Text>
  </Pressable>
) : (
  <Pressable ...>Relist</Pressable>
)}
```

6. Hide edit/delete for reserved:

```tsx
{item.status !== 'reserved' ? (
  <View style={styles.iconActions}>
    {/* existing IconButtons */}
  </View>
) : null}
```

7. In `MyListingsScreen`:

```ts
  const counts = useMemo(
    () => ({
      active: myListings.filter((item) => item.status === 'active').length,
      reserved: myListings.filter((item) => item.status === 'reserved').length,
      sold: myListings.filter((item) => item.status === 'sold').length,
      inactive: myListings.filter((item) => item.status === 'inactive').length,
    }),
    [myListings],
  );

  const segments = useMemo(
    () => [
      { label: `Active (${counts.active})`, value: 'active' as const },
      { label: `Reserved (${counts.reserved})`, value: 'reserved' as const },
      { label: `Sold (${counts.sold})`, value: 'sold' as const },
      { label: `Inactive (${counts.inactive})`, value: 'inactive' as const },
    ],
    [counts.active, counts.inactive, counts.reserved, counts.sold],
  );

  const handleViewRequest = useCallback(() => {
    router.push('/orders?role=selling');
  }, []);
```

8. Pass `onViewRequest={handleViewRequest}` in `renderItem` and add it to deps.

- [ ] **Step 2: Update Profile menu**

In `frontend/src/features/profile/ProfileScreen.tsx`:

1. Replace the `MessageCircle` import with `ClipboardList`.
2. Replace the “My Chats” `ListRow`:

```tsx
<ListRow
  title="Orders"
  subtitle="Buying and selling activity"
  icon={<ClipboardList size={19} color={colors.primary} />}
  onPress={() => router.push('/orders')}
/>
```

3. Update the sign-out copy:

```tsx
message="You will need to sign in again to access your listings, orders, and saved items."
```

- [ ] **Step 3: Add reserved tone to ProductCard**

In `frontend/src/components/product/ProductCard.tsx`, add to `getStatusTone`:

```ts
    case 'reserved':
      return {
        label: 'Reserved',
        background: colors.warningSoft,
        foreground: colors.warning,
      };
```

- [ ] **Step 4: Typecheck and lint**

Run:

```bash
cd frontend && npx tsc --noEmit
cd frontend && npx expo lint
```

Expected: passes.

---

### Task 10: Notifications + socket order updates

**Files:**
- Modify: `frontend/src/services/mappers.ts`
- Modify: `frontend/src/components/notifications/NotificationItem.tsx`
- Modify: `frontend/src/features/notifications/NotificationsScreen.tsx`
- Modify: `frontend/src/services/socket.ts`

- [ ] **Step 1: Remove the legacy API notification chat field**

In `frontend/src/services/mappers.ts`, remove `conversationId` from
`ApiNotification.data`. This is the API payload type only; the seed
notifications use `AppNotification.target`, so they are unaffected.

- [ ] **Step 2: Verify the order notification visuals**

Task 4 already added the `order` label and icon to
`frontend/src/components/notifications/NotificationItem.tsx` so the type
addition would compile. Confirm both are present:

```ts
const TYPE_LABELS: Record<NotificationType, string> = {
  order: 'Order',
  message: 'Message',
  listing: 'Listing',
  price: 'Price drop',
  system: 'System',
};
```

```ts
    case 'order':
      return { icon: Package, color: colors.primary };
```

Keep the `message` label/case for now; Task 13 removes it after the seed
notifications are deleted.

- [ ] **Step 3: Update the notifications screen**

In `frontend/src/features/notifications/NotificationsScreen.tsx`:

1. Change `NotificationFilter`:

```ts
type NotificationFilter = 'all' | 'order' | 'listing';
```

2. Replace `FILTERS`:

```ts
const FILTERS: readonly FilterOption[] = [
  { label: 'All', value: 'all' },
  { label: 'Listings', value: 'listing' },
  { label: 'Orders', value: 'order' },
];
```

3. Update `EMPTY_STATES`:

```ts
  all: {
    title: 'No notifications yet',
    description:
      'Updates about your orders, listings, and price drops will appear here.',
    actionLabel: 'Browse listings',
    onAction: () => router.push('/listing'),
  },
  order: {
    title: 'No order updates yet',
    description: 'Buyer requests and order decisions will show up here.',
    actionLabel: 'View orders',
    onAction: () => router.push('/orders'),
  },
  listing: {
    title: 'No listing updates',
    description: 'Price drops and activity on your listings will appear here.',
    actionLabel: 'View my listings',
    onAction: () => router.push('/profile/listings'),
  },
```

4. Update `matchesFilter`:

```ts
  if (filter === 'order') return notification.type === 'order';
  return LISTING_TYPES.includes(notification.type);
```

5. Keep the `case 'chat'` branch in `navigateToTarget` for now; legacy seeded
   notifications still use it. Task 13 removes it after deleting the seed.

- [ ] **Step 4: Add the order socket listener**

In `frontend/src/services/socket.ts`:

1. Add:

```ts
type OrderUpdatedEvent = {
  orderId: string;
  productId?: string;
  status?: string;
};
```

2. Inside `connectSocket`, add:

```ts
  socket.on('order:updated', (event: OrderUpdatedEvent) => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.orders });
    void queryClient.invalidateQueries({ queryKey: queryKeys.products });
    void queryClient.invalidateQueries({ queryKey: queryKeys.myListings });
    if (event?.productId) {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.product(event.productId),
      });
    }
  });
```

3. Keep the `notification:new` listener and the existing chat listeners/functions
   for now; Task 12 removes them with the chat feature.

- [ ] **Step 5: Typecheck**

Run: `cd frontend && npx tsc --noEmit`

Expected: passes.

---

## Phase 3 — Chat Removal

### Task 11: Backend chat removal + OpenAPI chat cleanup

**Files:**
- Delete: `backend/src/modules/chat/**`
- Delete: `backend/tests/chat.test.ts`
- Delete: `backend/src/scripts/seedDemo.ts`
- Modify: `backend/src/scripts/seed.ts`
- Modify: `backend/src/routes.ts`
- Modify: `backend/src/sockets/socket.ts`
- Modify: `backend/src/sockets/emitter.ts`
- Modify: `backend/src/modules/notifications/notification.model.ts`
- Modify: `backend/src/docs/openapi.ts`

- [ ] **Step 1: Delete the chat module, chat test, and demo seed**

`seedDemo.ts` imports the chat models, so it must be removed in the same task
as the chat module to keep the backend compiling.

Run:

```bash
cd backend
rm -rf src/modules/chat
rm tests/chat.test.ts
rm src/scripts/seedDemo.ts
```

Modify `backend/src/scripts/seed.ts`:

1. Remove `import { seedDemoData } from './seedDemo';`.
2. Remove the block:

```ts
  if (!env.isProduction) {
    await seedDemoData();
  }
```

- [ ] **Step 2: Remove the chat route**

Modify `backend/src/routes.ts`:

```ts
import { Router } from 'express';
import authRoutes from './modules/auth/auth.routes';
import userRoutes from './modules/users/user.routes';
import productRoutes from './modules/products/product.routes';
import categoryRoutes from './modules/categories/category.routes';
import wishlistRoutes from './modules/wishlist/wishlist.routes';
import notificationRoutes from './modules/notifications/notification.routes';
import reportRoutes from './modules/reports/report.routes';
import adminRoutes from './modules/admin/admin.routes';
import orderRoutes from './modules/orders/order.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/products', productRoutes);
router.use('/categories', categoryRoutes);
router.use('/wishlist', wishlistRoutes);
router.use('/orders', orderRoutes);
router.use('/notifications', notificationRoutes);
router.use('/reports', reportRoutes);
router.use('/admin', adminRoutes);

export default router;
```

- [ ] **Step 3: Remove chat socket handlers**

Replace `backend/src/sockets/socket.ts` with:

```ts
import type { Server as HttpServer } from 'node:http';
import { Server, type Socket } from 'socket.io';
import { env } from '../config/env';
import { User } from '../modules/users/user.model';
import { verifyAccessToken } from '../utils/token';
import { setSocketServer } from './emitter';

function extractToken(socket: Socket): string | null {
  const authToken = socket.handshake.auth?.token;
  if (typeof authToken === 'string' && authToken.length > 0) return authToken;

  const header = socket.handshake.headers.authorization;
  if (typeof header === 'string' && header.toLowerCase().startsWith('bearer ')) {
    return header.slice(7);
  }
  return null;
}

export function initSocket(httpServer: HttpServer): Server {
  const io = new Server(httpServer, {
    cors: {
      origin: env.corsOrigins === '*' ? true : env.corsOrigins,
      methods: ['GET', 'POST'],
    },
  });

  setSocketServer(io);

  io.use(async (socket, next) => {
    try {
      const token = extractToken(socket);
      if (!token) return next(new Error('Unauthorized'));

      const payload = verifyAccessToken(token);
      const user = await User.findOne({
        _id: payload.sub,
        isActive: true,
        isSuspended: false,
      }).select('_id');

      if (!user) return next(new Error('Unauthorized'));

      socket.data.userId = String(user._id);
      return next();
    } catch {
      return next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.data.userId as string;
    socket.join(`user:${userId}`);
    void User.updateOne({ _id: userId }, { $set: { lastSeenAt: new Date() } }).catch(
      () => {},
    );

    socket.on('disconnect', () => {
      void User.updateOne({ _id: userId }, { $set: { lastSeenAt: new Date() } }).catch(
        () => {},
      );
    });
  });

  return io;
}
```

- [ ] **Step 4: Remove the conversation emitter**

Modify `backend/src/sockets/emitter.ts` to keep only `setSocketServer`, `getSocketServer`, and `emitToUser`.

- [ ] **Step 5: Remove the legacy message notification type**

Now that the chat module and demo seed are gone, remove the remaining chat
fields from `backend/src/modules/notifications/notification.model.ts`:

```ts
export const NOTIFICATION_TYPES = [
  'listing',
  'product',
  'system',
  'moderation',
  'order',
] as const;
```

```ts
export interface INotificationData {
  orderId?: Types.ObjectId | null;
  productId?: Types.ObjectId | null;
  reportId?: Types.ObjectId | null;
}
```

```ts
const notificationDataSchema = new Schema<INotificationData>(
  {
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', default: null },
    productId: { type: Schema.Types.ObjectId, ref: 'Product', default: null },
    reportId: { type: Schema.Types.ObjectId, ref: 'Report', default: null },
  },
  { _id: false },
);
```

- [ ] **Step 6: Remove chat OpenAPI schemas/paths**

In `backend/src/docs/openapi.ts`:

1. Remove `conversationSchema` and `messageSchema` definitions.
2. Remove `Conversation` and `Message` from `components.schemas`.
3. Remove the `{ name: 'Chat' }` tag.
4. Remove the entire `/chat/conversations`, `/chat/conversations/unread-count`, `/chat/conversations/{id}/messages`, and `/chat/conversations/{id}/read` path blocks.
5. Update the notification schema enum to `['listing', 'product', 'system', 'moderation', 'order']`.
6. Replace `conversationId` in the notification data schema with `orderId`.

- [ ] **Step 7: Verify no chat references remain**

Run:

```bash
cd backend
rg -n "modules/chat|conversation:join|message:send|typing:start|emitToConversation|Conversation|Message|conversationId" src tests || true
npm test
npm run typecheck
```

Expected: no chat references; all tests pass; typecheck passes.

---

### Task 12: Frontend chat removal

**Files:**
- Delete: `frontend/src/app/(tabs)/chats.tsx`
- Delete: `frontend/src/app/chat/[id].tsx`
- Delete: `frontend/src/features/chat/**`
- Delete: `frontend/src/components/chat/**`
- Delete: `frontend/src/hooks/mutations/useChatMutations.ts`
- Delete: `frontend/src/hooks/queries/useChat.ts`
- Delete: `frontend/src/services/chatService.ts`
- Delete: `frontend/src/store/chatStore.ts`
- Delete: `frontend/src/store/typingStore.ts`
- Delete: `frontend/src/types/chat.ts`
- Delete: `frontend/src/data/seed/conversations.ts`
- Delete: `frontend/src/data/seed/messages.ts`
- Delete: `frontend/src/data/mockDb.ts`
- Modify: `frontend/src/data/seed/index.ts`
- Delete: `frontend/src/__tests__/chatStore.test.ts`
- Modify: `frontend/src/app/_layout.tsx`
- Modify: `frontend/src/providers/BackendSync.tsx`
- Modify: `frontend/src/hooks/index.ts`
- Modify: `frontend/src/services/index.ts`
- Modify: `frontend/src/services/mappers.ts`
- Modify: `frontend/src/services/socket.ts`
- Modify: `frontend/src/types/index.ts`
- Modify: `frontend/src/hooks/queryKeys.ts`
- Modify: `frontend/src/hooks/mutations/useListingMutations.ts`
- Modify: `frontend/src/components/common/LoadingSkeleton.tsx`

- [ ] **Step 1: Delete the chat files**

Run:

```bash
cd frontend
rm -f src/app/'(tabs)'/chats.tsx
rm -rf src/app/chat
rm -rf src/features/chat
rm -rf src/components/chat
rm -f src/hooks/mutations/useChatMutations.ts
rm -f src/hooks/queries/useChat.ts
rm -f src/services/chatService.ts
rm -f src/store/chatStore.ts
rm -f src/store/typingStore.ts
rm -f src/types/chat.ts
rm -f src/data/seed/conversations.ts
rm -f src/data/seed/messages.ts
rm -f src/data/mockDb.ts
rm -f src/__tests__/chatStore.test.ts
```

Modify `frontend/src/data/seed/index.ts` to remove:

```ts
export * from './conversations';
export * from './messages';
```

- [ ] **Step 2: Remove chat exports**

Modify `frontend/src/types/index.ts` to remove `export * from './chat';`.

Modify `frontend/src/services/index.ts` to remove `export * from './chatService';`.

Modify `frontend/src/hooks/index.ts` to remove the chat mutation and query exports.

Modify `frontend/src/hooks/queryKeys.ts` to remove `conversations`, `conversation`, and `messages`.

Modify `frontend/src/hooks/mutations/useListingMutations.ts` to remove `queryClient.invalidateQueries({ queryKey: queryKeys.conversations });`.

In `frontend/src/services/mappers.ts`:

1. Remove the `Conversation`, `Message`, and `MessageStatus` imports from `@/types`.
2. Delete `ApiConversation`, `ApiMessage`, and `ConversationSummary` type definitions.
3. Delete `mapApiConversation` and `mapApiMessage`.
4. Keep `ApiNotification`, `mapApiNotification`, and all product/order mappers.

- [ ] **Step 3: Remove the chat route from the root stack**

In `frontend/src/app/_layout.tsx`:

1. Remove `import { useChatStore } from '@/store/chatStore';`.
2. Remove `const chatsHydrated = useChatStore((state) => state.hasHydrated);`.
3. Remove `chatsHydrated` from the `ready` expression.
4. Remove `<Stack.Screen name="chat/[id]" ... />`.

In `frontend/src/components/common/LoadingSkeleton.tsx`:

1. Remove `'chat'` from `SkeletonVariant`.
2. Remove the `case 'chat'` branch from the `switch`.
3. Delete the `ChatSkeleton` function.

- [ ] **Step 4: Remove chat reset from BackendSync**

In `frontend/src/providers/BackendSync.tsx`:

1. Remove `import { useChatStore } from '@/store/chatStore';`.
2. Remove `useChatStore.getState().resetChats();`.

- [ ] **Step 5: Remove chat socket code**

In `frontend/src/services/socket.ts`:

1. Remove the `useTypingStore` import.
2. Remove `MessageEvent`, `ConversationEvent`, and `invalidateConversation`.
3. Remove the `message:new`, `conversation:updated`, `message:read`,
   `typing:start`, and `typing:stop` listeners.
4. Remove `joinConversation`, `leaveConversation`, `startTyping`, and
   `stopTyping`.
5. Keep the `order:updated` and `notification:new` listeners.

- [ ] **Step 6: Verify no chat references remain**

Run:

```bash
cd frontend
rg -n "chatStore|useChat|typingStore|conversations|conversationId" src || true
npx tsc --noEmit
npx expo lint
npx jest --runInBand
```

Expected: no chat store/hook/service references; typecheck/lint/tests pass.
`MessageCircle` and the `/chat/[id]` notification branch remain only for
legacy seeded notifications until Task 13 deletes the seed.

---

## Phase 4 — Seed Removal + Cleanup

### Task 13: Frontend seed removal + persistence migration

**Files:**
- Delete: `frontend/src/data/seed/**` (chat seed files and `mockDb.ts` were already removed in Task 12)
- Modify: `frontend/src/store/favoritesStore.ts`
- Modify: `frontend/src/store/notificationsStore.ts`
- Modify: `frontend/src/store/listingsStore.ts`
- Modify: `frontend/src/__tests__/stores.test.ts`
- Modify: `frontend/src/types/notification.ts`
- Verify: `frontend/src/services/mappers.ts` (no `conversationId`)
- Modify: `frontend/src/components/notifications/NotificationItem.tsx`
- Modify: `frontend/src/features/notifications/NotificationsScreen.tsx`

- [ ] **Step 1: Delete seed data**

Run:

```bash
cd frontend
rm -rf src/data/seed
rm -f src/data/mockDb.ts
```

- [ ] **Step 2: Empty the favorites store + migration**

In `frontend/src/store/favoritesStore.ts`:

1. Remove the seed import.
2. Change `ids: SEED_FAVORITE_IDS` to `ids: []`.
3. Change `resetFavorites: () => set({ ids: SEED_FAVORITE_IDS })` to `resetFavorites: () => set({ ids: [] })`.
4. Add to the persist options:

```ts
      version: 2,
      migrate: () => ({ ids: [] }),
```

- [ ] **Step 3: Empty the notifications store + migration**

In `frontend/src/store/notificationsStore.ts`:

1. Remove the seed import.
2. Change `notifications: SEED_NOTIFICATIONS` to `notifications: []`.
3. Change `resetNotifications` to `set({ notifications: [] })`.
4. Add:

```ts
      version: 2,
      migrate: () => ({ notifications: [] }),
```

- [ ] **Step 4: Empty the listings store + migration**

In `frontend/src/store/listingsStore.ts`:

1. Remove the seed import.
2. Change `listings: SEED_OWN_LISTINGS` to `listings: []`.
3. Change `resetListings` to `set({ listings: [] })`.
4. Add:

```ts
      version: 2,
      migrate: () => ({ listings: [] }),
```

- [ ] **Step 5: Update store tests**

Replace `frontend/src/__tests__/stores.test.ts` with:

```ts
import mockAsyncStorage from '@react-native-async-storage/async-storage/jest/async-storage-mock';

import { useFavoritesStore } from '@/store/favoritesStore';
import { useListingsStore } from '@/store/listingsStore';
import { useNotificationsStore } from '@/store/notificationsStore';

jest.mock('@react-native-async-storage/async-storage', () => mockAsyncStorage);

beforeEach(() => {
  useFavoritesStore.setState({ ids: [] });
  useNotificationsStore.setState({ notifications: [] });
  useListingsStore.getState().resetListings();
});

describe('useFavoritesStore', () => {
  test('toggles, removes, clears, and resets favorites', () => {
    useFavoritesStore.getState().toggle('p_iphone13');
    expect(useFavoritesStore.getState().ids).toEqual(['p_iphone13']);

    useFavoritesStore.getState().toggle('p_iphone13');
    expect(useFavoritesStore.getState().ids).toEqual([]);

    useFavoritesStore.getState().toggle('p_macbook_air');
    useFavoritesStore.getState().remove('p_macbook_air');
    expect(useFavoritesStore.getState().ids).toEqual([]);

    useFavoritesStore.getState().resetFavorites();
    expect(useFavoritesStore.getState().ids).toEqual([]);
  });
});

describe('useNotificationsStore', () => {
  test('starts empty and resets to empty', () => {
    expect(useNotificationsStore.getState().notifications).toEqual([]);
    useNotificationsStore.getState().resetNotifications();
    expect(useNotificationsStore.getState().notifications).toEqual([]);
  });
});

describe('useListingsStore', () => {
  test('creates, updates, changes status, deletes, and resets listings', () => {
    expect(useListingsStore.getState().listings).toEqual([]);

    const created = useListingsStore.getState().createListing({
      title: 'Study Lamp',
      description: 'Warm LED desk lamp with metal arm.',
      price: 1200,
      category: 'more',
      brand: 'Philips',
      condition: 'Good',
      images: ['https://example.com/lamp.jpg'],
      location: { city: 'Pune', state: 'Maharashtra' },
      specs: [{ label: 'Material', value: 'Metal' }],
    });

    expect(
      useListingsStore.getState().listings.some((p) => p.id === created.id),
    ).toBe(true);

    useListingsStore.getState().updateListing(created.id, { price: 1000 });
    expect(
      useListingsStore.getState().listings.find((p) => p.id === created.id)
        ?.price,
    ).toBe(1000);

    useListingsStore.getState().markSold(created.id);
    expect(
      useListingsStore.getState().listings.find((p) => p.id === created.id)
        ?.status,
    ).toBe('sold');

    useListingsStore.getState().relist(created.id);
    expect(
      useListingsStore.getState().listings.find((p) => p.id === created.id)
        ?.status,
    ).toBe('active');

    useListingsStore.getState().deleteListing(created.id);
    expect(
      useListingsStore.getState().listings.some((p) => p.id === created.id),
    ).toBe(false);

    useListingsStore.getState().resetListings();
    expect(useListingsStore.getState().listings).toEqual([]);
  });
});
```

- [ ] **Step 6: Finalize notification type cleanup**

Now that `frontend/src/data/seed/notifications.ts` is gone, remove the legacy
`message`/chat notification shapes:

Modify `frontend/src/types/notification.ts`:

```ts
export type NotificationType = 'order' | 'listing' | 'price' | 'system';

export type NotificationTarget =
  | { type: 'product'; id: string }
  | { type: 'listings' }
  | { type: 'settings' };
```

`frontend/src/services/mappers.ts` already had `conversationId` removed in
Task 10; verify it is absent.

In `frontend/src/components/notifications/NotificationItem.tsx`, remove
`MessageCircle` from the import, remove the `message` label from
`TYPE_LABELS`, and remove the `case 'message'` branch from `visualFor`.

In `frontend/src/features/notifications/NotificationsScreen.tsx`, remove the
`case 'chat'` branch from `navigateToTarget`.

- [ ] **Step 7: Verify no seed or legacy notification references remain**

Run:

```bash
cd frontend
rg -n "data/seed|SEED_|mockDb|conversationId|case 'chat'|/chat|MessageCircle" src || true
npx tsc --noEmit
npx jest --runInBand
```

Expected: no matches; tests pass.

---

### Task 14: Backend seed removal + cleanup script + test

**Files:**
- Create: `backend/src/scripts/cleanupDemoData.ts`
- Create: `backend/tests/cleanupDemoData.test.ts`
- Modify: `backend/package.json`
- Verify: `backend/src/scripts/seed.ts` (demo seeding removed in Task 11)

- [ ] **Step 1: Confirm demo seeding is gone**

Run:

```bash
cd backend
test ! -f src/scripts/seedDemo.ts
rg -n "seedDemo" src/scripts/seed.ts || true
```

Expected: the file is absent and `seed.ts` has no `seedDemo` reference.

- [ ] **Step 2: Add the cleanup script**

Create `backend/src/scripts/cleanupDemoData.ts`:

```ts
import mongoose from 'mongoose';

import { connectDatabase, disconnectDatabase } from '../config/database';
import { Product } from '../modules/products/product.model';
import { User } from '../modules/users/user.model';

export const DEMO_EMAILS = [
  'demo@resell.app',
  'aarav@resell.app',
  'priya@resell.app',
  'rohan@resell.app',
  'kabir@resell.app',
  'meera@resell.app',
  'sana@resell.app',
];

export type CleanupSummary = {
  users: number;
  products: number;
  orders: number;
  wishlist: number;
  notifications: number;
  conversations: number;
  messages: number;
};

export async function cleanupDemoData({
  apply,
}: {
  apply: boolean;
}): Promise<CleanupSummary> {
  const db = mongoose.connection.db;
  if (!db) throw new Error('Database is not connected');

  const demoUsers = await User.find({ email: { $in: DEMO_EMAILS } }).select('_id');
  const demoUserIds = demoUsers.map((user) => user._id);
  const demoProducts = await Product.find({ seller: { $in: demoUserIds } }).select('_id');
  const demoProductIds = demoProducts.map((product) => product._id);

  const conversations = db.collection('conversations');
  const messages = db.collection('messages');

  const demoConversations = await conversations
    .find({ participants: { $in: demoUserIds } })
    .project({ _id: 1 })
    .toArray();
  const demoConversationIds = demoConversations.map((conversation) => conversation._id);

  const orderFilter = {
    $or: [
      { buyer: { $in: demoUserIds } },
      { seller: { $in: demoUserIds } },
      { product: { $in: demoProductIds } },
    ],
  };
  const wishlistFilter = {
    $or: [
      { user: { $in: demoUserIds } },
      { product: { $in: demoProductIds } },
    ],
  };
  const notificationFilter = {
    $or: [
      { recipient: { $in: demoUserIds } },
      { 'data.conversationId': { $in: demoConversationIds } },
      { 'data.productId': { $in: demoProductIds } },
    ],
  };
  const messageFilter = { conversation: { $in: demoConversationIds } };

  const summary: CleanupSummary = {
    users: demoUserIds.length,
    products: demoProductIds.length,
    orders: await db.collection('orders').countDocuments(orderFilter),
    wishlist: await db.collection('wishlistitems').countDocuments(wishlistFilter),
    notifications: await db.collection('notifications').countDocuments(notificationFilter),
    conversations: demoConversationIds.length,
    messages: await messages.countDocuments(messageFilter),
  };

  if (!apply) return summary;

  await db.collection('orders').deleteMany(orderFilter);
  await db.collection('wishlistitems').deleteMany(wishlistFilter);
  await db.collection('notifications').deleteMany(notificationFilter);
  await messages.deleteMany(messageFilter);
  await conversations.deleteMany({ _id: { $in: demoConversationIds } });
  await Product.deleteMany({ _id: { $in: demoProductIds } });
  await User.deleteMany({ _id: { $in: demoUserIds } });

  return summary;
}

async function main(): Promise<void> {
  const apply = process.argv.includes('--apply');
  await connectDatabase();
  try {
    const summary = await cleanupDemoData({ apply });
    console.log(
      apply ? '[cleanup] demo data removed' : '[cleanup] dry run (pass --apply to delete)',
      summary,
    );
  } finally {
    await disconnectDatabase();
  }
}

if (typeof require !== 'undefined' && require.main === module) {
  main().catch(async (error) => {
    console.error('[cleanup] failed:', error);
    await disconnectDatabase().catch(() => {});
    process.exit(1);
  });
}
```

- [ ] **Step 3: Add the package script**

Modify `backend/package.json` scripts:

```json
    "seed": "tsx src/scripts/seed.ts",
    "cleanup:demo": "tsx src/scripts/cleanupDemoData.ts",
```

- [ ] **Step 4: Add the cleanup test**

Create `backend/tests/cleanupDemoData.test.ts`:

```ts
import mongoose from 'mongoose';
import { describe, expect, it } from 'vitest';

import { Product } from '../src/modules/products/product.model';
import { User } from '../src/modules/users/user.model';
import { cleanupDemoData } from '../src/scripts/cleanupDemoData';
import { createCategory, createProduct } from './helpers';

describe('cleanupDemoData', () => {
  it('removes demo users, products, and legacy chat rows but keeps real data', async () => {
    const category = await createCategory('Cleanup Category');
    const demo = await User.create({
      name: 'Demo',
      email: 'demo@resell.app',
      password: 'Password123',
      isEmailVerified: true,
    });
    const demoSeller = await User.create({
      name: 'Aarav',
      email: 'aarav@resell.app',
      password: 'Password123',
      isEmailVerified: true,
    });
    const real = await User.create({
      name: 'Real',
      email: 'real@example.com',
      password: 'Password123',
      isEmailVerified: true,
    });

    const demoProduct = await createProduct(demoSeller._id.toString(), category._id.toString());
    const realProduct = await createProduct(real._id.toString(), category._id.toString());

    const db = mongoose.connection.db!;
    const conversation = await db.collection('conversations').insertOne({
      participants: [demo._id, demoSeller._id],
      product: demoProduct._id,
    });
    await db.collection('messages').insertOne({
      conversation: conversation.insertedId,
      sender: demo._id,
      text: 'Hello',
    });

    const summary = await cleanupDemoData({ apply: true });

    expect(summary.users).toBe(2);
    expect(summary.products).toBe(1);
    expect(await User.findById(demo._id)).toBeNull();
    expect(await User.findById(demoSeller._id)).toBeNull();
    expect(await User.findById(real._id)).not.toBeNull();
    expect(await Product.findById(demoProduct._id)).toBeNull();
    expect(await Product.findById(realProduct._id)).not.toBeNull();
    expect(await db.collection('conversations').countDocuments()).toBe(0);
    expect(await db.collection('messages').countDocuments()).toBe(0);
  });

  it('does not delete anything in dry-run mode', async () => {
    const demo = await User.create({
      name: 'Demo',
      email: 'demo@resell.app',
      password: 'Password123',
      isEmailVerified: true,
    });

    const summary = await cleanupDemoData({ apply: false });
    expect(summary.users).toBe(1);
    expect(await User.findById(demo._id)).not.toBeNull();
  });
});
```

- [ ] **Step 5: Run the cleanup tests and backend typecheck**

Run:

```bash
cd backend && npm test -- tests/cleanupDemoData.test.ts
cd backend && npm run typecheck
```

Expected: 2 tests pass; typecheck passes.

- [ ] **Step 6: Do not run the cleanup against the real database**

The dry run is safe:

```bash
cd backend && npm run cleanup:demo
```

Do **not** run `npm run cleanup:demo -- --apply` without explicit user approval.

---

### Task 15: OpenAPI orders + final verification

**Files:**
- Modify: `backend/src/docs/openapi.ts`
- No code changes; final verification.

- [ ] **Step 1: Add the order schema**

In `backend/src/docs/openapi.ts`, add near the other schemas:

```ts
const orderSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    product: { allOf: [{ $ref: '#/components/schemas/Product' }], nullable: true },
    buyer: { $ref: '#/components/schemas/User' },
    seller: { $ref: '#/components/schemas/User' },
    amount: { type: 'number' },
    delivery: {
      type: 'object',
      properties: {
        addressLine1: { type: 'string' },
        addressLine2: { type: 'string', nullable: true },
        city: { type: 'string' },
        state: { type: 'string' },
        postalCode: { type: 'string' },
        phone: { type: 'string' },
      },
    },
    note: { type: 'string', nullable: true },
    status: {
      type: 'string',
      enum: ['pending', 'confirmed', 'rejected', 'cancelled'],
    },
    createdAt: { type: 'string', format: 'date-time' },
    respondedAt: { type: 'string', format: 'date-time', nullable: true },
    cancelledAt: { type: 'string', format: 'date-time', nullable: true },
  },
};
```

Register it in `components.schemas`:

```ts
      Order: orderSchema,
```

- [ ] **Step 2: Add the order paths**

Add to the `paths` object:

```ts
    '/orders': {
      get: {
        tags: ['Orders'],
        summary: 'List my orders',
        security: bearer,
        parameters: [
          queryParam('role', { type: 'string', enum: ['buying', 'selling'] }),
          queryParam('status', {
            type: 'string',
            enum: ['pending', 'confirmed', 'rejected', 'cancelled'],
          }),
          ...pageLimitParams,
        ],
        responses: {
          200: successResponse(
            'Orders',
            {
              type: 'object',
              properties: {
                items: { type: 'array', items: { $ref: '#/components/schemas/Order' } },
              },
            },
            true,
          ),
        },
      },
      post: {
        tags: ['Orders'],
        summary: 'Create a purchase request',
        security: bearer,
        requestBody: jsonBody({
          type: 'object',
          required: ['productId', 'delivery'],
          properties: {
            productId: { type: 'string' },
            delivery: {
              type: 'object',
              required: ['addressLine1', 'city', 'state', 'postalCode', 'phone'],
              properties: {
                addressLine1: { type: 'string' },
                addressLine2: { type: 'string' },
                city: { type: 'string' },
                state: { type: 'string' },
                postalCode: { type: 'string' },
                phone: { type: 'string' },
              },
            },
            note: { type: 'string' },
          },
        }),
        responses: {
          201: successResponse('Order request sent', {
            type: 'object',
            properties: { order: { $ref: '#/components/schemas/Order' } },
          }),
        },
      },
    },
    '/orders/summary': {
      get: {
        tags: ['Orders'],
        summary: 'Get pending order counts',
        security: bearer,
        responses: {
          200: successResponse('Order summary', {
            type: 'object',
            properties: {
              pendingBuying: { type: 'integer' },
              pendingSelling: { type: 'integer' },
            },
          }),
        },
      },
    },
    '/orders/{id}': {
      get: {
        tags: ['Orders'],
        summary: 'Get an order',
        security: bearer,
        parameters: [pathParam('id', 'Order id')],
        responses: {
          200: successResponse('Order', {
            type: 'object',
            properties: { order: { $ref: '#/components/schemas/Order' } },
          }),
          403: errorResponse('Not a party to this order'),
        },
      },
    },
    '/orders/{id}/approve': {
      patch: {
        tags: ['Orders'],
        summary: 'Approve a pending order (seller)',
        security: bearer,
        parameters: [pathParam('id', 'Order id')],
        responses: {
          200: successResponse('Order approved', {
            type: 'object',
            properties: { order: { $ref: '#/components/schemas/Order' } },
          }),
        },
      },
    },
    '/orders/{id}/reject': {
      patch: {
        tags: ['Orders'],
        summary: 'Reject a pending order (seller)',
        security: bearer,
        parameters: [pathParam('id', 'Order id')],
        responses: {
          200: successResponse('Order declined', {
            type: 'object',
            properties: { order: { $ref: '#/components/schemas/Order' } },
          }),
        },
      },
    },
    '/orders/{id}/cancel': {
      patch: {
        tags: ['Orders'],
        summary: 'Cancel a pending order (buyer)',
        security: bearer,
        parameters: [pathParam('id', 'Order id')],
        responses: {
          200: successResponse('Order cancelled', {
            type: 'object',
            properties: { order: { $ref: '#/components/schemas/Order' } },
          }),
        },
      },
    },
```

Add `{ name: 'Orders' }` to the tags list.

- [ ] **Step 3: Run the full backend suite**

Run:

```bash
cd backend
npm test
npm run typecheck
npm run build
```

Expected: all tests pass; typecheck/build pass.

- [ ] **Step 4: Run the full frontend suite**

Run:

```bash
cd frontend
npx tsc --noEmit
npx expo lint
npx jest --runInBand
```

Expected: all pass.

- [ ] **Step 5: Manual smoke test (Expo)**

1. Start the backend: `cd backend && npm run dev`.
2. Ensure `frontend/.env` `EXPO_PUBLIC_API_URL` points at the running backend
   (use your machine IP for a device, or `http://localhost:5001/api/v1` for
   web/simulator).
3. Start Expo: `cd frontend && npx expo start`.
4. If the database has no demo users (fresh DB), register a seller and a buyer
   and create an active listing as the seller. Otherwise use an existing demo
   buyer/seller.
5. Sign in as a buyer. Open an active listing. Tap **Buy now**. Fill delivery details. Submit.
6. Confirm the listing shows **Reserved** and disappears from Browse.
7. Sign in as the seller. Open **Orders → Selling**. Approve the request.
8. Confirm the listing is **Sold**, the buyer receives an **Order confirmed** notification, and the Orders badge updates.
9. Repeat with reject and cancel paths.
10. Open My Listings; confirm the Reserved tab shows the pending item and **View request** opens Orders → Selling.
11. Confirm there is no Chats tab, no chat route, and no chat icon/button.
12. Confirm Profile has an Orders menu item and the sign-out copy no longer mentions chats.
13. Confirm Notifications has All / Listings / Orders filters and order notifications have no deep link.
14. Restart the app; confirm no seeded favorites, notifications, or listings reappear (persist migration).

- [ ] **Step 6: Final cleanup verification**

Run:

```bash
cd /home/pritesh/Diwali-Assignment/ReactNative/ReShell
rg -n "chatStore|useChat|typingStore|/chat|MessageCircle|ChatSkeleton|conversations|conversationId|SEED_|data/seed|mockDb" \
  --glob '!**/cleanupDemoData.ts' \
  --glob '!**/cleanupDemoData.test.ts' \
  backend/src backend/tests frontend/src || true
```

Expected: no matches. The cleanup script and its test intentionally reference
the legacy `conversations` collection and `data.conversationId`, so they are
excluded from this check.

- [ ] **Step 7: Ask for cleanup-script approval**

Report the dry-run summary from `npm run cleanup:demo` to the user. Only run `npm run cleanup:demo -- --apply` after explicit approval.

---

## Execution Order Rationale

- Phase 1 adds orders without touching chat, so the app remains functional throughout.
- Phase 2 adds the Orders UI while chat code still exists; the Chats tab is replaced but chat screens are not deleted until Phase 3.
- Phase 3 removes chat backend and frontend together (including the chat-dependent demo seed), then verifies no references remain.
- Phase 4 removes frontend seeds and adds the cleanup script. The script is tested against the test DB and only dry-run against the real DB until approval.
- The final task updates OpenAPI and runs the full verification matrix.
