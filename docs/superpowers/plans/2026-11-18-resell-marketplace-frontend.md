# ReSell Marketplace Frontend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the complete ReSell second-hand marketplace frontend in Expo SDK 58 with polished light/dark UI, functional mock flows, persisted local state, and a backend-ready service layer.

**Architecture:** Expo Router routes stay thin and compose feature screens. All async reads go through TanStack Query hooks backed by typed mock services; durable client state lives in Zustand stores with AsyncStorage persistence. A shared theme + component library enforces visual consistency. Mock services act as the only boundary to seed data, so replacing them with Express calls later requires no screen changes.

**Tech Stack:** Expo SDK 58, React Native 0.88.1, React 19.3, TypeScript 6, Expo Router 58, TanStack Query v5, Zustand v5, React Hook Form v7, Zod v4, Lucide React Native, Expo Image Picker, Expo SecureStore, AsyncStorage, Jest 30 + jest-expo.

**Spec:** `docs/superpowers/specs/2026-11-18-resell-marketplace-frontend-design.md`

## Global Constraints

- Work only inside `frontend/`; the app root is `/home/pritesh/Diwali-Assignment/ReactNative/ReShell/frontend`.
- Expo SDK 58 is authoritative. Use `npx expo install` for every Expo/native package; never hand-pin SDK versions.
- Package manager: npm (existing `package-lock.json`). Do not introduce bun/yarn.
- No backend, Socket.IO, real OAuth, real OTP, payments, push notifications, or server uploads.
- No `any` in application code. Use exported interfaces and Zod inference.
- All colors, spacing, radii, and typography come from `src/theme`; no raw hex/px values in screens except image aspect ratios and one-off layout math.
- Support light, dark, and system themes on every screen.
- Every button, toggle, row, and icon control must do something real. No dead UI.
- Remote product imagery only (Unsplash URLs). No bundled product photos.
- Use `expo-image` for remote images with explicit dimensions, `contentFit="cover"`, `transition={180}`, and `recyclingKey` inside lists.
- Use `react-native-safe-area-context`; never import `SafeAreaView` from `react-native`.
- Do not create `ios/` or `android/` directories; Expo Continuous Native Generation handles native code.
- No Babel config for Reanimated; `babel-preset-expo` handles worklets. Do not add the legacy plugin.
- `npx tsc --noEmit` and `npx expo lint` must pass at the end of every task that changes TypeScript.
- Tests are core logic only. UI verification is via typecheck/lint plus a Chromium web walkthrough.
- User has **not** requested git commits. Do not run `git commit`, `git add`, or `git push`; commit steps are intentionally omitted.

---

## File Map

```
frontend/
  app.json                               ReSell config, splash, plugins
  package.json                           deps, scripts, Jest config
  tsconfig.json                          strict TS + jest types
  eslint.config.js                       Expo flat config
  assets/images/                         Generated ReSell app/splash icons
  src/
    app/
      _layout.tsx                        Providers, fonts, splash, guards
      (onboarding)/welcome.tsx
      (auth)/login.tsx
      (auth)/register.tsx
      (auth)/forgot-password.tsx
      (auth)/verify-otp.tsx
      (tabs)/_layout.tsx                 Tabs + custom tab bar
      (tabs)/index.tsx                   Home
      (tabs)/favorites.tsx
      (tabs)/sell.tsx                    Redirect to /listing/new
      (tabs)/chats.tsx
      (tabs)/profile.tsx
      product/[id].tsx
      listing/index.tsx                  Browse
      listing/new.tsx                    Create/edit flow
      chat/[id].tsx
      profile/edit.tsx
      profile/listings.tsx
      profile/notifications.tsx
      profile/settings.tsx
      profile/help.tsx
      profile/terms.tsx
      profile/about.tsx
    components/
      common/                            Screen, AppHeader, AppLogo, buttons,
                                         CustomInput, Avatar, SectionHeader,
                                         EmptyState, LoadingSkeleton, ToastHost,
                                         Divider, ListRow, SegmentedControl,
                                         FilterChip, IconButton
      product/                           ConditionBadge, PriceText, ProductCard,
                                         ProductGrid, FeaturedProductCard,
                                         CategoryCard, SellerCard, ImageCarousel
      navigation/                        BottomTabBar
      sheets/                            BottomSheet, FilterBottomSheet,
                                         SortSheet, LocationSheet, SellerSheet
      chat/                              ChatBubble, TypingIndicator, ChatInput
      notifications/                     NotificationItem
    features/
      onboarding/OnboardingScreen.tsx
      auth/                              LoginScreen, RegisterScreen,
                                         ForgotPasswordScreen, OtpScreen, schemas
      splash/SplashOverlay.tsx
      home/HomeScreen.tsx
      products/                          BrowseScreen, ProductDetailsScreen
      favorites/FavoritesScreen.tsx
      listings/                          CreateListingScreen, steps, schemas,
                                         MyListingsScreen
      chat/                              ChatListScreen, ConversationScreen
      notifications/NotificationsScreen.tsx
      profile/                           ProfileScreen, EditProfileScreen
      settings/                          SettingsScreen, HelpScreen, TermsScreen,
                                         AboutScreen
    services/                            delay, products, sellers, auth, chat,
                                         notifications
    hooks/
      queries/                           Product, seller, chat, notification hooks
      mutations/                         Listing, chat, notification mutations
    store/                               app, favorites, catalog, chat,
                                         notifications, profile, preferences,
                                         toast, storage, sessionStorage
    mocks/                               products, sellers, chats, notifications,
                                         demoUser
    constants/                           categories, locations, config
    theme/                               tokens, ThemeProvider, fonts, index
    types/                               product, seller, chat, notification,
                                         user, listing, index
    utils/                               format, products (filter/sort), id
  __tests__/                             format, filters, schemas, stores
```

---

## Phase 1 — Foundation

### Task 1: Dependencies, app config, and brand assets

**Files:**
- Modify: `frontend/package.json`
- Modify: `frontend/app.json`
- Modify: `frontend/tsconfig.json`
- Create: `frontend/eslint.config.js`
- Create: `frontend/assets/brand/resell-mark.svg`
- Replace: `frontend/assets/images/icon.png`, `adaptive-icon` assets, `splash-icon.png`, `favicon.png`
- Delete: template screens/components/hooks/constants/assets that are replaced in this plan

**Interfaces:**
- Produces: installed packages required by every later task; `app.json` identity `ReSell`; scripts `test`, `typecheck`, `lint`.
- Produces: `@/` path alias already exists (`./src/*`) and remains.

- [ ] **Step 1: Install Expo-managed packages**

