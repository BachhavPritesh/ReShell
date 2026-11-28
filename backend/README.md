# ReSell Backend

Production-minded REST + Socket.IO backend for the ReSell second-hand marketplace mobile app.

Built with Node.js, Express 5, TypeScript, MongoDB/Mongoose, JWT, Zod, Cloudinary, Socket.IO, Swagger, and Vitest.

## Features

- Mobile-first bearer-token authentication (no cookies) with access + rotating refresh tokens
- Registration, login, logout, logout-all, email verification, forgot/reset password
- bcrypt password hashing; refresh/reset/verification tokens are stored only as SHA-256 hashes
- Roles (`user`, `admin`), ownership checks, account deactivation and suspension
- Profiles, avatar upload, public profiles, seller profiles with active listings
- Listings with images, condition, category, location, specs, status, search, filters, sorting, pagination
- Cloudinary image uploads with a local-disk fallback for development
- MIME, file-size, file-count, and image-signature validation; only trusted upload URLs are accepted
- Categories with seeded defaults and admin management
- Wishlist with duplicate protection
- Real-time chat with conversations, message pagination, read receipts, unread counts, typing indicators
- Notifications with pagination, read state, delete, and Expo push-token architecture
- Product/user reports, duplicate-report prevention, admin moderation
- Swagger/OpenAPI documentation at `/api-docs`
- Centralized error handling, Helmet, CORS, rate limiting, MongoDB operator-injection protection
- Vitest + Supertest integration tests against an isolated test database

## Requirements

- Node.js **>= 22.12** (tested on Node 26)
- MongoDB **>= 7** (tested on MongoDB 8.3)
- npm

## Quick start

```bash
cd backend
npm install
cp .env.example .env
npm run seed
npm run dev
```

- API: `http://localhost:5000/api/v1`
- Health: `http://localhost:5000/api/v1/health`
- Swagger UI: `http://localhost:5000/api-docs`
- OpenAPI JSON: `http://localhost:5000/api-docs.json`

The seed script creates the default categories and an admin account using `ADMIN_EMAIL` / `ADMIN_PASSWORD` (development defaults: `admin@resell.app` / `Admin@12345`). Change these in production.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start the API with hot reload (`tsx watch`) |
| `npm run build` | Compile production JavaScript to `dist/` |
| `npm start` | Run the compiled server (`dist/server.js`) |
| `npm run typecheck` | TypeScript check without emitting |
| `npm test` | Run the Vitest integration suite |
| `npm run test:watch` | Run tests in watch mode |
| `npm run seed` | Seed categories and the admin account |
| `npm run seed:prod` | Run the compiled seed script |

## Environment variables

Copy `.env.example` to `.env`. Important variables:

| Variable | Default | Notes |
| --- | --- | --- |
| `NODE_ENV` | `development` | `development`, `test`, or `production` |
| `PORT` | `5000` | HTTP port |
| `SERVER_URL` | `http://localhost:5000` | Used to normalize local upload URLs |
| `CORS_ORIGINS` | `*` | Comma-separated origins, or `*` |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/resell` | Main database |
| `TEST_MONGODB_URI` | `mongodb://127.0.0.1:27017/resell_test` | Test database |
| `JWT_ACCESS_SECRET` | dev value | **Must be strong and unique in production** |
| `JWT_REFRESH_SECRET` | dev value | **Must be strong and unique in production** |
| `JWT_ACCESS_EXPIRES_IN` | `15m` | Access token lifetime |
| `JWT_REFRESH_EXPIRES_DAYS` | `30` | Refresh token lifetime |
| `UPLOAD_DIR` | `uploads` | Local upload fallback directory |
| `MAX_FILE_SIZE_MB` | `5` | Per-image limit |
| `MAX_PRODUCT_IMAGES` | `8` | Images per listing |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | empty | Cloudinary is used when all three are set |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` | empty | Nodemailer SMTP; JSON transport is used when empty |
| `MAIL_FROM` | `ReSell <no-reply@resell.app>` | Sender |
| `CLIENT_URL` | `http://localhost:8081` | Base URL used in email links |
| `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` | dev admin | Seed admin credentials |
| `EXPO_PUSH_ACCESS_TOKEN` | empty | Optional Expo push access token |

Production startup refuses default/equal JWT secrets.

## Response format

Every response is JSON and uses the same envelope.

Success:

```json
{
  "success": true,
  "message": "Success",
  "data": {},
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 42,
    "totalPages": 3,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

Error:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "email", "message": "A valid email address is required" }]
}
```

`meta` is present on paginated endpoints. Single resources are wrapped with a named key (`data.product`, `data.user`, `data.conversation`, etc.).

## Authentication

