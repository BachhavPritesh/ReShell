# ReSell — Orders, Chat Removal, and Seed Cleanup

**Design Spec**

- Date: 2026-11-26
- Status: Approved design, pending final spec review
- Scope: `frontend/` + `backend/`
- Stack: Expo SDK 58, React Native 0.88.1, Expo Router, TypeScript; Express 5, Zod 4, MongoDB/Mongoose, Socket.IO

---

## 1. Overview

Replace the chat feature with a buyer → seller purchase-approval flow:

1. A buyer opens a listing and taps **Buy now**.
2. The buyer enters delivery details and submits an order request.
3. The listing becomes **reserved** and disappears from Browse/Search.
4. The seller approves or rejects the request from the new **Orders** tab.
5. On approval the listing becomes **sold** and the buyer receives an **Order confirmed** notification. On rejection the listing returns to **active** and the buyer is notified.

Chat is removed end-to-end: frontend screens, tab, store, hooks, services, socket events, backend module, tests, seeds, and OpenAPI docs. The Chats tab is replaced by Orders.

All demo/seed data is removed from the codebase and frontend persistence. A cleanup script removes existing demo rows from the database; it is dry-run by default and is **not executed without explicit approval**. Categories and the admin account are configuration, not demo data, and are kept.

### Goals

- Durable order state with delivery details, price snapshot, and clear statuses.
- One active request per listing with safe, atomic state transitions.
- Seller approval/rejection and buyer cancellation.
- Notifications for every order event through the existing socket + push pipeline.
- Remove chat and seed data without leaving dead code, routes, or persisted demo state.
- Keep typecheck, lint, backend tests/build, and frontend tests green.

### Non-goals

- No real payment, escrow, shipping, or delivery tracking.
- No order completion/rating flow.
- No auto-expiry of pending requests.
- No order notification deep links (explicit decision; notifications are informational).
- No admin UI changes beyond removing chat stats and handling moderation of reserved listings.

---

## 2. Confirmed Decisions

| Decision | Choice |
| --- | --- |
| Chat removal | Full removal: frontend + backend + socket events + seeds + tests + docs |
| Buy flow input | Delivery address and phone, no payment |
| Orders UI | Replace Chats tab with Orders; Buying/Selling segments; order detail screen |
| Pending requests | One active request per listing; buyer can cancel; seller approves/rejects |
| Reserved listing | New `reserved` product status; hidden from Browse/Search; visible in My Listings and Orders; direct product view allowed with Buy disabled |
| Notifications | All order events: new request (seller), confirmed/declined (buyer), cancelled (seller) |
| Notification deep links | Not included; order notifications are informational only |
| Seed data | Remove frontend seed files + store seeding; remove backend demo seeding; keep categories/admin |
| Existing demo rows | Cleanup script, dry-run by default; run only after explicit approval |
| Verification | Backend tests/typecheck/build; frontend typecheck/lint/jest |

---

## 3. Architecture

### Backend

- New `orders` module following the existing module pattern: model, validation, service, controller, routes.
- New `reserved` product status and guarded transitions.
- `order` notification type and `orderId` notification data.
- `order:updated` socket event to both parties for live list/badge refresh.
- Chat module and chat socket handlers deleted.
- Demo seeding removed; cleanup script added.

### Frontend

- New Orders tab replacing Chats, with Buying/Selling segments.
- New order types, mapper, service, query keys, queries, and mutations.
- Buy sheet on Product Details with delivery form.
- Order detail screen with approve/reject/cancel actions.
- Chat UI, store, hooks, services, types, and socket listeners deleted.
- Notification type `order` added; `message` removed.
- Seed-backed stores initialize empty with a persistence migration that clears old seeded state.

### Implementation Phases

1. Backend removals: chat module/routes/socket/docs/tests, demo seeding, admin chat stat.
2. Backend orders: model, API, product status rules, notifications, socket event, tests.
3. Frontend removals: chat files/routes/imports, seed files, store initialization + migration.
4. Frontend orders: types/service/hooks, Orders tab/screens, buy sheet, product/my-listings/notifications updates, tests.
5. Verification and (only with explicit approval) database cleanup.

---

## 4. Data Model

### 4.1 Order

New file: `backend/src/modules/orders/order.model.ts`

```ts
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
  product: Types.ObjectId;   // ref Product
  buyer: Types.ObjectId;     // ref User
  seller: Types.ObjectId;    // ref User
  amount: number;            // price snapshot at request time
  delivery: IDeliveryDetails;
  note?: string;             // optional buyer note, max 300
  status: OrderStatus;       // default 'pending'
  respondedAt?: Date | null; // approve/reject timestamp
  cancelledAt?: Date | null; // buyer cancel timestamp
  createdAt: Date;
  updatedAt: Date;
}
```