```bash
cd frontend
npx expo install expo-image-picker expo-secure-store expo-font @expo-google-fonts/inter react-native-svg @react-native-async-storage/async-storage
npx expo install jest-expo jest @types/jest --dev
npm install zustand @tanstack/react-query react-hook-form @hookform/resolvers zod lucide-react-native
```

Expected: `package.json` updates; `expo install` picks SDK 58-compatible versions. Run `npx expo install --check` and confirm no version mismatches.

- [ ] **Step 2: Add scripts and Jest config**

`package.json` scripts:

```json
{
  "scripts": {
    "start": "expo start",
    "android": "expo start --android",
    "ios": "expo start --ios",
    "web": "expo start --web",
    "lint": "expo lint",
    "typecheck": "tsc --noEmit",
    "test": "jest",
    "test:ci": "jest --ci"
  },
  "jest": {
    "preset": "jest-expo",
    "transformIgnorePatterns": [
      "node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|react-native-svg)"
    ]
  }
}
```

Add `"types": ["jest"]` to `tsconfig.json` compilerOptions while preserving strict and paths.

- [ ] **Step 3: Configure `app.json`**

Set name `ReSell`, slug `resell`, scheme `resell`, `userInterfaceStyle: "automatic"`, portrait, `web.output: "single"`, typed routes. Plugins:

```json
[
  "expo-router",
  ["expo-secure-store", { "configureAndroidBackup": true }],
  ["expo-image-picker", {
    "photosPermission": "Allow ReSell to access your photos to create listings.",
    "cameraPermission": "Allow ReSell to use the camera for listing photos.",
    "microphonePermission": false
  }],
  ["expo-splash-screen", {
    "backgroundColor": "#FFFFFF",
    "image": "./assets/images/splash-icon.png",
    "imageWidth": 160,
    "resizeMode": "contain",
    "dark": { "backgroundColor": "#0B1120", "image": "./assets/images/splash-icon.png" }
  }]
]
```

Add `ios.config.usesNonExemptEncryption: false`. Keep `experiments.typedRoutes: true`; keep `reactCompiler: true` initially.

- [ ] **Step 4: Generate brand assets**

Create a simple SVG mark: rounded 96px blue square (`#2563EB`), white “R” lettermark, small circular “reuse” arc. Render to PNG sizes with available tools:

```bash
rsvg-convert -w 1024 -h 1024 assets/brand/resell-mark.svg -o assets/images/icon.png
rsvg-convert -w 512 -h 512 assets/brand/resell-mark.svg -o assets/images/splash-icon.png
rsvg-convert -w 196 -h 196 assets/brand/resell-mark.svg -o assets/images/adaptive-icon-foreground.png
rsvg-convert -w 48 -h 48 assets/brand/resell-mark.svg -o assets/images/favicon.png
```

Update `app.json` android adaptive icon to use the generated foreground and `#EFF6FF` background; remove the template `backgroundImage`/`monochromeImage` paths unless matching generated assets are produced. Remove the iOS `assets/expo.icon` override so `icon.png` is used. Use a white/transparent splash icon; verify it renders on white and `#0B1120`.

- [ ] **Step 5: Remove template code**

Delete `src/app/index.tsx`, `src/app/explore.tsx`, `src/components/*` from the starter, `src/constants/theme.ts`, `src/hooks/use-color-scheme*.ts`, `src/hooks/use-theme.ts`, starter assets under `assets/images` that are no longer referenced. Do not delete `src/app/_layout.tsx` until Task 6 replaces it.

- [ ] **Step 6: Verify configuration**

```bash
npx expo config --type public
npx expo install --check
```

Expected: config resolves, no dependency mismatch. `tsc` may fail until Task 6 because the starter layout is being replaced; note it and continue.

---

### Task 2: Theme system, fonts, preferences store, and core primitives

**Files:**
- Create: `src/theme/tokens.ts`, `src/theme/ThemeProvider.tsx`, `src/theme/fonts.ts`, `src/theme/index.ts`
- Create: `src/store/storage.ts`, `src/store/preferencesStore.ts`, `src/store/toastStore.ts`
- Create: `src/components/common/Screen.tsx`, `AppHeader.tsx`, `AppLogo.tsx`, `PrimaryButton.tsx`, `SecondaryButton.tsx`, `IconButton.tsx`, `CustomInput.tsx`, `FormField.tsx`, `ConfirmDialog.tsx`, `Avatar.tsx`, `Divider.tsx`, `SectionHeader.tsx`, `EmptyState.tsx`, `LoadingSkeleton.tsx`, `SegmentedControl.tsx`, `FilterChip.tsx`, `ListRow.tsx`, `ToastHost.tsx`
- Modify: `src/app/_layout.tsx` (minimal provider shell for typechecking; completed in Task 6)

**Interfaces:**
- Produces: `useTheme(): { colors: ThemeColors; spacing: typeof spacing; radii: typeof radii; typography: typeof typography; isDark: boolean; theme: 'light' | 'dark' }`
- Produces: `ThemeProvider({ children })`
- Produces: `Screen({ children, scroll?, padded?, edges?, footer?, contentContainerStyle? })`
- Produces: `AppHeader` with `{ title?, subtitle?, variant?, onBack?, right?, transparent? }`
- Produces: `PrimaryButton`, `SecondaryButton` with `{ label, onPress, loading?, disabled?, icon?, fullWidth? }`
- Produces: `CustomInput` and `FormField` for RHF `Controller` usage.
- Produces: cross-platform `ConfirmDialog` with `{ visible, title, message, confirmLabel?, destructive?, onConfirm, onClose }`.
- Produces: `usePreferencesStore` with `{ theme, city, notifications, privacy, hasHydrated, setTheme, setCity, setNotificationPref, setPrivacyPref, resetPreferences }`.
- Produces: `ToastHost` and `useToastStore().show({ message, actionLabel?, onAction? })`.

- [ ] **Step 1: Implement tokens**

Use the exact light/dark tables from the spec. Export:

```ts
export const palette = {
  light: { background: '#FFFFFF', backgroundMuted: '#F8FAFC', surface: '#FFFFFF',
    surfaceElevated: '#FFFFFF', surfaceMuted: '#F1F5F9', border: '#E5E7EB',
    borderStrong: '#CBD5E1', textPrimary: '#111827', textSecondary: '#64748B',
    textMuted: '#94A3B8', primary: '#2563EB', primaryPressed: '#1D4ED8',
    primarySoft: '#EFF6FF', onPrimary: '#FFFFFF', success: '#16A34A',
    successSoft: '#F0FDF4', danger: '#EF4444', dangerSoft: '#FEF2F2',
    warning: '#D97706', overlay: 'rgba(15,23,42,0.45)', skeleton: '#E2E8F0' },
  dark: { background: '#0B1120', backgroundMuted: '#111827', surface: '#0F172A',
    surfaceElevated: '#1E293B', surfaceMuted: '#1E293B', border: '#334155',
    borderStrong: '#475569', textPrimary: '#F8FAFC', textSecondary: '#94A3B8',
    textMuted: '#64748B', primary: '#60A5FA', primaryPressed: '#93C5FD',
    primarySoft: '#172554', onPrimary: '#0B1120', success: '#4ADE80',
    successSoft: '#052E16', danger: '#F87171', dangerSoft: '#450A0A',
    warning: '#FBBF24', overlay: 'rgba(0,0,0,0.6)', skeleton: '#1E293B' },
} as const;
export type ThemeColors = (typeof palette)['light'];
```