1. `POST /api/v1/auth/register` returns `{ user, tokens }`. In development it also returns `verificationToken`; in production the token is emailed.
2. Send `Authorization: Bearer <accessToken>` on protected requests.
3. When the access token expires, call `POST /api/v1/auth/refresh` with `{ refreshToken }`. Tokens rotate on every refresh; reusing an old refresh token revokes all active sessions.
4. `POST /api/v1/auth/logout` with `{ refreshToken }` revokes that session. `POST /api/v1/auth/logout-all` requires a bearer token and revokes every session.
5. Email verification and password reset use single-use, hashed tokens. In development, `verificationToken` / `resetToken` are returned for easy testing; in production they are sent by email.

Roles are `user` and `admin`. Admin routes require an admin bearer token.

## Uploads

- If all Cloudinary variables are set, images go to Cloudinary.
- Otherwise images are written to `UPLOAD_DIR` and served from `/uploads/...` (development fallback).
- Two supported flows:
  1. Upload first: `POST /api/v1/products/images` (multipart field `images`, up to 8), then create/update the listing with the returned `{ url, publicId }` objects.
  2. Upload with the listing: `POST /api/v1/products` or `PATCH /api/v1/products/:id` as `multipart/form-data` with `images` files. Structured fields (`location`, `specs`, `images`, `removeImagePublicIds`) are accepted as JSON strings.
- Only JPEG, PNG, and WebP are allowed; file signatures are checked, not just the client MIME type.
- User-supplied URLs are rejected unless they point at the configured Cloudinary account or the local `/uploads/` path.
- Replaced images, deleted listings, and replaced avatars have their assets removed.

## API overview

All paths are prefixed with `/api/v1`.

### Auth

| Method | Path |
| --- | --- |
| POST | `/auth/register` |
| POST | `/auth/login` |
| POST | `/auth/refresh` |
| POST | `/auth/logout` |
| POST | `/auth/logout-all` |
| GET | `/auth/me` |
| POST | `/auth/verify-email` |
| POST | `/auth/resend-verification` |
| POST | `/auth/forgot-password` |
| POST | `/auth/reset-password` |

### Users

| Method | Path |
| --- | --- |
| GET | `/users/me` |
| PATCH | `/users/me` |
| DELETE | `/users/me` |
| POST | `/users/me/avatar` |
| GET | `/users/:id` |
| GET | `/users/:id/products` |

### Products

| Method | Path |
| --- | --- |
| GET | `/products` |
| POST | `/products` |
| POST | `/products/images` |
| GET | `/products/my/listings` |
| GET | `/products/:id` |
| PATCH | `/products/:id` |
| DELETE | `/products/:id` |
| PATCH | `/products/:id/sold` |
| PATCH | `/products/:id/hide` |
| PATCH | `/products/:id/unhide` |

Supported query filters: `q`, `category` (id or slug), `minPrice`, `maxPrice`, `condition` (comma-separated), `city`, `brand`, `seller`, `featured`, `sort` (`newest`, `oldest`, `price_asc`, `price_desc`, `popular`, `relevance`), `page`, `limit`.

### Categories

| Method | Path | Access |
| --- | --- | --- |
| GET | `/categories` | Public |
| GET | `/categories/:id` | Public (id or slug) |
| POST | `/categories` | Admin |
| PATCH | `/categories/:id` | Admin |
| DELETE | `/categories/:id` | Admin (blocked if listings use it) |

### Wishlist

| Method | Path |
| --- | --- |
| GET | `/wishlist` |
| GET | `/wishlist/:productId` |
| POST | `/wishlist/:productId` |
| DELETE | `/wishlist/:productId` |

### Chat

| Method | Path |
| --- | --- |
| GET | `/chat/conversations` |
| POST | `/chat/conversations` |
| GET | `/chat/conversations/unread-count` |
| GET | `/chat/conversations/:id/messages` |
| POST | `/chat/conversations/:id/messages` |
| PATCH | `/chat/conversations/:id/read` |

`POST /chat/conversations` takes `{ productId }`. A seller must also pass `participantId` (the buyer). Buyers are inferred from the authenticated user. Non-participants receive `403` for messages and read operations.

Messages are paginated newest-first internally and returned in chronological order for the requested page. Use `before` (ISO date) for cursor-style pagination.

### Notifications

| Method | Path |
| --- | --- |
| GET | `/notifications` |
| GET | `/notifications/unread-count` |
| PATCH | `/notifications/read-all` |
| PATCH | `/notifications/:id/read` |
| DELETE | `/notifications/:id` |
| POST | `/notifications/push-token` |
| DELETE | `/notifications/push-token` |