Indexes:

- `{ buyer: 1, createdAt: -1 }`
- `{ seller: 1, createdAt: -1 }`
- Partial unique index: `{ product: 1 }` where `{ status: 'pending' }` — enforces one active request per listing.
- `{ status: 1, createdAt: -1 }`

Use `applyJsonTransform` so responses expose `id`.

### 4.2 Product status

- Backend `PRODUCT_STATUSES`: add `reserved`.
  `['active', 'sold', 'hidden', 'deleted', 'reserved']`
- Frontend `ListingStatus`: add `reserved`.
- Frontend `API_TO_APP_STATUS`: `reserved: 'reserved'`.

Reserved listings are excluded from Browse/Search because `listProducts` filters `status: 'active'` (unchanged). My Listings includes reserved by default (`status: { $ne: 'deleted' }`).

### 4.3 Notification changes

`backend/src/modules/notifications/notification.model.ts`:

- `NOTIFICATION_TYPES`: remove `message`, add `order`.
  `['listing', 'product', 'system', 'moderation', 'order']`
- `INotificationData`: remove `conversationId`; add `orderId` (ref `Order`).
- Keep `productId` and `reportId`.

Order notifications include `data: { orderId, productId }`. The existing `createNotification` already emits `notification:new` over Socket.IO and sends Expo push.

Frontend:

- `NotificationType`: `'order' | 'listing' | 'price' | 'system'`.
- Remove `message` from filters, labels, icons, and the chat target.
- Legacy `message` notifications in the DB map to `system` until the cleanup script deletes them.

---

## 5. Order Lifecycle

### 5.1 State transitions

| Action | Actor | Order transition | Product transition | Notification |
| --- | --- | --- | --- | --- |
| Request | Buyer | create `pending` | `active → reserved` (atomic) | Seller: "New order request" |
| Approve | Seller | `pending → confirmed` | `reserved → sold` | Buyer: "Order confirmed" |
| Reject | Seller | `pending → rejected` | `reserved → active` | Buyer: "Order declined" |
| Cancel | Buyer | `pending → cancelled` | `reserved → active` | Seller: "Order cancelled" |

Terminal states: `confirmed`, `rejected`, `cancelled`. No further transitions.

### 5.2 Atomicity and races

- **Reserve first, then create.** Use:
  ```ts
  Product.findOneAndUpdate(
    { _id: productId, status: 'active' },
    { $set: { status: 'reserved' } },
    { returnDocument: 'after' },
  )
  ```
  If `null`, return `409 Conflict` ("This listing is no longer available").
- Create the order after a successful reserve. If order creation fails:
  - If no pending order exists for the product, revert `reserved → active`.
  - If a pending order exists (duplicate-key race), leave the product reserved.
- The partial unique index is the final guard for concurrent requests.
- Approve/reject/cancel use conditional updates on `{ _id, status: 'pending' }`. If no document matches, return `409`.
- Product updates use conditional filters (`{ _id, status: 'reserved' }`) so a stale action cannot corrupt a newer state.
- No MongoDB transactions; the project may run on a standalone server. Compensating updates keep state consistent.

### 5.3 Rules and edge cases

- Buyer cannot order their own listing (`422`).
- Only `active` products can be requested; `reserved`, `sold`, `hidden`, `deleted` → `409`.
- Seller cannot edit, hide, delete, or manually mark a reserved listing as sold (`409`). They must approve/reject the pending order.
- Reserved listings are visible via direct product URL/detail to any authenticated or anonymous viewer, with Buy disabled and a "Reserved" label.
- Admin moderation `hide`/`delete` on a reserved listing:
  - Cancels the pending order (`cancelled`, `cancelledAt` set).
  - Notifies the buyer "Order cancelled" with the moderation reason.
  - Emits `order:updated` to both parties.
  - Then applies the moderation action and notifies the seller as today.
- Admin `restore`: unchanged (`soldAt` ? `sold` : `active`).
- If a product is deleted after a confirmed order, order reads still return the order with a null product; the UI shows "Listing unavailable".
- Pending orders do not expire automatically (non-goal).
- A suspended buyer/seller cannot act because `authenticate` rejects suspended users.

---

## 6. Backend API

Base path: `/api/v1/orders`. All routes require `authenticate`.

### 6.1 Endpoints