Spacing as spec; radii `{ sm: 8, input: 12, card: 16, hero: 18, sheet: 24, full: 9999 }`; typography rows exactly as spec. Include `shadow` styles limited to floating surfaces.

- [ ] **Step 2: Implement preferences + storage, ThemeProvider, and fonts**

Create `storage.ts` first (`createJSONStorage(() => AsyncStorage)`), then `preferencesStore` with persisted theme/city/toggles/privacy and `hasHydrated`. `ThemeProvider` reads `usePreferencesStore`, resolves `system` with `useColorScheme()`, and exposes `useTheme`. `fonts.ts` exports `useAppFonts()` calling `useFonts` with per-weight subpath imports (`Inter_400Regular`, `Inter_500Medium`, `Inter_600SemiBold`, `Inter_700Bold`) and returns `[loaded, error]`.

- [ ] **Step 3: Implement primitives**

All primitives use `useTheme`, `Pressable`, and accessibility props. `Screen` wraps `SafeAreaView` (from safe-area-context) or a plain View with a ScrollView variant; content max width 560 centered on web/tablet. `AppHeader` supports root/back/title/transparent variants and uses `useSafeAreaInsets`. `CustomInput` accepts ref, error, secure-toggle slot, multiline, keyboard type, and return/submit handlers so RHF `Controller` needs no duplication. `ConfirmDialog` uses `Modal` on all platforms (never `Alert.alert`, which is unreliable on web). `LoadingSkeleton` animates opacity with Reanimated unless `useReducedMotion()` is true. `ToastHost` absolutely positions above the tab bar using safe-area insets; auto-dismiss after 3s; optional action.

- [ ] **Step 4: Verify**

```bash
npx tsc --noEmit
```

Expected: only errors from the still-starter `src/app/_layout.tsx` imports; all new files typecheck. If the starter layout blocks the check, replace it now with a minimal `<ThemeProvider><Slot /></ThemeProvider>` shell.

---

### Task 3: Domain types, constants, formatting, filters, and tests

**Files:**
- Create: `src/types/*.ts` (`product`, `seller`, `chat`, `notification`, `user`, `listing`, `index`)
- Create: `src/constants/categories.ts`, `locations.ts`, `config.ts`
- Create: `src/utils/format.ts`, `src/utils/products.ts`, `src/utils/id.ts`
- Create: `__tests__/format.test.ts`, `__tests__/filters.test.ts`
- Create: `frontend/eslint.config.js`

**Interfaces:**
- Produces: all domain types exactly as spec §6.1.
- Produces: `formatINR(amount): string`, `discountPercent(price, original?): number | null`, `timeAgo(iso, now?)`, `formatChatTime(iso)`, `formatMemberSince(iso)`.
- Produces: `filterProducts(products, filters): Product[]`, `sortProducts(products, sort): Product[]`.
- Produces: `CATEGORIES: Category[]`, `LOCATIONS: { city, state }[]`, `DEMO_CREDENTIALS`, `OTP_CODE`, `MAX_LISTING_IMAGES`.

- [ ] **Step 1: Write failing format tests**

```ts
import { formatINR, discountPercent, timeAgo } from '@/utils/format';

test('formats INR with no decimals', () => {
  expect(formatINR(28000)).toBe('₹28,000');
});
test('computes discount percentage', () => {
  expect(discountPercent(42000, 52000)).toBe(19);
  expect(discountPercent(42000)).toBeNull();
});
test('formats relative time with a fixed now', () => {
  const now = new Date('2026-11-18T12:00:00Z');
  expect(timeAgo('2026-11-18T10:00:00Z', now)).toBe('2h ago');
  expect(timeAgo('2026-11-16T12:00:00Z', now)).toBe('2d ago');
});
```

- [ ] **Step 2: Run and verify failure**

Run: `npm test -- --runTestsByPath __tests__/format.test.ts`
Expected: module not found / functions undefined.

- [ ] **Step 3: Implement format utilities**

Use `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })`. Guard invalid dates. Handle `just now`, minutes, hours, days, then `MMM d`.

- [ ] **Step 4: Write failing filter/sort tests**

```ts
import { filterProducts, sortProducts } from '@/utils/products';
import type { Product } from '@/types';

const base = { description: '', images: [], location: { city: 'Mumbai', state: 'MH' },
  postedAt: '2026-11-18T00:00:00Z', sellerId: 's1', status: 'active',
  isFeatured: false, specs: [] } as const;
const products: Product[] = [
  { ...base, id: '1', title: 'iPhone 13', price: 28000, category: 'mobiles', brand: 'Apple', condition: 'Excellent', views: 120 },
  { ...base, id: '2', title: 'MacBook Air M1', price: 42000, category: 'electronics', brand: 'Apple', condition: 'Like New', views: 300 },
  { ...base, id: '3', title: 'Study Table', price: 2000, category: 'furniture', brand: 'Local', condition: 'Good', views: 40 },
];

test('filters by text, category, price, condition, city', () => {
  expect(filterProducts(products, { query: 'macbook', conditions: [] }).map(p => p.id)).toEqual(['2']);
  expect(filterProducts(products, { query: '', category: 'furniture', conditions: [] }).map(p => p.id)).toEqual(['3']);
  expect(filterProducts(products, { query: '', minPrice: 5000, maxPrice: 30000, conditions: [] }).map(p => p.id)).toEqual(['1']);
  expect(filterProducts(products, { query: '', conditions: ['Good'] }).map(p => p.id)).toEqual(['3']);
  expect(filterProducts(products, { query: '', conditions: [], city: 'Mumbai' })).toHaveLength(3);
});
test('sorts recent, price asc/desc, popular', () => {
  expect(sortProducts(products, 'price-asc').map(p => p.id)).toEqual(['3', '1', '2']);
  expect(sortProducts(products, 'price-desc').map(p => p.id)).toEqual(['2', '1', '3']);
  expect(sortProducts(products, 'popular').map(p => p.id)).toEqual(['2', '1', '3']);
});
```

- [ ] **Step 5: Implement filters/sort, types, constants, then run tests**