`push-token` accepts `{ token }` (Expo push token). Notifications are emitted over Socket.IO as `notification:new` and sent through the Expo Push API when tokens are registered.

### Reports

| Method | Path |
| --- | --- |
| POST | `/reports` |
| GET | `/reports/my` |

Report body: `{ targetType: "product" | "user", targetId, reason, description? }`. Duplicate active reports by the same reporter are rejected with `409`. Admins are notified.

### Admin

| Method | Path |
| --- | --- |
| GET | `/admin/reports` |
| PATCH | `/admin/reports/:id` |
| PATCH | `/admin/products/:id/moderate` |
| PATCH | `/admin/users/:id/suspend` |
| GET | `/admin/users` |
| GET | `/admin/stats` |

Moderation actions: `hide`, `restore`, `delete`, `feature`, `unfeature`. Suspend body: `{ suspend: true | false, reason? }`; send `suspend: false` to reinstate.

### Health

`GET /api/v1/health` returns status, uptime, timestamp, environment, and database state.

## Socket.IO

Connect with the access token:

```ts
import { io } from 'socket.io-client';

const socket = io('http://localhost:5000', {
  auth: { token: accessToken },
});
```

Client events:

| Event | Payload |
| --- | --- |
| `conversation:join` | `{ conversationId }` |
| `conversation:leave` | `{ conversationId }` |
| `message:send` | `{ conversationId, text, clientId? }` |
| `message:read` | `{ conversationId }` |
| `typing:start` / `typing:stop` | `{ conversationId }` |

Server events:

| Event | Meaning |
| --- | --- |
| `message:new` | New message in a joined conversation |
| `message:read` | Read receipt |
| `typing:start` / `typing:stop` | Typing indicator |
| `conversation:updated` | Conversation list preview/unread update |
| `notification:new` | New notification |

Membership is validated for joins, sends, reads, and typing events. REST message sending also broadcasts real-time events.

## Testing

```bash
# MongoDB must be running locally
npm test
```

The suite uses an isolated database (`resell_test` by default), drops it once, recreates indexes, and clears collections between tests. Override with `TEST_MONGODB_URI`.

Coverage includes registration, duplicate registration, login, invalid login, auth middleware, refresh rotation/reuse, logout, product creation, ownership enforcement, search/filter/sort, uploads, wishlist duplicate prevention, chat permissions, notifications, reports, admin moderation, suspension, and validation errors.

Current suite: **28 tests across 5 files**.

## Project structure

```text
src/
  config/        env, database, cloudinary, mailer
  docs/          OpenAPI spec
  middleware/    auth, validation, errors, rate limits, uploads, sanitization
  modules/
    auth/        auth controller/service/routes/validation + refresh token model
    users/       user model, profile controller/service/routes
    products/    product model, controller/service/routes/validation
    categories/  category model, controller/service/routes/validation
    wishlist/    wishlist model, controller/service/routes/validation
    chat/        conversation/message models, controller/service/routes/validation
    notifications/ notification model, controller/service/routes/validation
    reports/     report model, controller/service/routes/validation
    admin/       admin controller/service/routes/validation
  sockets/       Socket.IO server + event emitter
  utils/         ApiError, ApiResponse, tokens, pagination, storage, push
  app.ts         Express app factory
  server.ts      HTTP + Socket.IO bootstrap and graceful shutdown
  scripts/       seed script
tests/           Vitest + Supertest integration tests
```

## Security notes

- Passwords hashed with bcrypt; password and token-hash fields are `select: false` and stripped from JSON.
- Refresh tokens are JWTs stored as SHA-256 hashes. Rotation and reuse detection are enforced.
- Access tokens are verified against the database on every protected request, so deactivation/suspension takes effect immediately.
- Zod validates every request body/query/params. Unknown fields are stripped, and services only accept explicit fields.
- MongoDB operator injection is blocked in bodies/params; query values are parsed by schemas and escaped before regex use.
- Helmet, CORS allow-list, general/auth/upload rate limits, and centralized error handling are enabled.
- Uploads use memory storage, random filenames, MIME + signature checks, size/count limits, and trusted-URL validation.
- No browser cookies are used anywhere; mobile clients can store tokens in `expo-secure-store`.

## Frontend integration

Use `http://<your-host>:5000/api/v1` as the Axios base URL. Attach the access token as a bearer header. On `401`, call `/auth/refresh` once, store the rotated tokens, and retry the request. Pagination metadata is always in `meta`; validation details are always in `errors[]`.

The backend is designed for Axios + TanStack Query: stable JSON envelopes, predictable status codes (`201` create, `200` read/update, `401` auth, `403` permission, `404` missing, `409` conflict, `413` file too large, `422` validation, `429` rate limit).