| Method | Path | Actor | Purpose |
| --- | --- | --- | --- |
| `POST` | `/orders` | Buyer | Create a purchase request |
| `GET` | `/orders?role=buying\|selling&status=&page=&limit=` | Buyer/Seller | List my orders |
| `GET` | `/orders/summary` | Buyer/Seller | Pending counts for badges |
| `GET` | `/orders/:id` | Buyer or seller of that order | Order detail |
| `PATCH` | `/orders/:id/approve` | Seller | Approve pending order |
| `PATCH` | `/orders/:id/reject` | Seller | Reject pending order |
| `PATCH` | `/orders/:id/cancel` | Buyer | Cancel pending order |

Route order matters: register `GET /summary` before `GET /:id`, otherwise `summary` is parsed as an order id.

### 6.2 Create request

`POST /orders`

```json
{
  "productId": "64f...",
  "delivery": {
    "addressLine1": "12 MG Road",
    "addressLine2": "Flat 4B",
    "city": "Bengaluru",
    "state": "Karnataka",
    "postalCode": "560001",
    "phone": "9876543210"
  },
  "note": "Please pack carefully"
}
```

Validation (`createOrderSchema`):

- `productId`: 24-char hex ObjectId.
- `delivery.addressLine1`: 3–200 chars.
- `delivery.addressLine2`: optional, max 200.
- `delivery.city`: 2–80.
- `delivery.state`: 2–80.
- `delivery.postalCode`: 3–12, letters/digits/spaces/hyphens.
- `delivery.phone`: 7–20, digits with optional leading `+`, spaces, or hyphens.
- `note`: optional, max 300.

Behavior:

1. Load product; 404 if missing/deleted.
2. Reject own listing (`422`).
3. Atomically reserve `active → reserved`; 409 if unavailable.
4. Create order with `amount = product.price`, `buyer`, `seller`.
5. Notify seller.
6. Emit `order:updated` to buyer and seller.
7. Return populated order (`201`).

### 6.3 List

`GET /orders?role=buying&status=pending&page=1&limit=20`

- `role`: `buying` (default) → `{ buyer: userId }`; `selling` → `{ seller: userId }`.
- `status`: optional `ORDER_STATUSES`.
- Sorted `createdAt: -1`.
- Response shape matches wishlist: `sendSuccess(res, { items }, 'Orders fetched', 200, meta)`.

Populate:

- `product`: the full product document (the standard shape consumed by `mapApiProduct`; nested `category`/`seller` population is optional for order cards)
- `buyer`: `name avatar phone`
- `seller`: `name avatar phone`

`avatar` is the backend `{ url }` object; the frontend mapper converts it to `avatarUrl`. If the product was deleted after a confirmed order, `populate` returns `null` and the API returns `product: null`.

### 6.4 Summary

`GET /orders/summary`

```json
{ "data": { "pendingBuying": 2, "pendingSelling": 3 } }
```

Used by the Orders tab badge and segment labels.

### 6.5 Detail

`GET /orders/:id`

- 404 if not found.
- 403 if the requester is neither buyer nor seller.
- Returns the populated order.

### 6.6 Approve / Reject / Cancel

- `PATCH /orders/:id/approve` (seller only)
  - Order `pending → confirmed`, `respondedAt` set.
  - Product `reserved → sold` (`soldAt` set).
  - Notify buyer; emit `order:updated`.
- `PATCH /orders/:id/reject` (seller only)
  - Order `pending → rejected`, `respondedAt` set.
  - Product `reserved → active`.
  - Notify buyer; emit `order:updated`.
- `PATCH /orders/:id/cancel` (buyer only)
  - Order `pending → cancelled`, `cancelledAt` set.
  - Product `reserved → active`.
  - Notify seller; emit `order:updated`.
- Invalid actor → `403`; non-pending order → `409`; product not reserved → `409`.

### 6.7 Service and files

New files:

- `backend/src/modules/orders/order.model.ts`
- `backend/src/modules/orders/order.validation.ts`
- `backend/src/modules/orders/order.service.ts`
- `backend/src/modules/orders/order.controller.ts`
- `backend/src/modules/orders/order.routes.ts`

Service functions:

- `createOrder(buyerId, input)`
- `getOrders(userId, query)`
- `getOrderSummary(userId)`
- `getOrder(userId, orderId)`
- `approveOrder(sellerId, orderId)`
- `rejectOrder(sellerId, orderId)`
- `cancelOrder(buyerId, orderId)`

Register in `backend/src/routes.ts`:

```ts
import orderRoutes from './modules/orders/order.routes';
router.use('/orders', orderRoutes);
```

### 6.8 Notification copy