`filterProducts` matches query across title + brand case-insensitively, honors optional category/min/max/conditions/city, and excludes non-active products only when `status` is not active. `sortProducts` copies before sorting; `recent` compares `postedAt` descending; `popular` compares views descending.

Run: `npm test -- --runTestsByPath __tests__/format.test.ts __tests__/filters.test.ts`
Expected: PASS.

- [ ] **Step 6: Add lint config**

Create `eslint.config.js` using the current Expo flat config:

```js
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
module.exports = defineConfig([expoConfig, { ignores: ['dist/*', 'node_modules/*'] }]);
```

If `eslint-config-expo` is missing, run `npx expo install eslint eslint-config-expo --dev`. Then `npx expo lint` should pass on new files.

---

### Task 4: Seed data, persisted stores, and mock database

**Files:**
- Create: `src/mocks/demoUser.ts`, `sellers.ts`, `products.ts`, `chats.ts`, `notifications.ts`
- Create: `src/store/sessionStorage.ts`, `appStore.ts`, `favoritesStore.ts`, `catalogStore.ts`, `chatStore.ts`, `notificationStore.ts`, `profileStore.ts`
- Create: `__tests__/stores.test.ts`

**Interfaces:**
- Produces: `useAppStore` with `{ onboardingCompleted, user, isAuthenticated, pendingRegistration, registeredAccount, hasHydrated, completeOnboarding(), startRegistration(input), verifyOtp(code), signInDemo(), signIn(email, password), signOut(), resetAppState() }`.
- Produces: `useFavoritesStore` with `{ ids, toggle(id), add(id), remove(id), clear() }`.
- Produces: `useCatalogStore` with `{ products, addProduct(input), updateProduct(id, input), deleteProduct(id), incrementViews(id), resetCatalog() }`.
- Produces: `useChatStore` with `{ conversations, messagesByConversation, typingByConversation, appendMessage, markConversationRead, clearConversation, createConversation, setTyping, resetChats }`.
- Produces: `useNotificationStore` with `{ notifications, markRead(id), markAllRead(), resetNotifications() }`.
- Produces: `useProfileStore` with `{ profile, updateProfile(patch), resetProfile() }`.
- Consumes: `usePreferencesStore` and `storage` from Task 2.
- Produces: `sessionStorage` adapter for SecureStore/localStorage.

- [ ] **Step 1: Create seed data**

25 catalog products + 5 own listings exactly as spec §6.2–6.3. Each product needs 3 image URLs. Use curated Unsplash photo URLs with `?auto=format&fit=crop&w=800&q=80`; map 2–3 photo IDs per category. Each product gets 4–6 spec rows, a posted date in the last 10 days, views, and a seller ID. Eight sellers with portrait URLs, ratings, review counts, verified, response times. Five conversations with 4–8 messages and two unread. Eight notifications, three unread.

- [ ] **Step 2: Implement session persistence adapter**

`sessionStorage.ts`:

```ts
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
const KEY = 'resell.auth.token';
export async function setSessionToken(token: string) {
  if (Platform.OS === 'web') { localStorage.setItem(KEY, token); return; }
  await SecureStore.setItemAsync(KEY, token);
}
export async function clearSessionToken() {
  if (Platform.OS === 'web') { localStorage.removeItem(KEY); return; }
  await SecureStore.deleteItemAsync(KEY);
}
```

Guard `typeof window` for web SSR safety even though output is SPA.

- [ ] **Step 3: Implement stores with persistence**

Each store uses `create<State>()(persist(...))` with `version: 1`, `partialize` of durable fields only, and `onRehydrateStorage` setting `hasHydrated` where routing depends on it. Use the `storage` adapter from Task 2. `appStore` initial `onboardingCompleted: false`, `user: null`, `isAuthenticated: false`. `catalogStore` initial products = `seedProducts`; reset restores seeds. `favoritesStore` initial `[]`. Do not persist pending registration or transient typing. `resetAppState` keeps `onboardingCompleted` true when used from Settings logout/reset flows.

Mock auth rules:
- Demo login: `demo@resell.app` / `demo1234` → Riya Kapoor.
- Registration stores a pending input, accepts OTP `123456`, then creates a registered account with a generated user profile and signs in.
- A registered account can log in again after logout by matching email/password; store this mock credential record in `appStore` (mock only).
- All failures return user-safe error strings via thrown `Error`.

- [ ] **Step 4: Write failing store tests**

```ts
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'));

import { useFavoritesStore } from '@/store/favoritesStore';
import { useCatalogStore } from '@/store/catalogStore';

beforeEach(() => {
  useFavoritesStore.setState({ ids: [] });
  useCatalogStore.getState().resetCatalog();
});

test('favorites toggle add/remove', () => {
  useFavoritesStore.getState().toggle('p1');
  expect(useFavoritesStore.getState().ids).toEqual(['p1']);
  useFavoritesStore.getState().toggle('p1');
  expect(useFavoritesStore.getState().ids).toEqual([]);
});

test('catalog creates, updates and deletes a listing', () => {
  const created = useCatalogStore.getState().addProduct({
    title: 'Test Lamp', description: 'A warm desk lamp for study sessions.',
    price: 1200, category: 'more', brand: 'Local', condition: 'Good',
    images: ['https://example.com/lamp.jpg'], location: { city: 'Pune', state: 'MH' },
    specs: [{ label: 'Material', value: 'Metal' }],
  });
  expect(useCatalogStore.getState().products.some(p => p.id === created.id)).toBe(true);
  useCatalogStore.getState().updateProduct(created.id, { price: 1000 });
  expect(useCatalogStore.getState().products.find(p => p.id === created.id)?.price).toBe(1000);
  useCatalogStore.getState().deleteProduct(created.id);
  expect(useCatalogStore.getState().products.some(p => p.id === created.id)).toBe(false);
});
```

- [ ] **Step 5: Run tests**

Run: `npm test -- --runTestsByPath __tests__/stores.test.ts`
Expected: PASS after stores are implemented. Reset function must restore exactly the seed product count.

---

### Task 5: Mock services, TanStack Query hooks, and app providers

**Files:**
- Create: `src/services/delay.ts`, `productsService.ts`, `sellersService.ts`, `authService.ts`, `chatService.ts`, `notificationsService.ts`
- Create: `src/hooks/queryKeys.ts`
- Create: `src/hooks/queries/useProducts.ts`, `useProduct.ts`, `useSeller.ts`, `useChats.ts`, `useNotifications.ts`
- Create: `src/hooks/mutations/useListingMutations.ts`, `useChatMutations.ts`, `useNotificationMutations.ts`
- Create: `src/hooks/useDebouncedValue.ts`
- Create: `src/lib/queryClient.ts` (or `src/services/queryClient.ts`)

