# ReSell — Second-Hand Marketplace Frontend

ReSell is a mobile-first second-hand marketplace application built with **Expo SDK 58**, **React Native 0.88**, **Expo Router**, **TanStack Query v5**, and **Zustand v5**. It delivers the complete buying and selling experience—onboarding, authentication, discovery, filtering/sorting, product details, 5-step listing creation, favorites, chat with simulated replies, notifications, profile management, and light/dark theming—backed by a typed mock service layer with local persistence.

## Tech Stack

- **Framework:** Expo SDK 58, React Native 0.88.1, React 19.3, TypeScript 6
- **Navigation:** Expo Router 58 (file-based routes + `Stack.Protected` auth/onboarding guards)
- **State & Caching:** TanStack Query v5 + Zustand v5 (`AsyncStorage` persistence + `expo-secure-store` / `localStorage` session token)
- **Forms & Validation:** React Hook Form v7 + Zod v4 (`@hookform/resolvers`)
- **UI & Media:** Custom semantic theme (`light` / `dark` / `system`), `@expo-google-fonts/inter`, `lucide-react-native`, `expo-image`, `expo-image-picker`, `react-native-reanimated` v4
- **Testing:** Jest 30 + `jest-expo`

## Getting Started

```bash
cd frontend
npm install
npx expo start
```

Platform shortcuts:
- `npm run web` — start Expo web preview
- `npm run android` — open on Android emulator / Expo Go
- `npm run ios` — open on iOS simulator / Expo Go

## Demo Credentials

- **Email:** `demo@resell.app`
- **Password:** `demo1234`
- **OTP Verification Code (Sign Up):** `123456`
- Or tap **Continue as demo user** on the Login screen to sign in immediately.

## Scripts

```bash
npm run typecheck    # npx tsc --noEmit
npm run lint         # npx expo lint
npm test -- --ci     # jest --ci (core logic & store tests)
npx expo export --platform web
```

## Architecture

```
frontend/
  src/
    app/            # Thin Expo Router screens & Stack.Protected guards
    features/       # Feature screens (auth, onboarding, home, products, listings, chat, notifications, profile, settings)
    components/     # Reusable UI primitives, product cards, sheets, chat bubbles, navigation
    services/       # Async mock API boundary (products, auth, listings, chat, profile)
    hooks/          # TanStack Query hooks & mutations + queryKeys
    store/          # Persisted Zustand stores (auth, favorites, listings, chat, notifications, preferences)
    data/seed/      # Curated catalog (25 products + 5 own listings), sellers, conversations, notifications
    theme/          # Light/dark tokens, Inter typography, ThemeProvider
    types/          # Shared TypeScript domain interfaces
    utils/          # INR & time formatting, filtering/sorting, theme resolution, share helpers
    __tests__/      # Core unit tests (filters, formatting, schemas, stores, theme)
```

### Mock Data & Local Persistence

- All user actions (creating/editing/deleting listings, toggling favorites, sending chat messages, marking notifications read, editing profile, switching theme/preferences) persist locally via Zustand + `AsyncStorage` (and session tokens via `expo-secure-store` on native / `localStorage` on web).
- Use **Profile → Settings → Reset demo data** to restore the seeded catalog, chats, notifications, and favorites while staying signed in.

## Future Backend Integration

1. Replace implementations inside `src/services/*` with `fetch` / API client calls while keeping the exported function signatures and return types.
2. Inject the token stored via `src/store/tokenStorage.ts` into API request headers.
3. Connect Socket.IO or WebSockets to `useChatStore` / TanStack Query invalidation for live seller messaging and typing events.
4. Upload picked images from `expo-image-picker` to object storage before calling listing/profile mutations.

## Expo Go Smoke Test Checklist

- [ ] Splash overlay fades smoothly into Onboarding → Login
- [ ] Demo login signs into Home with Mumbai selected and 25+ seeded items
- [ ] Search, category chips, Filter sheet, and Sort sheet update results
- [ ] Product Details carousel, Favorite toggle, Share sheet, and Chat button work
- [ ] Center Sell (`+`) launches 5-step Create Listing flow and publishes to Home & My Listings
- [ ] Chats list and Conversation thread send messages, attach photos, and show simulated seller replies
- [ ] Profile → Settings switches System / Light / Dark themes cleanly

## Known Limitations (Frontend-Only Build)

- Product imagery uses remote Unsplash URLs (requires internet access to load photos).
- Authentication, OTP verification, and seller chat replies are simulated locally.
- Picked listing/chat/avatar images on web use local browser blob URLs and are best-effort across page reloads.