| Event | Recipient | Title | Body |
| --- | --- | --- | --- |
| New request | Seller | `New order request` | `"{buyerName}" wants to buy "{productTitle}" for ₹{amount}.` |
| Approved | Buyer | `Order confirmed` | `Your order for "{productTitle}" was confirmed by the seller.` |
| Rejected | Buyer | `Order declined` | `The seller declined your order for "{productTitle}".` |
| Cancelled | Seller | `Order cancelled` | `The buyer cancelled the order for "{productTitle}".` |

All use `type: 'order'`, `data: { orderId, productId }`.

### 6.9 Live order updates

After every order transition, the service emits to both buyer and seller:

```ts
emitToUser(String(order.buyer), 'order:updated', {
  orderId: String(order._id),
  productId: String(order.product),
  status: order.status,
});
emitToUser(String(order.seller), 'order:updated', { ...same });
```

The frontend listens for `order:updated` and invalidates order lists, the order detail, the order summary, the affected product, Browse, and My Listings. This keeps badges and screens current without polling.

---

## 7. Backend Changes to Existing Modules

### 7.1 Products

`backend/src/modules/products/product.service.ts`:

| Function | Change |
| --- | --- |
| `getProductById` | Allow `reserved` visibility for all viewers (currently only active/owner/admin). |
| `updateProduct` | Reject if status is `reserved` (`409`). |
| `markProductSold` | Reject if status is `reserved` (`409`); seller must use order approve/reject. |
| `hideProduct` | Reject if status is `reserved` (`409`). |
| `deleteProduct` | Reject if status is `reserved` (`409`). |
| `unhideProduct` | Unchanged (only hidden → active). |
| `listProducts` | Unchanged (`status: 'active'`). |
| `getMyListings` | Unchanged filter; reserved included by default and selectable via `status`. |

`PRODUCT_STATUSES` gains `reserved`; validation enums update automatically.

### 7.2 Admin

`backend/src/modules/admin/admin.service.ts`:

- Remove `Conversation` import, `totalConversations`, and the `conversations` field from `getStats()`.
- In `moderateProduct`:
  - `hide` and `delete`: if `product.status === 'reserved'`, find the pending order, set `cancelled`/`cancelledAt`, and notify the buyer before applying the moderation action.
  - `restore`: unchanged.
- Update admin stats docs/tests if they assert `conversations`.

### 7.3 Notifications

- Model changes per §4.3.
- No service API change; `createNotification` remains the single delivery path.
- Remove any `message`-specific references.

### 7.4 Socket

`backend/src/sockets/socket.ts`:

- Keep authentication, `user:{id}` room join, `lastSeenAt`, and disconnect handling.
- Delete conversation/message/typing handlers and related Zod schemas/imports.
- Keep `notification:new` emission via `emitter.ts`.

`backend/src/sockets/emitter.ts`:

- Delete `emitToConversation`.
- Keep `emitToUser` and `getSocketServer`.

### 7.5 Chat removal (backend)

Delete:

- `backend/src/modules/chat/**` (controller, routes, service, validation, conversation model, message model).
- `backend/tests/chat.test.ts`.
- Chat paths/schemas in `backend/src/docs/openapi.ts`.

Update:

- `backend/src/routes.ts`: remove chat import/mount.
- `backend/src/sockets/socket.ts`: remove chat handlers.
- `backend/src/sockets/emitter.ts`: remove conversation emitter.
- `backend/src/modules/notifications/notification.model.ts`: remove `message` + `conversationId`.
- `backend/src/modules/admin/admin.service.ts`: remove conversation stats.
- `backend/src/scripts/seedDemo.ts`: deleted with demo seeding.
- Any remaining imports found by `rg "modules/chat|conversation:join|message:send|typing:start|emitToConversation"`.

### 7.6 OpenAPI

`backend/src/docs/openapi.ts`:

- Remove `/chat/**` paths and `Conversation`/`Message` schemas.
- Add `/orders` paths and an `Order` schema (summary fields, statuses, delivery).
- Update admin stats schema to remove `conversations`.

---

## 8. Frontend

### 8.1 Types

New `frontend/src/types/order.ts` (imports `Product` from `./product`):

```ts
export type OrderStatus = 'pending' | 'confirmed' | 'rejected' | 'cancelled';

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
  product: Product | null; // null if the listing was deleted after confirmation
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

Export from `frontend/src/types/index.ts`.

`ListingStatus` in `frontend/src/types/product.ts`: add `'reserved'`.

`NotificationType` in `frontend/src/types/notification.ts`:

```ts
export type NotificationType = 'order' | 'listing' | 'price' | 'system';

export type NotificationTarget =
  | { type: 'product'; id: string }
  | { type: 'listings' }
  | { type: 'settings' };