**Interfaces:**
- Produces: `productsService.list(filters, sort): Promise<Product[]>`, `getById(id)`, `featured()`, `recommended(favoriteCategoryIds)`, `similar(id)`, `create(input)`, `update(id, input)`, `remove(id)`, `incrementViews(id)`.
- Produces: `useProducts(filters, sort)`, `useProduct(id)`, `useFeaturedProducts()`, `useRecommendedProducts(categories)`, `useSimilarProducts(id)`, `useSeller(id)`.
- Produces: `useConversations()`, `useConversation(id)`, `useMessages(id)`, `useNotifications()`.
- Produces mutations: `useCreateListing`, `useUpdateListing`, `useDeleteListing`, `useIncrementViews`, `useSendMessage`, `useMarkConversationRead`, `useClearConversation`, `useCreateConversation`, `useMarkNotificationRead`, `useMarkAllNotificationsRead`.
- Produces: `queryClient` configured with `staleTime: 60_000`, `gcTime: 10 * 60_000`, `retry: 1`.

- [ ] **Step 1: Implement delay + services**

`delay(min = 250, max = 600)` resolves after a random duration. Each service awaits delay, reads store state via `getState()`, filters/sorts, and returns copies. `authService` wraps app-store auth actions and token writes. `productsService.create/update/remove` call catalog actions and return the updated product. `chatService` wraps chat-store actions and notification previews. Errors throw `new Error('...')` for invalid input/missing records.

- [ ] **Step 2: Implement query keys and hooks**

Use object syntax only. Query keys exactly as spec §5.5. `useProducts` uses `placeholderData: keepPreviousData`; `useProduct` uses `enabled: Boolean(id)`; `useIncrementViews` calls the service once from a screen `useEffect` (the hook exposes `mutate`).

- [ ] **Step 3: Configure QueryClient**

Create once outside React. Wire AppState in root layout later (Task 6) with `focusManager.setFocused(status === 'active')` on native.

- [ ] **Step 4: Verify**

```bash
npx tsc --noEmit
```

Expected: PASS for all new modules (starter layout may still need Task 6).

---

### Task 6: Root navigation, splash overlay, tab bar, and route shells

**Files:**
- Replace: `src/app/_layout.tsx`
- Create: `src/app/(tabs)/_layout.tsx`, `src/app/(onboarding)/_layout.tsx`, `src/app/(auth)/_layout.tsx`, and all tab/auth/onboarding route files
- Create: all non-tab route files as thin wrappers around feature screens
- Create: `src/components/navigation/BottomTabBar.tsx`
- Create: `src/features/splash/SplashOverlay.tsx`
- Create: minimal feature screens for not-yet-implemented routes (replaced in later tasks)

**Interfaces:**
- Consumes: stores, query client, theme, splash overlay.
- Produces: route protection: `!onboardingCompleted` → `/welcome`; `onboardingCompleted && !isAuthenticated` → `/login`; otherwise tabs.
- Produces: custom centered Sell action that calls `router.push('/listing/new')`.

- [ ] **Step 1: Root layout**

At module scope: `SplashScreen.preventAutoHideAsync()`. In the component: load fonts, read `hasHydrated` from the app/preferences stores, hide native splash when ready. Providers order: `QueryClientProvider` → `ThemeProvider` → `ToastHost` → `Stack`. Inside `ThemeProvider`, also wrap navigation with the matching React Navigation light/dark theme so screen backgrounds and transitions match. `StatusBar` style from theme. Add `AppState` focus wiring. Use `Stack.Protected`:

```tsx
<Stack screenOptions={{ headerShown: false }}>
  <Stack.Protected guard={!onboardingCompleted} redirectTo="/welcome">
    <Stack.Screen name="(onboarding)" />
  </Stack.Protected>
  <Stack.Protected guard={onboardingCompleted && !isAuthenticated} redirectTo="/login">
    <Stack.Screen name="(auth)" />
  </Stack.Protected>
  <Stack.Protected guard={onboardingCompleted && isAuthenticated}>
    <Stack.Screen name="(tabs)" />
    <Stack.Screen name="product/[id]" />
    <Stack.Screen name="listing/index" />
    <Stack.Screen name="listing/new" options={{ presentation: 'modal' }} />
    <Stack.Screen name="chat/[id]" />
    <Stack.Screen name="profile/edit" />
    <Stack.Screen name="profile/listings" />
    <Stack.Screen name="profile/notifications" />
    <Stack.Screen name="profile/settings" />
    <Stack.Screen name="profile/help" />
    <Stack.Screen name="profile/terms" />
    <Stack.Screen name="profile/about" />
  </Stack.Protected>
</Stack>
```

Do not create `src/app/index.tsx`; `/` is the tabs home. Use `unstable_settings = { anchor: '(tabs)' }` only if required after testing.

- [ ] **Step 2: Splash overlay**

Render an absolute full-screen overlay with `AppLogo`, wordmark, and tagline; animate opacity/scale in, hold minimum 600ms after app is ready, then fade out. It must not block once faded (`pointerEvents="none"`). On web it is the only splash.

- [ ] **Step 3: Custom tab bar**

Use Expo Router `Tabs` with `tabBar={(props) => <BottomTabBar {...props} />}`. Five screens: `index`, `favorites`, `sell`, `chats`, `profile`. Four standard items render icon+label; the center Sell renders a 56px primary circle with `Plus`/`Tag` icon, 44+ hit area, and pushes `/listing/new`. Hide the actual sell route with `href: null` if the tab bar would otherwise duplicate it; ensure direct `/sell` redirects to `/listing/new` via `Redirect`.

- [ ] **Step 4: Minimal route screens**

Create thin screens for all routes that import feature screens. For features not built yet, return a `Screen` with `AppHeader` and a short “Coming in Phase X” message; replace each in later tasks. This enables route verification without dead links.

- [ ] **Step 5: Verify on web**

```bash
npx tsc --noEmit
npx expo lint
npx expo start --web --port 8081
```

Expected: app loads, splash shows, onboarding guard redirects to `/welcome`, tab routes resolve, Sell opens `/listing/new`. Stop the server after checking.

---

## Phase 2 — Entry

### Task 7: Onboarding and mock authentication

**Files:**
- Create: `src/features/onboarding/OnboardingScreen.tsx`
- Create: `src/features/auth/schemas.ts`, `LoginScreen.tsx`, `RegisterScreen.tsx`, `ForgotPasswordScreen.tsx`, `OtpScreen.tsx`
- Create: `__tests__/authSchemas.test.ts`
- Implement route wrappers: `(onboarding)/welcome.tsx`, `(auth)/*.tsx`

**Interfaces:**
- Consumes: `useAppStore`, `authService`, `PrimaryButton`, `SecondaryButton`, `CustomInput`, theme.
- Produces: onboarding completion; signed-in demo/registered sessions; OTP verification; form validation errors.

