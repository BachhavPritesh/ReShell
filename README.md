# ReShell (ReSell) — Full-Stack Second-Hand Marketplace

**ReShell (ReSell)** is a full-stack, mobile-first second-hand marketplace built with **Expo SDK 58 / React Native** and an **Express 5 + MongoDB + Socket.IO** backend. It supports end-to-end discovery, listing management, buyer-to-seller purchase requests, real-time order & notification updates, device GPS location detection, and light/dark theming across iOS, Android (Expo Go), and Web.

---

## Key Features

### Mobile & Web App (`frontend/`)
- **Authentication & Onboarding**: Email/password registration, OTP email verification, login, forgot/reset password, and persistent session refresh via `expo-secure-store` / `AsyncStorage`.
- **Discovery & Search**: Home feed, category browsing, debounced search, multi-filter sheets (category, condition, price range, sort), and device GPS location detection (`expo-location`) with reverse-geocoded city/state.
- **Listing Management**: 5-step create/edit listing wizard (Info, Pricing, Photos via `expo-image-picker`, GPS/manual Location, Preview) plus **My Listings** management (Active, Sold, Inactive).
- **Direct Buy & Order Workflow**: Buyers submit purchase requests with delivery details; sellers review, accept, or decline incoming requests in **Orders & Cart**. Accepted orders mark the listing as sold, auto-decline competing pending requests, and appear in the buyer's Cart.
- **Real-Time Notifications**: Live `Socket.IO` updates (`order:created`, `order:updated`, `notification:new`) with in-app toasts, unread badge counts, pull-to-refresh sync, and mark-read / mark-all-read actions.
- **Favorites, Profile & Settings**: Persistent wishlist synced with the backend, editable profile with avatar upload & GPS location, and light/dark/system theme switching.

### REST & Real-Time API (`backend/`)
- **Authentication & Security**: Bearer JWT access tokens + rotating SHA-256-hashed refresh tokens, bcrypt password hashing, Helmet, CORS, rate limiting, and request validation via Zod v4.
- **Orders & Notifications**: Transactional buy-request lifecycle (`pending`, `accepted`, `rejected`, `cancelled`), automated notifications, Expo push token registration, and `Socket.IO` user rooms (`user:<id>`).
- **Media Uploads**: `multer` + Cloudinary integration with local-disk fallback (`uploads/`) and MIME/file-size/signature validation.
- **Moderation & Docs**: Listing/user reporting, admin moderation endpoints, and interactive Swagger/OpenAPI documentation at `/api-docs`.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | Expo SDK 58, React Native 0.88, React 19, TypeScript 6, Expo Router, TanStack Query v5, Zustand v5, React Hook Form + Zod v4, `expo-location`, `react-native-svg`, `react-native-reanimated` v4, `socket.io-client` |
| **Backend** | Node.js (>= 22.12), Express 5, TypeScript 5.9, MongoDB / Mongoose 9, Zod v4, Socket.IO 4.8, JWT, bcryptjs, Multer, Cloudinary, Nodemailer, Swagger UI |
| **Testing** | Jest 30 + `jest-expo` (frontend), Vitest 5 + Supertest (backend) |

---

## Project Structure

```text
ReShell/
├── backend/                  # Express 5 + Mongoose + Socket.IO API
│   ├── src/
│   │   ├── config/           # Env, MongoDB, Cloudinary, Mailer
│   │   ├── docs/             # OpenAPI 3 specification (Swagger UI)
│   │   ├── middleware/       # Auth, Zod validation, rate-limit, upload, errors
│   │   ├── modules/          # auth, users, categories, products, wishlist, orders, notifications, reports, admin
│   │   ├── scripts/          # seed.ts (categories + admin), cleanupDemoData.ts
│   │   ├── sockets/          # Socket.IO auth & user event emitter
│   │   └── utils/            # ApiError, ApiResponse, pagination, tokens, storage, push
│   └── tests/                # Vitest + Supertest integration tests
├── frontend/                 # Expo SDK 58 + Expo Router app
│   ├── src/
│   │   ├── app/              # File-based routes & auth/onboarding guards
│   │   ├── components/       # Common UI, SVG brand logo, product cards, sheets, tab bar
│   │   ├── features/         # auth, onboarding, home, products, listings, orders, favorites, notifications, profile, settings
│   │   ├── hooks/            # TanStack Query hooks & mutations
│   │   ├── providers/        # AppProviders, React Query client, BackendSync
│   │   ├── services/         # API client, mappers, Socket.IO client, domain services
│   │   ├── store/            # Persisted Zustand stores
│   │   ├── theme/            # Light/dark tokens, Inter typography, ThemeProvider
│   │   └── utils/            # Formatting, deviceLocation, filters, error & share helpers
│   └── assets/               # App icons, splash screen, SVG brand mark
└── docs/                     # Design specifications & implementation plans
```

---

## Getting Started

### Prerequisites
- **Node.js** `>= 22.12.0`
- **MongoDB** `>= 7.0` (running locally or via MongoDB Atlas)
- **Expo Go** (for testing on iOS/Android physical devices)

### 1. Start the Backend

```bash
cd backend
npm install
cp .env.example .env
# Update MONGODB_URI, JWT secrets, and PORT in .env as needed
npm run seed       # Seeds default categories and admin user
npm run dev        # Starts API & Socket.IO server (default port 5000, or configured PORT)
```

- **Health Check:** `GET http://localhost:<PORT>/api/v1/health`
- **Swagger Docs:** `http://localhost:<PORT>/api-docs`

### 2. Start the Frontend

```bash
cd frontend
npm install
cp .env.example .env
# Set EXPO_PUBLIC_API_URL=http://<YOUR_LAN_IP>:<BACKEND_PORT>/api/v1 for Expo Go
npx expo start -c
```

Platform shortcuts:
- `npm run android` — Open on Android emulator / Expo Go
- `npm run ios` — Open on iOS simulator / Expo Go
- `npm run web` — Start Expo web preview

---

## Verification & Scripts

### Backend (`backend/`)
```bash
npm run typecheck      # tsc --noEmit
npm test               # Vitest integration suite
npm run build          # Compile to dist/
npm run cleanup:demo   # Dry-run demo data cleanup (pass --apply to delete)
```

### Frontend (`frontend/`)
```bash
npm run typecheck      # tsc --noEmit
npm run lint           # expo lint (ESLint)
npm run test:ci        # jest --ci
npx expo export --platform web
```

---

## License

See [frontend/LICENSE](./frontend/LICENSE) for license details.