```

Remove the chat target. Order notifications have no target (informational only).

### 8.2 Service and mapper

`frontend/src/services/orderService.ts`:

- `create(input)` → `POST /orders`
- `list(role, status?)` → `GET /orders?...` via `apiRequestWithMeta`
- `summary()` → `GET /orders/summary`
- `get(id)` → `GET /orders/:id`
- `approve(id)`, `reject(id)`, `cancel(id)` → `PATCH`

`frontend/src/services/mappers.ts`:

- Add `ApiOrder`, `ApiOrderSummary`, `mapApiOrder`, `mapApiOrderSummary`.
- `mapApiOrder`: `product: api.product ? mapApiProduct(api.product) : null`; map buyer/seller `avatar.url → avatarUrl`.
- Remove conversation/message mapping (`ApiConversation`, `ConversationSummary`, `mapApiConversation`, `mapApiMessage`).
- Add `reserved: 'reserved'` to `API_TO_APP_STATUS`.
- `mapApiNotification`: `order → 'order'`; unknown/legacy `message → 'system'`.
- **Order notifications must not set a `target`**, even though `data.productId` is present. This enforces the "informational only, no deep links" decision. Keep the chat target removed.

`frontend/src/services/index.ts`: remove `chatService` export, add `orderService` if the barrel pattern is kept.

### 8.3 Query keys and hooks

`frontend/src/hooks/queryKeys.ts`:

```ts
orders: ['orders'] as const,
ordersList: (role: 'buying' | 'selling', status?: OrderStatus | 'all') =>
  ['orders', 'list', role, status ?? 'all'] as const,