- [ ] **Step 1: Write failing schema tests**

```ts
import { loginSchema, registerSchema, otpSchema } from '@/features/auth/schemas';

test('login requires a valid email and 8+ char password', () => {
  expect(loginSchema.safeParse({ email: 'bad', password: 'short' }).success).toBe(false);
  expect(loginSchema.safeParse({ email: 'demo@resell.app', password: 'demo1234' }).success).toBe(true);
});
test('register requires matching passwords and terms', () => {
  const result = registerSchema.safeParse({
    name: 'Riya Kapoor', email: 'riya@example.com', phone: '9876543210',
    password: 'password1', confirmPassword: 'password1', acceptedTerms: true,
  });
  expect(result.success).toBe(true);
});
test('otp accepts exactly six digits', () => {
  expect(otpSchema.safeParse({ code: '123456' }).success).toBe(true);
  expect(otpSchema.safeParse({ code: '12345' }).success).toBe(false);
});
```

- [ ] **Step 2: Implement schemas**

Zod 4: use `z.email({ error: '...' })`, `.trim().min()`, `.regex(/^[6-9]\d{9}$/)` for Indian mobile, `.refine` for password match/terms. Export inferred types.

- [ ] **Step 3: Implement onboarding**

Horizontal `FlatList` with 3 slides, page dots, Skip, Next/Get Started; images from Unsplash; safe areas; `completeOnboarding()` then `router.replace('/login')`. If already completed, redirect to `/login`.

- [ ] **Step 4: Implement auth screens**

Login: RHF + `zodResolver`, email/password, visibility toggle, error messages, Sign In loading state, Google mock (shows brief loading then signs in demo), Continue as demo user, links. Register: 5 fields + terms, submit starts registration and routes to `/verify-otp?email=...`. Forgot: email, validates, shows sent state with back. OTP: six inputs with refs, auto-advance, paste, resend countdown, demo hint, verify → session; error on wrong code.

- [ ] **Step 5: Verify**

```bash
npm test -- --runTestsByPath __tests__/authSchemas.test.ts
npx tsc --noEmit
```

Web walkthrough: onboarding → login → demo → tabs; reload persists session; logout later. Test register → OTP `123456` → tabs.

---

## Phase 3 — Discovery

### Task 8: Product component system and Home screen

**Files:**
- Create: `src/components/product/ConditionBadge.tsx`, `PriceText.tsx`, `ProductCard.tsx`, `ProductGrid.tsx`, `FeaturedProductCard.tsx`, `CategoryCard.tsx`, `SellerCard.tsx`, `ImageCarousel.tsx`
- Create: `src/components/common/SearchBar.tsx`
- Create: `src/features/home/HomeScreen.tsx`
- Create: `src/components/sheets/LocationSheet.tsx`
- Implement: `(tabs)/index.tsx`

**Interfaces:**
- Consumes: `useProducts`/`useFeaturedProducts`/`useRecommendedProducts`, `useFavoritesStore`, `usePreferencesStore`, theme.
- Produces: reusable product cards/grid/carousel used by Home, Browse, Favorites, Details, My Listings, listing preview.

- [ ] **Step 1: Implement card primitives**

Cards use `expo-image` with `recyclingKey`, heart overlay (44pt), `ConditionBadge`, `PriceText`. ProductCard is memoized, 2-line title, city + time, border and 16 radius. ProductGrid is a FlatList with 2 columns, 12 gap, `ListHeaderComponent`, empty/loading/refresh support. Featured card 280×200 with title/price. CategoryCard icon tile + label with selected state.

- [ ] **Step 2: Implement Home**

FlatList of grid items with a header containing: AppLogo + city selector + notification bell with unread badge; SearchBar placeholder “What are you looking for?” that navigates to `/listing?focus=1`; horizontal categories; featured horizontal list; Recently Listed section; Recommended section. Memoize filter objects for query stability. Location selection persists and reorders recently listed (selected city first). Pull-to-refresh calls `refetch` on products. Section skeletons while pending; error state with Retry; empty state.

- [ ] **Step 3: Verify**

`npx tsc --noEmit`, then web: Home shows real data, favorites toggle, categories navigate (may show minimal Browse until Task 9), city sheet works, notification bell routes.

---

### Task 9: Browse, search, filters, and sort

**Files:**
- Create: `src/features/products/BrowseScreen.tsx`
- Create: `src/components/sheets/BottomSheet.tsx`, `FilterBottomSheet.tsx`, `SortSheet.tsx`
- Create: `src/components/common/FilterChip.tsx` if not already
- Implement: `listing/index.tsx`

**Interfaces:**
- Consumes: `useProducts(filters, sort)`, `useDebouncedValue`, favorites, preferences, route params.
- Produces: `ProductFilters` state, filter/sort sheets, active filter chips, result count.

- [ ] **Step 1: Implement bottom sheets**

Modal + backdrop + Reanimated slide-up; safe-area bottom; accessible close; no gesture dependency required. Filter sheet: category chips, min/max numeric inputs (validate min ≤ max), condition multi-select, city selector; Reset/Apply. Sort sheet: four radio rows.

- [ ] **Step 2: Implement Browse**

Read `query`, `category`, `focus` params once. Search input debounced 250ms; memoize the filters object so React Query keys stay stable; filter and sort buttons show active counts; result count; grid with skeletons, empty state + Clear Filters, error + Retry, pull-to-refresh. Remove-chip behavior. `useLocalSearchParams` typing.

- [ ] **Step 3: Verify**

Web: search “iphone”, category Mobiles, price 5k–20k, condition Excellent, city Mumbai, all sort options. Confirm counts and empty state. `npx tsc --noEmit`.

---

### Task 10: Product details, seller sheet, share, and chat entry

**Files:**
- Create: `src/features/products/ProductDetailsScreen.tsx`
- Create: `src/components/sheets/SellerSheet.tsx`
- Implement: `product/[id].tsx`

**Interfaces:**
- Consumes: `useProduct(id)`, `useSimilarProducts(id)`, `useSeller(id)`, favorites, `useIncrementViews`, `useCreateConversation`, `useChatStore`.
- Produces: full details UI; chat navigation; own-listing edit path.

- [ ] **Step 1: Implement details**

Transparent AppHeader over carousel; `ImageCarousel` with dots/counter; title, PriceText with original/discount, ConditionBadge, location/time; description; specs; SellerCard opening SellerSheet; similar products grid/horizontal. Sticky bottom bar with favorite + Chat with Seller; own listing shows Edit Listing. Share through a small helper: use `navigator.share` on web when available, `Share.share` on native, and copy-link + toast fallback (`navigator.clipboard` on web) otherwise.

- [ ] **Step 2: Wire chat + views**

Chat button creates/reuses a conversation for the product and navigates to `/chat/[id]`. Increment views once per mount via `useEffect`; guard against duplicate calls in Strict Mode with a ref.

- [ ] **Step 3: Verify**

Web: open several product links from Home/Browse; carousel works; share; favorite persists; chat navigates (conversation may be minimal until Task 15); own listing shows Edit.

---

### Task 11: Favorites screen

**Files:**
- Create: `src/features/favorites/FavoritesScreen.tsx`
- Implement: `(tabs)/favorites.tsx`

**Interfaces:**
- Consumes: `useFavoritesStore`, catalog products (via a query or store selector), ProductGrid, EmptyState.
- Produces: remove + Undo toast; availability labels.

- [ ] **Step 1: Implement favorites**

Resolve favorite IDs to products from cached/query data. Header with count. Grid with hearts; removal shows toast with Undo. Sold items show `Sold` label. Empty illustration + Browse CTA. When a product is deleted, filtered out gracefully.

- [ ] **Step 2: Verify**

Web: add favorites from Home/Browse, remove/undo, empty state, persistence after reload.

---

## Phase 4 — Commerce

### Task 12: Five-step create/edit listing flow

**Files:**
- Create: `src/features/listings/CreateListingScreen.tsx`
- Create: `src/features/listings/listingSchemas.ts`
- Create: `src/features/listings/steps/PhotosStep.tsx`, `InfoStep.tsx`, `PricingStep.tsx`, `LocationStep.tsx`, `PreviewStep.tsx`
- Create: `src/features/listings/ImagePickerGrid.tsx`, `StepProgress.tsx`, `CategorySelector.tsx`, `ConditionSelector.tsx`
- Implement: `listing/new.tsx`
- Create: `__tests__/listingSchemas.test.ts`

**Interfaces:**
- Consumes: `expo-image-picker`, RHF, Zod, `useCreateListing`/`useUpdateListing`, profile/preferences, categories/locations, ProductCard.
- Produces: a validated draft flow that creates or edits a catalog listing; success screen.

- [ ] **Step 1: Write failing schema tests**

```ts
import { listingInfoSchema, listingPricingSchema } from '@/features/listings/listingSchemas';
test('info requires title/description/category/brand/condition', () => {
  expect(listingInfoSchema.safeParse({ title: 'Ab', description: 'short', category: '', brand: '', condition: '' }).success).toBe(false);
});
test('pricing rejects original below selling price', () => {
  expect(listingPricingSchema.safeParse({ price: '5000', originalPrice: '4000' }).success).toBe(false);
  expect(listingPricingSchema.safeParse({ price: '5000', originalPrice: '' }).success).toBe(true);
});
```

Use string inputs with `.transform(Number)` and `z.input` for RHF types.

- [ ] **Step 2: Implement step components**

Photos: add via `launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 8, quality: 0.8 })`, previews, remove, Set as cover (move to index 0), cover badge, permission denial alert. Info: title/description counters, category chips, brand, condition segmented. Pricing: numeric inputs, discount preview. Location: city/state searchable sheet/list. Preview: real ProductCard + summary + Publish.

- [ ] **Step 3: Implement flow**

Step state, per-step validation, back/next, exit confirm if dirty, edit mode prefill from `editId`, publish via mutation, success screen with View Listing/Go Home. Persist no drafts across app restarts (in-memory only).

- [ ] **Step 4: Verify**

Web: pick images via file dialog, set cover, validate each step, publish appears on Home/Browse; edit from details updates; `npm test -- --runTestsByPath __tests__/listingSchemas.test.ts`; `npx tsc --noEmit`.

### Task 13: My Listings

**Files:**
- Create: `src/features/listings/MyListingsScreen.tsx`
- Implement: `profile/listings.tsx`

**Interfaces:**
- Consumes: catalog products filtered by `sellerId === 'me'`, SegmentedControl, `useDeleteListing`, router.
- Produces: Active/Sold/Inactive tabs, edit/delete with confirmation.

- [ ] **Step 1: Implement and verify**

Segments with counts; rows with image/title/price/views/status; edit navigates to `/listing/new?editId=...`; delete uses the cross-platform `ConfirmDialog`, removes, invalidates; empty per tab with Sell CTA. Web walkthrough all three tabs, edit and delete.

---

## Phase 5 — Messaging and Account

### Task 14: Chat list

**Files:**
- Create: `src/features/chat/ChatListScreen.tsx`
- Implement: `(tabs)/chats.tsx`

**Interfaces:**
- Consumes: `useConversations`, product/seller mocks, Avatar, relative time.
- Produces: conversation rows with unread, online, typing preview, empty state.

- [ ] **Step 1: Implement and verify**

Header, rows (avatar/online dot, product thumbnail, name, last message, time, unread badge), typing state label, tap → `/chat/[id]`, pull-to-refresh, empty state. Web: seeded chats render, unread badges correct.

### Task 15: Conversation screen

**Files:**
- Create: `src/features/chat/ConversationScreen.tsx`
- Create: `src/components/chat/ChatBubble.tsx`, `TypingIndicator.tsx`, `ChatInput.tsx`
- Implement: `chat/[id].tsx`

**Interfaces:**
- Consumes: `useMessages`, `useSendMessage`, `useMarkConversationRead`, `useCreateConversation`, chat store, image picker, product/seller data.
- Produces: bubbles, receipts, typing, attachments, mock replies, auto-scroll.

- [ ] **Step 1: Implement UI**

Header with back/avatar/name/status and menu (View Listing, Mark Read, Clear Conversation via `ConfirmDialog`). Product preview card. Inverted FlatList grouped by day. Outgoing bubbles primary, incoming surface; timestamps; read receipts. Typing indicator. ChatInput with multiline, attachment, send disabled when empty/sending. KeyboardAvoidingView + safe-area.

- [ ] **Step 2: Wire behavior**

On send: append message, update conversation preview, mark read; schedule seller typing after 1.2s and reply after ~1.5s with a contextual canned message; update receipts. Attachment picks an image and sends an image message. Clear conversation confirms. Mark read on mount and on focus. Auto-scroll to bottom.

- [ ] **Step 3: Verify**

Web: send text, see typing + reply, unread badge clears, reload persists messages, attach an image, clear conversation. `npx tsc --noEmit`.

### Task 16: Notifications

**Files:**
- Create: `src/features/notifications/NotificationsScreen.tsx`
- Create: `src/components/notifications/NotificationItem.tsx`
- Implement: `profile/notifications.tsx`

**Interfaces:**
- Consumes: `useNotifications`, mutations, router.
- Produces: filters All/Messages/Listings, unread dots, mark all read, tap routing.