order: (id: string) => ['orders', 'detail', id] as const,
orderSummary: ['orders', 'summary'] as const,
```

Remove conversation/message keys.

New hooks:

- `useOrdersQuery(role, status?)` — enabled when authenticated.
- `useOrderQuery(id)`.
- `useOrderSummaryQuery()` — enabled when authenticated.
- `useCreateOrderMutation()`.
- `useApproveOrderMutation()`, `useRejectOrderMutation()`, `useCancelOrderMutation()`.

Invalidation after mutations:

- `queryKeys.orders` prefix (lists, details, summary).
- `queryKeys.product(productId)`.
- `queryKeys.products`, `queryKeys.myListings`, `queryKeys.wishlist`.

Export from `frontend/src/hooks/index.ts`; remove chat hooks.

### 8.4 Navigation

- `frontend/src/app/(tabs)/chats.tsx` → `frontend/src/app/(tabs)/orders.tsx` (renders `OrdersScreen`).
- `frontend/src/app/(tabs)/_layout.tsx`: replace `chats` with `orders` (title `Orders`).
- `frontend/src/components/navigation/AppTabBar.tsx`:
  - `TAB_CONFIG.chats` → `orders: { label: 'Orders', icon: Package }`.
  - Remove `useConversationSummariesQuery` and chat unread badge.
  - Badge = `useOrderSummaryQuery().data?.pendingSelling` (only when authenticated).
- `frontend/src/app/_layout.tsx`:
  - Remove `<Stack.Screen name="chat/[id]" />`.
  - Add `<Stack.Screen name="orders/[id]" ... />`.
- New `frontend/src/app/orders/[id].tsx` renders `OrderDetailScreen`.

### 8.5 Orders UI

`frontend/src/features/orders/OrdersScreen.tsx`:

- Header "Orders".
- Segmented control: **Buying** / **Selling**.
- Status chips: All / Pending / Confirmed / Rejected / Cancelled.
- `useOrdersQuery(role, status)` + pull-to-refresh.
- Reads optional `role` search param (e.g. `/orders?role=selling`) for My Listings "View request".
- Empty states:
  - Buying: "No purchases yet" → Browse listings.
  - Selling: "No orders yet" → View my listings.
- Loading skeleton/error retry consistent with existing screens.

`frontend/src/features/orders/OrderCard.tsx`:

- Product image/title, amount, status badge, counterpart name, date.
- Label counterpart as "Seller" for buying and "Buyer" for selling.

`frontend/src/features/orders/OrderDetailScreen.tsx`:

- Product summary (tap → `/product/[id]`).
- Status banner + timeline.
- Delivery details (buyer's address/phone; seller sees the buyer's delivery info).
- Optional buyer note.
- Actions:
  - Seller + pending: **Approve** / **Reject** with confirmation dialog.
  - Buyer + pending: **Cancel request** with confirmation dialog.
  - Terminal states: no actions.
- Success/error toasts via existing `useToastStore`.
- Handles a missing/deleted product gracefully.

`frontend/src/features/orders/OrderStatusBadge.tsx`:

- Tone/label mapping for the four statuses.

### 8.6 Buy sheet

`frontend/src/features/orders/BuySheet.tsx` (modal):

- Opened by Product Details "Buy now".
- Form: addressLine1, addressLine2 (optional), city, state, postalCode, phone, note (optional).
- `react-hook-form` + Zod schema in `frontend/src/features/orders/buySchema.ts`.
- Prefill `phone`, `city`, `state` from `useAuthStore.user`; address fields empty.
- Price summary from the product.
- Submit → `useCreateOrderMutation` → success state with **View order** (`/orders/{id}`) and **Done**.
- Errors: inline validation + toast for API errors (409 "no longer available" is surfaced).
- Auth gate: if no token, `router.push('/login')` instead of opening the sheet.

### 8.7 Product Details

`frontend/src/features/products/ProductDetailsScreen.tsx`:

- Remove `handleChat` and the "Chat with seller" CTA.
- Primary CTA logic:
  - Own listing → **Edit listing** (unchanged).
  - `active` → **Buy now** (opens `BuySheet`).
  - `reserved` → disabled **Reserved**.
  - `sold` → disabled **Sold**.
  - inactive/hidden → disabled **Inactive**.
- Remove `startConversation`/chat mutation usage, the `MessageCircle` icon import, and the `handleChat` callback.
- No chat icon/button remains.

### 8.8 My Listings

`frontend/src/features/listings/MyListingsScreen.tsx`:

- Tabs: Active / **Reserved** / Sold / Inactive, with counts.
- Status tone/label for `reserved`.
- Reserved card action: **View request** → `/orders?role=selling`.
- Active actions unchanged; reserved items cannot be edited, hidden, deleted, or marked sold (backend enforces; UI hides those actions).
- Sold/inactive actions unchanged.

### 8.9 Notifications

- `frontend/src/components/notifications/NotificationItem.tsx`:
  - Labels: `order: 'Order'`, `listing: 'Listing'`, `price: 'Price drop'`, `system: 'System'`.
  - Icon: `Package` or `ClipboardCheck` for order; remove `MessageCircle`.
- `frontend/src/features/notifications/NotificationsScreen.tsx`:
  - Filters: All / Listings / Orders (remove Messages).
  - Remove `chat` target navigation; keep product/listings/settings.
  - Add an orders empty state ("No order updates yet" → View orders).
  - Update the All empty state copy to mention orders instead of chats.
- Order notifications have no target, so tapping marks them read and stays on the list.
- `mapApiNotification` handles legacy `message` rows as `system` until cleanup.

### 8.10 Profile

`frontend/src/features/profile/ProfileScreen.tsx`:

- Replace the "Messages" menu item with **Orders** → `/orders`.
- Update sign-out copy to remove "chats" (e.g. "listings, orders, and saved items").

### 8.11 Socket and sync

`frontend/src/services/socket.ts`:

- Keep `connectSocket`, `disconnectSocket`, and the `notification:new` listener.
- Remove message/conversation/typing listeners and the typing store import.
- Add `order:updated` listener: invalidate `queryKeys.orders`, `queryKeys.product(productId)` if provided, `queryKeys.products`, and `queryKeys.myListings`.
- Remove `joinConversation`, `leaveConversation`, `startTyping`, `stopTyping`.

`frontend/src/providers/BackendSync.tsx`:

- Remove `useChatStore` import and `resetChats()` call.
- Keep favorites/notifications sync and `queryClient.clear()` on logout.

### 8.12 Persistence migration

Seed-backed stores currently rehydrate old seeded state from AsyncStorage/localStorage. Setting initial state to `[]` is not enough for existing installs.

- `favoritesStore`: initial `ids: []`, `resetFavorites` → `[]`, persist `version: 2` with `migrate: () => ({ ids: [] })`.
- `notificationsStore`: initial `notifications: []`, `resetNotifications` → `[]`, persist `version: 2` with `migrate: () => ({ notifications: [] })`.
- `listingsStore`: initial `listings: []`, `resetListings` → `[]`, persist `version: 2` with `migrate: () => ({ listings: [] })`.
- Favorites/notifications re-sync from the backend via `BackendSync`; `listingsStore` is legacy and unused for display.
- Optionally remove the stale `resell-chats-v1` key during bootstrap.

---

## 9. Chat Removal Inventory

### Backend

Delete:

- `backend/src/modules/chat/chat.controller.ts`
- `backend/src/modules/chat/chat.routes.ts`
- `backend/src/modules/chat/chat.service.ts`
- `backend/src/modules/chat/chat.validation.ts`
- `backend/src/modules/chat/conversation.model.ts`
- `backend/src/modules/chat/message.model.ts`
- `backend/tests/chat.test.ts`

Update:

- `backend/src/routes.ts`
- `backend/src/sockets/socket.ts`
- `backend/src/sockets/emitter.ts`
- `backend/src/modules/notifications/notification.model.ts`
- `backend/src/modules/admin/admin.service.ts`
- `backend/src/docs/openapi.ts`
- `backend/src/scripts/seed.ts` / `seedDemo.ts`

### Frontend

Delete:

- `frontend/src/app/(tabs)/chats.tsx`
- `frontend/src/app/chat/` (entire directory)
- `frontend/src/features/chat/` (entire directory: `ChatListScreen.tsx`, `ConversationScreen.tsx`)
- `frontend/src/components/chat/` (entire directory: `ChatBubble.tsx`, `ChatInput.tsx`)
- `frontend/src/hooks/queries/useChat.ts`
- `frontend/src/hooks/mutations/useChatMutations.ts`
- `frontend/src/services/chatService.ts`
- `frontend/src/store/chatStore.ts`
- `frontend/src/store/typingStore.ts`
- `frontend/src/types/chat.ts`
- `frontend/src/data/seed/conversations.ts`
- `frontend/src/data/seed/messages.ts`
- `frontend/src/__tests__/chatStore.test.ts`

Update:

- `frontend/src/app/_layout.tsx`
- `frontend/src/app/(tabs)/_layout.tsx`
- `frontend/src/components/navigation/AppTabBar.tsx`
- `frontend/src/components/notifications/NotificationItem.tsx`
- `frontend/src/features/notifications/NotificationsScreen.tsx`
- `frontend/src/features/products/ProductDetailsScreen.tsx`
- `frontend/src/features/profile/ProfileScreen.tsx`
- `frontend/src/hooks/index.ts`
- `frontend/src/providers/BackendSync.tsx`
- `frontend/src/services/index.ts`
- `frontend/src/services/mappers.ts`
- `frontend/src/services/socket.ts`
- `frontend/src/types/index.ts`
- `frontend/src/types/notification.ts`

---

## 10. Seed Removal and Cleanup

### 10.1 Frontend

Delete the entire `frontend/src/data/seed/` directory:

- `conversations.ts`, `favorites.ts`, `messages.ts`, `notifications.ts`, `ownListings.ts`, `products.ts`, `profile.ts`, `sellers.ts`, `index.ts`

Delete `frontend/src/data/mockDb.ts` (unused).

Update stores:

- `favoritesStore` → empty initial state + migration.
- `notificationsStore` → empty initial state + migration.
- `listingsStore` → empty initial state + migration.
- `chatStore` deleted.

Update tests:

- `frontend/src/__tests__/stores.test.ts`: remove seed imports; assert empty initial/reset state; keep CRUD tests with inline fixtures.
- Delete `frontend/src/__tests__/chatStore.test.ts`.

### 10.2 Backend

`backend/src/scripts/seed.ts`:

- Keep category upserts and admin bootstrap.
- Remove `seedDemoData` import and the `if (!env.isProduction) await seedDemoData()` block.

Delete `backend/src/scripts/seedDemo.ts`.

### 10.3 Cleanup script

New `backend/src/scripts/cleanupDemoData.ts` and npm script:

```json
"db:cleanup-demo": "tsx src/scripts/cleanupDemoData.ts"
```

Demo accounts (from the removed seed):

- `demo@resell.app`
- `aarav@resell.app`
- `priya@resell.app`
- `rohan@resell.app`
- `kabir@resell.app`
- `meera@resell.app`
- `sana@resell.app`

Behavior:

- Default is **dry-run**: print what would be deleted and counts, then exit.
- `--apply` performs deletions.
- Steps:
  1. Find demo users by email; collect IDs.
  2. Find products whose seller is a demo user; collect IDs.
  3. Find orders where buyer/seller is a demo user or product is a demo product.
  4. Delete notifications where recipient is a demo user, `data.productId` is a demo product, or `data.orderId` is a demo order.
  5. Delete wishlist items for demo users/products.
  6. Delete reports where reporter is a demo user, or target is a demo user/product.
  7. Delete orders, products, and users.
  8. Drop the `conversations` and `messages` collections if they exist (chat removed).
- Keep categories and the admin account.
- Print per-collection counts; warn loudly before `--apply`.
- Seed demo images are remote Unsplash URLs, so no local upload assets need deletion.
- Do **not** run it automatically. The user must explicitly approve execution against the configured `MONGODB_URI`.

---

## 11. Testing

### 11.1 Backend

New `backend/tests/orders.test.ts`:

- 401 without auth.
- 422 for invalid delivery fields.
- 422 when buying own listing.
- Create order: product `active → reserved`, order `pending`, seller notification.
- Duplicate/race: second buyer gets 409; product remains reserved; only one pending order.
- Approve: non-seller 403; seller → `confirmed`, product `sold`, buyer notification.
- Reject: `rejected`, product `active`, buyer notification.
- Cancel: buyer → `cancelled`, product `active`, seller notification; seller cannot cancel (403).
- List buying/selling filters + summary counts.
- Reserved product excluded from `GET /products`; visible via `GET /products/:id`.
- Seller `PATCH /products/:id/sold`, `/hide`, `DELETE` return 409 while reserved.
- Admin hide/delete of a reserved product cancels the pending order and notifies the buyer.

Update:

- `backend/tests/products.test.ts` if any status assumptions break.
- Remove `backend/tests/chat.test.ts`.
- Admin stats assertions if they include `conversations`.

### 11.2 Frontend

New:

- `frontend/src/__tests__/orderMappers.test.ts`: status mapping, amount, delivery, counterpart mapping.
- `frontend/src/__tests__/buySchema.test.ts`: required fields, phone/postal validation, optional note/addressLine2.

Update:

- `frontend/src/__tests__/stores.test.ts`: empty initial state + reset; inline fixtures.
- Remove `frontend/src/__tests__/chatStore.test.ts`.

### 11.3 Verification commands

Backend:

```bash
cd backend
npm test
npm run typecheck
npm run build
```

Frontend:

```bash
cd frontend
npx tsc --noEmit
npx expo lint
npx jest --runInBand
```

Manual API smoke (after backend deploy):

- Create order → seller sees pending + notification.
- Approve → buyer notification, product sold, Browse no longer shows it.
- Reject/cancel → product active again.
- Reserved listing hidden from search but reachable via order detail.

---

## 12. Rollout and Data Cleanup

1. Deploy backend changes (chat removed, orders live).
2. Deploy/rebuild frontend (chat UI removed, Orders tab).
3. Verify with real accounts.
4. **With explicit approval**, run the cleanup script against the target database:
   ```bash
   cd backend
   npm run db:cleanup-demo -- --apply
   ```
5. Verify demo users/products/chats are gone; categories and admin remain.
6. Optionally drop unused persisted chat keys on devices (harmless if left).

Until step 4, existing demo rows remain visible. The code changes stop new demo seeding but do not delete existing rows.

---

## 13. Risks and Mitigations

| Risk | Mitigation |
| --- | --- |
| `reserved` status leaks into UI with missing labels/actions | Add it to backend/frontend enums, status maps, My Listings tabs, and product CTA; cover with tests |
| Two buyers request simultaneously | Atomic `active → reserved` update + partial unique index; 409 responses |
| Order/product state divergence | Conditional updates on both documents; compensating revert if order creation fails; admin moderation cancels pending orders |
| Existing seeded data persists on devices | Zustand persist `version` bump + `migrate` to empty arrays; backend re-sync for favorites/notifications |
| Demo rows remain in the DB | Dry-run cleanup script; explicit `--apply` approval; verification query after cleanup |
| Chat removal leaves dead imports/routes | Delete inventory + `rg` checks for `modules/chat`, `chatStore`, `useChat`, `typingStore`, `/chat`, `MessageCircle` |
| Order list not updating live | `order:updated` socket event invalidates order/product queries |
| Legacy `message` notifications after chat removal | Mapper falls back to `system`; cleanup script deletes them |
| Losing price accuracy if seller edits | `amount` snapshot at request time; reserved listings cannot be edited |

---

## 14. Non-Goals / Follow-ups

- Payment integration, shipping, delivery tracking, order completion, ratings.
- Pending-order expiry or reminders.
- Order notification deep links.
- Admin UI for orders.
- Substring search improvement (`$text` whole-word limitation noted earlier).

---

## 15. Decision Log

| # | Question | Decision |
| --- | --- | --- |
| 1 | Chat removal scope | Full removal |
| 2 | Buy flow input | Delivery details, no payment |
| 3 | Orders UI location | Replace Chats tab with Orders |
| 4 | Pending request rules | One active request; buyer can cancel; seller approves/rejects |
| 5 | Order notifications | All events (request, confirmed, declined, cancelled) |
| 6 | Existing demo rows | Cleanup script, explicit approval before running |
| 7 | Reserved listing behavior | `reserved` status, hidden from Browse/Search, visible in My Listings/Orders |
| 8 | Notification deep links | Not included (informational only) |