- [ ] **Step 1: Implement and verify**

Header + Mark all read; filter chips; items with icon tiles; unread background/dot; tap marks read and routes to chat/product/listings/settings; empty per filter. Web walkthrough.

### Task 17: Profile and Edit Profile

**Files:**
- Create: `src/features/profile/ProfileScreen.tsx`, `EditProfileScreen.tsx`
- Create: `src/features/profile/profileSchema.ts`
- Implement: `(tabs)/profile.tsx`, `profile/edit.tsx`

**Interfaces:**
- Consumes: app store user, profile store, favorites, catalog, chat, notification stores, image picker.
- Produces: stats, menu rows, logout confirm, editable profile with validation.

- [ ] **Step 1: Implement Profile**

Avatar/name/verified/rating/member-since/city; stats (active listings, sold, favorites); Edit Profile; menu rows for Listings/Favorites/Chats/Notifications/Settings/Help; Logout uses `ConfirmDialog`, then clears session and token. All rows navigate or act.

- [ ] **Step 2: Implement Edit Profile**

Image picker avatar, name/email/phone/city/state/bio, Zod validation, dirty tracking, unsaved back confirm, Save loading→toast. Persist to profile store and app store user name.

- [ ] **Step 3: Verify**

Web: edit profile, reload persistence, logout → login, demo login returns profile. `npx tsc --noEmit`.

### Task 18: Settings, Help, Terms, About, and theme controls

**Files:**
- Create: `src/features/settings/SettingsScreen.tsx`, `HelpScreen.tsx`, `TermsScreen.tsx`, `AboutScreen.tsx`
- Implement: `profile/settings.tsx`, `profile/help.tsx`, `profile/terms.tsx`, `profile/about.tsx`

**Interfaces:**
- Consumes: preferences store, theme provider, app/profile/catalog/chat/favorites stores.
- Produces: functional toggles, theme switch, reset demo data, help accordions, terms, version info.

- [ ] **Step 1: Implement Settings**

Rows for Edit Profile; switches for notifications (messages, listings, price drops, product updates) and privacy (online status, phone, recommendations); theme segmented System/Light/Dark applying immediately; Help/Terms/About; Reset demo data (`ConfirmDialog`; restores catalog/chats/notifications/favorites/profile/preferences but keeps session); Logout via `ConfirmDialog`.

- [ ] **Step 2: Implement Help/Terms/About**

FAQ accordion with 5 real Q&As; contact email copy (`expo-clipboard` not installed — use `Linking.openURL('mailto:...')`), report toast. Terms sections with last-updated date. About: logo, version from `Constants.expoConfig?.version`, mission, licenses via `Linking.openURL('https://docs.expo.dev/about/')`.

- [ ] **Step 3: Verify**

Web: toggle every switch, switch themes, reset data, help links, logout. `npx tsc --noEmit`.

---

## Phase 6 — Polish and Verification

### Task 19: Dark mode, accessibility, states, and animations audit

**Files:**
- Modify: every screen/component with raw colors or missing states
- Create/fix: `LoadingSkeleton` variants for detail/chat; `EmptyState` illustrations
- Modify: `src/app/_layout.tsx` add root error boundary

**Interfaces:**
- Produces: no hardcoded colors outside theme; every screen has loading/empty/error states; every icon control has a label; focus/press states visible.

- [ ] **Step 1: Token audit**

Search `src` for `#[0-9A-Fa-f]{3,8}` and `rgba(` outside `src/theme`; replace with semantic tokens. Search for `padding: [0-9]` / `margin: [0-9]` one-offs and normalize to spacing tokens where not layout math.

- [ ] **Step 2: Accessibility audit**

Every `Pressable` has an accessible label or child text; `accessibilityRole` where appropriate; selected states; 44pt hit areas; image alt labels; error messages linked to fields; screen reader price text.

- [ ] **Step 3: State audit**

Walk each screen in light/dark, small (320) and large (430) widths: loading, empty, error, success, keyboard behavior, safe areas, long text truncation, sold items, no-image fallbacks.

- [ ] **Step 4: Animation audit**

Verify reduced motion, favorite spring, sheet slide, splash fade, tab press; remove any animation that blocks input or loops.

- [ ] **Step 5: Verify**

`npx tsc --noEmit`, `npx expo lint`, and web screenshots of Home, Browse, Details, Create Step 1, Chat, Profile in both themes.

### Task 20: Tests, README, and final verification

**Files:**
- Create: `__tests__/chatStore.test.ts`, `__tests__/theme.test.ts`, `__tests__/recommended.test.ts`
- Modify: `frontend/README.md`
- Modify: any code failing tests/lint/typecheck

**Interfaces:**
- Produces: complete core logic test suite; README with setup, demo credentials, architecture, verification, backend path.

- [ ] **Step 1: Add remaining core tests**

- Chat store: append message updates preview/unread; mark read clears; clear removes.
- Theme resolution: system/light/dark with light/dark scheme.
- Recommended: favorite categories first, popular fallback, exclude own listings.
Use fixed fixtures and reset stores in `beforeEach`.

- [ ] **Step 2: Write README**

Sections: Overview, screenshots (paths if captured), stack, setup (`npm install`, `npx expo start`), demo credentials, scripts, architecture, mock data note, backend integration path, Expo Go instructions, known limitations (remote images, mock auth/chat).

- [ ] **Step 3: Full verification**

```bash
cd frontend
npx expo install --check
npx tsc --noEmit
npx expo lint
npm test -- --ci
npx expo export --platform web
```

Expected: all pass; export writes `dist/` without errors.

- [ ] **Step 4: Final web walkthrough**

Start `npx expo start --web --port 8081`, verify every screen and flow in light and dark, capture screenshots into `docs/screenshots/` if useful. Test reload persistence and logout/login. Report results and any residual issues to the user. Do not commit unless asked.

---

## Self-Review Checklist

- [x] Every spec screen maps to a task (Splash T6, Onboarding/Auth T7, Home T8, Browse T9, Details T10, Favorites T11, Create T12, My Listings T13, Chat list T14, Conversation T15, Notifications T16, Profile/Edit T17, Settings/Help/Terms/About T18).
- [x] Every required component is created in T2, T8, T9, T10, T11, T12, T15, or T16.
- [x] Domain types, seed data, stores, services, queries, and persistence are Tasks 3–5 before screens consume them.
- [x] Light/dark, accessibility, empty/error/loading, and performance audits are Task 19.
- [x] Core logic tests cover format, filters, schemas, stores, chat, theme, recommendations in Tasks 3, 7, 12, 20.
- [x] No task references an undefined type or function; all shared interfaces are declared before use.
- [x] Verification commands are explicit and match the SDK 58/Jest 30 constraints.
- [x] No commits are included because the user has not requested them.
