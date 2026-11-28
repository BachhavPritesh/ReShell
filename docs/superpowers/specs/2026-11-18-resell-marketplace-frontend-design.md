# ReSell — Premium Second-Hand Marketplace Frontend

**Design Spec**

- Date: 2026-11-18
- Status: Approved design, pending final spec review
- Project root: `frontend/`
- Stack: Expo SDK 58, React Native 0.88.1, React 19.3, TypeScript 6, Expo Router 58

---

## 1. Overview

ReSell is a portfolio-quality, mobile-first marketplace frontend for buying and selling pre-owned products in India. The build covers the complete product experience: onboarding, mock authentication, discovery, search and filtering, product details, listing creation and management, favorites, chat, notifications, profile, and settings.

Everything is frontend-only. Realistic mock data, typed mock services, and persisted local state make the app fully interactive without a backend. Service boundaries are shaped to mirror a future REST API so a Node.js + Express backend can replace the mock layer without rewriting screens.

### Goals

- Deliver a visually premium app that feels like a designed startup product, not a template.
- Implement every screen and interaction in the brief with no dead buttons.
- Keep a clean, typed, modular codebase with reusable components.
- Make the app easy to connect to a real API later.
- Support light and dark themes, small and large phones, web preview, and Expo Go.
- Leave the repo in a verifiable state: typecheck, lint, tests, and web build all pass.

### Non-goals

- No backend APIs, database, Socket.IO, real OAuth, real OTP delivery, payments, or push notifications.
- No server-side image upload. Picked images stay local.
- No admin tooling, reviews writing flow, or multi-language support.
- No iOS/Android native project directories. Use Continuous Native Generation.

---

## 2. Confirmed Decisions

| Decision | Choice |
| --- | --- |
| Launch flow | Onboarding → Login → Home. Persisted mock session; "Continue as demo user" shortcut; logout returns to Login. |
| Theming | Full light + dark + system, functionally switchable and persisted. |
| Verification | Web preview in Chromium here, plus typecheck/lint; Expo Go smoke test by the user. |
| Testing | Core logic tests only with Jest 30 + jest-expo. No snapshot or full component suite. |
| Product imagery | Remote Unsplash URLs; no bundled product photos. |
| Typography | Inter, bundled via `@expo-google-fonts/inter`. |
| Persistence | All user-created data persists locally: favorites, listings, chats, profile, preferences, notifications, theme. Session token in SecureStore (localStorage adapter on web). |
| Architecture | Feature-first with typed mock services + TanStack Query + Zustand. |

---

## 3. Design System

### 3.1 Color tokens

Semantic tokens only; screens never reference raw hex values.

| Token | Light | Dark |
| --- | --- | --- |
| `background` | `#FFFFFF` | `#0B1120` |
| `backgroundMuted` | `#F8FAFC` | `#111827` |
| `surface` | `#FFFFFF` | `#0F172A` |
| `surfaceElevated` | `#FFFFFF` | `#1E293B` |
| `surfaceMuted` | `#F1F5F9` | `#1E293B` |
| `border` | `#E5E7EB` | `#334155` |
| `borderStrong` | `#CBD5E1` | `#475569` |
| `textPrimary` | `#111827` | `#F8FAFC` |
| `textSecondary` | `#64748B` | `#94A3B8` |
| `textMuted` | `#94A3B8` | `#64748B` |
| `primary` | `#2563EB` | `#60A5FA` |
| `primaryPressed` | `#1D4ED8` | `#93C5FD` |
| `primarySoft` | `#EFF6FF` | `#172554` |
| `onPrimary` | `#FFFFFF` | `#0B1120` |
| `success` | `#16A34A` | `#4ADE80` |
| `successSoft` | `#F0FDF4` | `#052E16` |
| `danger` | `#EF4444` | `#F87171` |
| `dangerSoft` | `#FEF2F2` | `#450A0A` |
| `warning` | `#D97706` | `#FBBF24` |
| `overlay` | `rgba(15,23,42,0.45)` | `rgba(0,0,0,0.6)` |
| `skeleton` | `#E2E8F0` | `#1E293B` |

The brand's primary `#2563EB` remains the identity color in light mode. The dark palette raises blue luminance for legibility on dark surfaces.

### 3.2 Typography

Inter, loaded from per-weight subpaths (`400Regular`, `500Medium`, `600SemiBold`, `700Bold`). Android uses explicit weight family names rather than `fontWeight`.

| Style | Size / line height | Weight |
| --- | --- | --- |
| Display | 30 / 36 | 700 |
| H1 | 24 / 30 | 700 |
| H2 | 20 / 26 | 600 |
| Title | 17 / 24 | 600 |
| Body | 15 / 22 | 400 |
| BodyStrong | 15 / 22 | 600 |
| Caption | 13 / 18 | 400 |
| CaptionStrong | 13 / 18 | 600 |
| Micro | 11 / 16 | 500 |
| PriceLarge | 28 / 34 | 700 |
| Price | 18 / 24 | 700 |
| TabLabel | 10 / 14 | 500 |

Numeric prices use `fontVariant: ['tabular-nums']` where the platform supports it.

### 3.3 Spacing, radius, elevation

- Spacing scale: `4, 8, 12, 16, 24, 32, 40, 48, 64`.
- Screen horizontal gutter: 20.
- Section spacing: 32. Card internal padding: 16. Grid gap: 12.
- Radius: input `12`, card `16`, featured card / hero `18`, sheet top `24`, pill/avatar full.
- Borders: 1px `border` is the default separator. Shadows are limited to the sticky action bar, bottom tab bar, sheets, and toasts.
- Content width: max 560 on web/tablet, centered; the tab bar uses a max-width inner container.

### 3.4 Iconography and imagery

- Lucide icons only, named imports; sizes 16/20/24; default stroke 1.8.
- Every icon-only control has an accessibility label and a minimum 44×44 hit area.
- Product images use `expo-image` with `contentFit="cover"`, 180ms transition, a neutral blurhash placeholder, and `recyclingKey` inside lists.
- Unsplash URLs use `auto=format&fit=crop&w=800&q=80`. Images render with a soft fallback block and icon if loading fails.

### 3.5 Motion

- Reanimated 4 for enter/exit fades, 8px translate, 150–250ms.
- Press feedback: scale 0.98 or opacity 0.85.
- Bottom sheets slide up 240ms with backdrop fade.
- Favorite toggle has a subtle spring scale.
- Honor reduce motion; never block interaction behind animation.

---

## 4. Navigation and App Flow

### 4.1 Root gate

The root layout owns fonts, providers, hydrated state, and the splash overlay. Three states:

1. **First launch** → `/welcome`.
2. **Not authenticated** → `/login` (or requested auth route).
3. **Authenticated** → `/` (the tabs home).

There is no root `index.tsx` because `(onboarding)/index` and `(tabs)/index` would both resolve to `/`. Onboarding lives at `(onboarding)/welcome.tsx`. Onboarding completion and the mock session are persisted. Auth routing uses Expo SDK 58 `Stack.Protected` with `redirectTo` on each guard, so logout removes protected history. A hydration gate renders the branded splash until fonts and persisted state are ready, preventing route flashes.

### 4.2 Route map

```
src/app/
  _layout.tsx                    Root providers, gate, splash overlay
  (onboarding)/
    _layout.tsx
    welcome.tsx                 Three-slide onboarding
  (auth)/
    _layout.tsx
    login.tsx
    register.tsx
    forgot-password.tsx
    verify-otp.tsx
  (tabs)/
    _layout.tsx                 Custom tab bar + 5 tab routes
    index.tsx                   Home
    favorites.tsx
    sell.tsx                    Redirects into the create flow
    chats.tsx
    profile.tsx
  product/
    [id].tsx                    Product details
  listing/
    index.tsx                   Browse / search results
    new.tsx                     5-step create or edit flow (?editId=)
  chat/
    [id].tsx                    Conversation
  profile/
    edit.tsx
    listings.tsx
    notifications.tsx
    settings.tsx
    help.tsx
    terms.tsx
    about.tsx
```

### 4.3 Tabs and headers

- Custom `BottomTabBar` renders five items: Home, Favorites, Sell, Chats, Profile.
- Center Sell is a 56px primary circle raised above the bar inner top edge. Tapping it pushes `/listing/new` without changing the selected tab.
- `(tabs)/sell.tsx` exists for deep links and redirects to `/listing/new`.
- Standard tabs use icon + 10px label; active tab shows primary color and a 4px dot.
- Native headers are disabled. Screens use `AppHeader` variants: root (logo), title, back, and transparent overlay (product details).
- Stack transitions: default slide for pushed screens; sheets are custom modals, not routes.

### 4.4 Auth / onboarding details

- Onboarding: 3 horizontal paging slides with real product imagery, headline, supporting copy, dot indicators, Skip (top-right), Next/Get Started.
- Login: email + password, visibility toggle, validation, primary Sign In, secondary Google (mock), "Continue as demo user", links to Register and Forgot Password.
- Register: full name, email, phone, password, confirm password, terms checkbox. Valid submission routes to OTP verification; successful verification creates the session/profile and signs the user in.
- Forgot password: email; always shows a sent confirmation for valid input; back to Login.
- OTP: six single-digit boxes with auto-advance, backspace handling, paste, 30-second resend timer, demo hint "Use 123456". Reached from Register (creates the account) and shown with the pending email; successful verification signs in. The screen also supports a "resend code" state and a back-to-edit-email action.
- Demo credentials: `demo@resell.app` / `demo1234`, code `123456`. The shortcut pre-fills and signs in immediately.

---

## 5. Architecture

### 5.1 Folder structure

```
frontend/
  assets/
    images/                     Brand icons and splash assets
  src/
    app/                        Expo Router routes only
    components/
      common/                   Screen, AppHeader, buttons, inputs, Avatar, EmptyState, etc.
      product/                  ProductCard, ProductGrid, FeaturedProductCard, PriceText, etc.
      forms/                    CustomInput, FormField, option controls
      navigation/               BottomTabBar, AppHeader variants
      chat/                     ChatBubble, TypingIndicator, ChatInput
      sheets/                   BottomSheet, FilterBottomSheet, SortSheet, LocationSheet
    features/
      auth/
      home/
      products/
      favorites/
      listings/
      chat/
      profile/
      notifications/
      settings/
    services/                   Mock backend, one module per domain
    hooks/                      Query hooks + shared hooks
    store/                      Zustand stores and persistence adapters
    mocks/                      Seed catalog, sellers, chats, notifications
    constants/                  Categories, locations, copy, config
    theme/                      Tokens, ThemeProvider, typography, useTheme
    types/                      Domain models and shared types
    utils/                      Formatting, filters, sorting, id generation
  __tests__/                    Core logic tests
```

Routes in `src/app` remain thin: compose feature components and hooks, no business rules.

### 5.2 Providers (root layout)

Order: `QueryClientProvider` → `ThemeProvider` → `ToastHost` → `Stack`. Expo Router owns the safe-area and navigation roots; do not add duplicate providers.

TanStack Query defaults: `staleTime: 60s`, `gcTime: 10min`, `retry: 1`, refetch on reconnect. Wire AppState to `focusManager` on native. Mock services simulate 250–600ms latency.

### 5.3 Data flow

- **Reads:** screen → query hook → mock service → persisted mock DB store → cached result.
- **Writes:** screen → mutation hook → mock service → store update → invalidate related query keys → UI refresh.
- **Client-only state:** favorites, theme, auth session, profile preferences read directly from Zustand.
- **Mock DB as source of truth:** a persisted catalog/chat/notification store holds seed + user-created data. Services are the only modules that access it via `getState()`. This keeps a single source of truth while preserving an API-shaped service boundary.
- **Backend swap:** replace service implementations with `fetch` calls; hooks and screens stay unchanged.

### 5.4 Stores (Zustand + persist)

| Store | Persisted content |
| --- | --- |
| `useAppStore` | Session/user, onboarding completed, demo mode |
| `useFavoritesStore` | Product IDs |
| `useCatalogStore` | Products (seeds + user listings), views, recently viewed |
| `useChatStore` | Conversations, messages, read state |
| `useNotificationStore` | Notifications and read state |
| `useProfileStore` | Editable profile fields, avatar URI |
| `usePreferencesStore` | Theme, city, notification/privacy toggles |
| `useToastStore` | Transient only (not persisted) |

Rules:

- Persist with `createJSONStorage(() => AsyncStorage)` and `partialize`; never persist loading/error/transient state.
- Use `useShallow` for multi-field selectors; never subscribe to an entire store.
- Gate the UI on a hydration flag or `onRehydrateStorage`.
- Every persisted store has a `version` and a `reset` action; Settings exposes "Reset demo data".
- Session token is written through a storage adapter: SecureStore on native, localStorage on web. Session/profile state is also persisted in Zustand for fast boot; the token is the future backend credential.

### 5.5 Query keys and services

```
['products', filters]
['product', id]
['products', 'featured']
['products', 'recommended', favoriteCategoryIds]
['products', 'similar', id]
['seller', id]
['conversations']
['conversation', id]
['messages', conversationId]
['notifications']
```

Service modules: `productsService`, `sellersService`, `authService`, `chatService`, `notificationsService`. Each exports typed async functions that mirror REST semantics (`list`, `getById`, `similar`, `create`, `update`, `remove`, `send`, `markRead`). Errors throw `Error` with user-safe messages; queries expose retry UI.

### 5.6 Web and native compatibility

- Set `web.output` to `"single"` (SPA) to avoid static-render/localStorage complexity.
- SecureStore has no web implementation: branch through the storage adapter.
- Image picker is invoked only from a press handler; on web use the returned `file` when needed, and treat `asset.uri` as a blob URL.
- Remote images require explicit dimensions or a sized parent.
- No `react-native` `SafeAreaView`; use `react-native-safe-area-context` (owned by Expo Router).
- No Babel config for Reanimated 4; `babel-preset-expo` handles worklets. Do not add the legacy plugin.

---

## 6. Domain Models and Mock Data

### 6.1 Types

```ts
type CategoryId =
  | 'mobiles' | 'electronics' | 'fashion' | 'furniture'
  | 'vehicles' | 'books' | 'sports' | 'more';

type Condition = 'Like New' | 'Excellent' | 'Good' | 'Fair';
type ListingStatus = 'active' | 'sold' | 'inactive';
type SortOption = 'recent' | 'price-asc' | 'price-desc' | 'popular';

interface Product {
  id: string;
  title: string;
  description: string;
  price: number;
  originalPrice?: number;
  category: CategoryId;
  brand: string;
  condition: Condition;
  images: string[];
  location: { city: string; state: string };
  postedAt: string;          // ISO
  views: number;
  sellerId: string;
  status: ListingStatus;
  isFeatured: boolean;
  specs: { label: string; value: string }[];
}

interface Seller {
  id: string;
  name: string;
  avatarUrl: string;
  rating: number;
  reviewCount: number;
  memberSince: string;
  verified: boolean;
  responseTime: string;
  location: string;
}

interface Conversation {
  id: string;
  productId: string;
  sellerId: string;
  lastMessageText: string;
  lastMessageAt: string;
  unreadCount: number;
  online: boolean;
}

interface Message {
  id: string;
  conversationId: string;
  senderId: string;          // 'me' or seller id
  text?: string;
  imageUri?: string;
  createdAt: string;
  status: 'sent' | 'delivered' | 'read';
}

interface AppNotification {
  id: string;
  type: 'message' | 'listing' | 'price' | 'system';
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  target?: { type: 'chat' | 'product' | 'listings' | 'settings'; id?: string };
}

interface ProductFilters {
  query: string;
  category?: CategoryId;
  minPrice?: number;
  maxPrice?: number;
  conditions: Condition[];
  city?: string;
}
```

Additional types: `UserProfile`, `ListingDraft`, `ThemePreference` (`system | light | dark`), `Category` (id, label, Lucide icon name).

### 6.2 Seed catalog (25 products)

| # | Title | Price | Category | City | Condition |
| --- | --- | --- | --- | --- | --- |
| 1 | iPhone 13 128GB | ₹28,000 | Mobiles | Mumbai | Excellent |
| 2 | MacBook Air M1 8/256 | ₹42,000 | Electronics | Bengaluru | Like New |
| 3 | Sony WH-CH710N Headphones | ₹3,500 | Electronics | Pune | Good |
| 4 | Solid Wood Study Table | ₹2,000 | Furniture | Pune | Good |
| 5 | Royal Enfield Open Face Helmet | ₹1,500 | Vehicles | Delhi | Excellent |
| 6 | Samsung Galaxy S22 | ₹19,000 | Mobiles | Hyderabad | Excellent |
| 7 | 5-Tier Wooden Bookshelf | ₹2,500 | Furniture | Pune | Good |
| 8 | Nike Air Zoom Pegasus 39 | ₹1,800 | Sports | Delhi | Good |
| 9 | Apple Watch SE (2022) | ₹14,500 | Electronics | Mumbai | Like New |
| 10 | Canon EOS 200D DSLR | ₹24,000 | Electronics | Jaipur | Excellent |
| 11 | Levi's Trucker Denim Jacket | ₹1,200 | Fashion | Bengaluru | Good |
| 12 | Atomic Habits (Hardcover) | ₹450 | Books | Chennai | Like New |
| 13 | IKEA Poäng Armchair | ₹4,500 | Furniture | Hyderabad | Good |
| 14 | Xiaomi Mi 11X 8/128 | ₹12,000 | Mobiles | Kolkata | Good |
| 15 | PS4 Slim 1TB + 2 Controllers | ₹18,000 | Electronics | Ahmedabad | Excellent |
| 16 | Trek Marlin 5 Mountain Bike | ₹16,500 | Sports | Bengaluru | Good |
| 17 | Ray-Ban Wayfarer Sunglasses | ₹3,800 | Fashion | Mumbai | Like New |
| 18 | The Psychology of Money | ₹350 | Books | Surat | Like New |
| 19 | Honda Activa 6G (2019) | ₹52,000 | Vehicles | Chennai | Good |
| 20 | Dyson V8 Vacuum Cleaner | ₹13,000 | Electronics | Delhi | Excellent |
| 21 | Nike Dri-FIT Running T-Shirt | ₹700 | Fashion | Pune | Good |
| 22 | JBL Flip 5 Speaker | ₹4,200 | Electronics | Lucknow | Excellent |
| 23 | Ceramic Vase Set (Set of 3) | ₹900 | More | Bengaluru | Like New |
| 24 | Prestige Pressure Cooker 5L | ₹1,100 | More | Lucknow | Good |
| 25 | Wooden Study Chair | ₹1,800 | Furniture | Indore | Fair |

Each product includes 3–5 images, 4–8 specification rows, views, a posted timestamp spread across the last 10 days, and a seller reference. At least eight products are featured.

### 6.3 Demo user and own listings

Demo user: **Riya Kapoor**, Mumbai, member since March 2024, rating 4.8, verified. Five own listings seed `My Listings`:

| Title | Price | Status |
| --- | --- | --- |
| Noise ColorFit Pro 4 Smartwatch | ₹3,000 | Active |
| Wooden Bedside Table | ₹1,500 | Active |
| boAt Rockerz 450 Headphones | ₹900 | Sold |
| Formal Blazer (Size M) | ₹1,800 | Sold |
| Logitech G102 Gaming Mouse | ₹800 | Inactive |

These appear in the catalog with `sellerId: 'me'`, so Product Details shows Edit instead of Chat.

### 6.4 Sellers

Eight sellers with Indian names, cities, avatar URLs, ratings 4.6–4.9, review counts, verified flags, response times, and member-since dates. The current user is excluded from seller cards.

### 6.5 Chats and notifications

- Five seeded conversations with different sellers/products, 4–8 messages each, realistic negotiation copy, two with unread counts, and varied online/last-seen states. Typing indicators are generated only by the mock reply flow.
- Eight seeded notifications across message, listing, price drop, and system types, three unread. Tapping marks read and routes to the target when it exists.

---

## 7. Screens

### 7.1 Splash

- Native splash: configured white/`#FFFFFF` background, ReSell mark, PNG asset.
- In-app overlay: monogram + wordmark, subtle scale/fade-in, fades out after fonts and persisted state are ready (minimum ~600ms for brand effect).
- Overlay covers web where the native splash does not exist.

### 7.2 Onboarding

Slides:

1. "Discover pre-loved products" — curated product collage.
2. "Give products a second life" — selling/lifestyle image.
3. "Buy and sell with confidence" — verified seller/secure interaction theme.

Functional Skip and Get Started persist completion and route to Login. Page indicators animate. Buttons live above the safe area.

### 7.3 Home

- Header: wordmark, city selector (opens location sheet; persists), notification bell with unread badge.
- Location selection updates the header label, becomes the default city filter on Browse, and prefills the listing location. It also reorders "Recently Listed" so items in the selected city appear first without hiding the rest.
- Search bar: placeholder "What are you looking for?"; Pressable-styled input; focus navigates to Browse with autofocus.
- Categories: 8 horizontal cards with icon tile + label; tap opens Browse with that category.
- Featured: horizontal snap list of large image cards (280×200), title/price overlay or below, heart.
- Recently Listed: 2-column grid, 12px gap, 8 products.
- Recommended: category-aware from favorites, fallback to popular; 2-column grid or horizontal cards.
- Pull-to-refresh; section skeletons; query error with Retry; meaningful empty state if catalog is reset empty.

### 7.4 Browse / Search Results

- Header with back/title, search input, filter and sort icon buttons.
- Result count and active filter chips. Removing a chip re-applies filters.
- Grid with favorite toggles.
- Debounced search (250ms), filters and sort applied through the service.
- Loading skeleton grid; empty state with Clear Filters; error state with Retry.
- Filter sheet: category selector, min/max price inputs with validation, condition multi-select, city selector, Reset and Apply. Apply disabled when the price range is invalid.
- Sort sheet: four radio options, immediate apply.

### 7.5 Product Details

- Transparent header with back and share; image carousel (full-bleed, 4:3) with dots and "1 / 4" counter.
- Favorite icon overlay with spring animation.
- Title, PriceText (with original price struck through and discount pill), ConditionBadge, location + posted time.
- Description, specifications key/value rows.
- SellerCard with avatar, name, verified badge, rating stars, review count, response time, and "View profile" affordance (opens a compact seller sheet; no separate seller screen in scope).
- Similar products by category, excluding current.
- Sticky bottom bar: favorite icon button + Chat with Seller primary button. Own listing: Edit Listing primary button, no chat.
- Chat creates or reuses a conversation for the product/seller and navigates to it.
- Increments view count once per screen mount.

### 7.6 Create / Edit Listing

Five steps with progress bar and step labels. Draft kept in memory; exiting with changes asks for confirmation. Edit mode prefills every field and publishes as an update.

1. **Photos:** add via Expo Image Picker (multi-select, max 8), preview grid, remove, and an explicit "Set as cover" action on any thumbnail (the cover moves to index 0 and shows a "Cover" badge). Minimum one image. Permission denial shows a clear explanation and a retry/settings hint; web cancel is a no-op.
2. **Information:** title (3–80), description (20–1000 with counter), category chips, brand, condition segmented control.
3. **Pricing:** selling price (₹1–10,00,000), optional original price; live discount percentage; helper copy about fees.
4. **Location:** city and state via searchable selector; defaults to saved profile city.
5. **Preview:** real ProductCard preview plus summary rows; Publish Listing.

Validation is per step with Zod and RHF; Next is blocked with inline errors; Back preserves values. Publish shows a success screen with "View Listing" and "Go Home". On web, image picking uses a file input triggered by press; cancel is a no-op.

### 7.7 Favorites

- Header with count; grid of saved products; availability labels (`Available`, `Sold`).
- Heart removal with toast + Undo (restores ID).
- Empty wishlist illustration built from Lucide icons/shapes; Browse Products CTA.

### 7.8 Chat List

- Header "Chats".
- Rows: Avatar with online dot, name, product thumbnail, last message preview (prefix "You: " when outgoing), relative time, unread badge.
- Typing conversations show "Typing…" in primary.
- Empty state with Browse CTA.

### 7.9 Conversation

- Header: back, avatar, name, online/last seen, product preview card below header.
- Inverted FlatList of grouped messages with date separators, bubbles, timestamps, read receipts for outgoing, image bubbles.
- Typing indicator bubble with animated dots.
- Input bar: attachment, multiline text, send. Keyboard avoidance; safe-area bottom padding; auto-scroll to newest.
- Sending persists immediately with `sent`, transitions to `delivered` then `read`; after ~1.2s the seller starts typing and replies with a canned contextual message (~1.5s later). Chat list preview/unread updates.
- Attachment uses image picker and sends an image message (best-effort persistence of local URIs).
- Header menu: View Listing, Mark as Read, Clear Conversation (confirm), each functional.

### 7.10 Profile

- Avatar, name, verified badge, rating, member since, city.
- Stats: active listings, items sold, saved items.
- Edit Profile button.
- Menu groups: My Listings, Favorites, My Chats, Notifications, Settings, Help & Support, Logout.
- Logout confirm clears session/token and routes to Login.

### 7.11 My Listings

- Segmented control Active / Sold / Inactive with counts.
- Rows: image, title, price, views, status badge, Edit and Delete icon buttons.
- Edit opens the prefilled flow; Delete confirms and removes from catalog. Empty state per tab with Sell CTA.

### 7.12 Edit Profile

- Avatar upload (picker) with remove/reset-to-initials option.
- Full name, email, phone, city, state, bio (max 160).
- Validation, dirty tracking, Save Changes loading→success toast; unsaved back confirm.

### 7.13 Notifications

- Header with Mark All Read action.
- Item: type icon tile, title, body, relative time, unread dot; tap marks read and navigates to target.
- Filter chips All / Messages / Listings filter the list; unread-only state is conveyed per item.
- Empty state when the active filter has no items.

### 7.14 Settings

- Account: Edit Profile row.
- Notifications: toggles for messages, listing activity, price drops, product updates (persisted).
- Privacy: show online status, show phone number, personalized recommendations (persisted).
- Appearance: System / Light / Dark segmented control (applies instantly).
- Help Center, Terms & Conditions, About ReSell.
- Reset demo data (confirm) restores seed data, clears favorites/chats/profile edits, keeps the session.
- Logout.

### 7.15 Help, Terms, About

- Help: accordion FAQs, contact email copy/mailto, "Report a problem" success toast.
- Terms: readable sections with last-updated date.
- About: mark, app version from Expo config, mission copy, and an "Open-source licenses" row that opens the Expo licenses page in the system browser.

---

## 8. Component Library

Required components, all typed and reusable:

| Component | Key props |
| --- | --- |
| `AppHeader` | `title?`, `subtitle?`, `variant`, `onBack?`, `right?`, `transparent?` |
| `SearchBar` | `value`, `onChangeText`, `placeholder`, `onFocus?`, `onSubmit?`, `onFilterPress?`, `showFilter?`, `autoFocus?` |
| `CategoryCard` | `category`, `selected?`, `onPress`, `compact?` |
| `ProductCard` | `product`, `isFavorite`, `onPress`, `onToggleFavorite`, `showCondition?` |
| `ProductGrid` | `products`, `favorites`, `onProductPress`, `onToggleFavorite`, `ListHeaderComponent?`, `empty?`, `loading?` |
| `FeaturedProductCard` | `product`, `isFavorite`, `onPress`, `onToggleFavorite` |
| `ConditionBadge` | `condition`, `size?` |
| `PriceText` | `amount`, `originalAmount?`, `size?`, `showDiscount?` |
| `SellerCard` | `seller`, `onPress?`, `compact?` |
| `PrimaryButton` | `label`, `onPress`, `loading?`, `disabled?`, `icon?`, `fullWidth?` |
| `SecondaryButton` | same as primary, neutral variant |
| `CustomInput` | `label`, `value`, `onChangeText`, `error?`, `secureTextEntry?`, `rightAccessory?`, `multiline?`, `keyboardType?`, `autoCapitalize?` |
| `BottomTabBar` | Expo Router tab props + center action |
| `FilterBottomSheet` | `visible`, `initialFilters`, `onApply`, `onReset`, `onClose` |
| `EmptyState` | `icon`, `title`, `description`, `actionLabel?`, `onAction?` |
| `LoadingSkeleton` | `variant: 'card' | 'row' | 'detail' | 'chat'`, `count?` |
| `NotificationItem` | `notification`, `onPress` |
| `ChatBubble` | `message`, `isMine`, `showStatus?` |
| `Avatar` | `uri?`, `name`, `size`, `online?`, `verified?` |
| `SectionHeader` | `title`, `actionLabel?`, `onAction?` |
| `ImageCarousel` | `images`, `height`, `onIndexChange?`, `overlay?` |

Supporting components: `Screen`, `IconButton`, `FilterChip`, `SegmentedControl`, `StepProgress`, `BottomSheet`, `SortSheet`, `LocationSheet`, `SellerSheet`, `AppLogo`, `ToastHost`, `FormField`, `ListRow`, `Divider`, `TypingIndicator`, `ChatInput`, `StatsRow`.

Conventions: no inline magic colors or spacing; props interfaces exported; Pressable-based controls with `accessibilityRole`, `accessibilityLabel`, and hitSlop; cards memoized.

---

## 9. UX, Accessibility, and Performance

- Safe-area insets on every screen; sticky bars respect bottom insets and tab bar height.
- Forms use `KeyboardAvoidingView`, `keyboardShouldPersistTaps="handled"`, and scroll-to-error.
- Minimum 44pt touch targets, 4.5:1 text contrast, readable price labels for screen readers (`₹28,000` read naturally).
- Accessibility roles for buttons, tabs, switches, radio groups; selected states exposed.
- Pull-to-refresh on Home, Browse, Chats, Notifications.
- Skeleton loading on Home sections, Browse, Details, Chats, Notifications.
- Empty states: Favorites, Browse no results, Chats, My Listings per tab, Notifications.
- Error states: query failures show an inline message + Retry; root error boundary catches render errors.
- Destructive actions require confirmation: delete listing, clear conversation, logout, reset demo data.
- Toasts for favorite add/remove (with Undo), profile saved, listing published/updated/deleted, notification actions.
- Lists use `FlatList` with memoized render items, `keyExtractor`, `initialNumToRender`, `windowSize`, `removeClippedSubviews` on Android, and stable callbacks.
- Images are sized, cached, and recycled; no full-resolution decoding.
- Responsive: tested at 320, 375, 390, 430 widths and web ≥ 768 with centered max-width content.

---

## 10. Technical Requirements and Setup

### Dependencies

Install native/Expo packages with `npx expo install` (never hand-pin SDK versions):

- `expo-image-picker`, `expo-secure-store`, `expo-font`, `@expo-google-fonts/inter`
- `react-native-svg`, `@react-native-async-storage/async-storage`

Install JS libraries with npm (package-lock project):

- `zustand`, `@tanstack/react-query`, `react-hook-form`, `@hookform/resolvers`, `zod`, `lucide-react-native`

Dev dependencies:

- `jest-expo`, `jest`, `@types/jest` using SDK 58 / Jest 30.

Already present: expo-router, expo-image, reanimated 4.7, worklets, safe-area-context, screens, gesture-handler.

### App configuration

- Name `ReSell`, slug `resell`, scheme `resell`, portrait, automatic UI style.
- Splash plugin: white background + generated ReSell mark, dark variant.
- Plugins: expo-router, expo-secure-store (backup config), expo-image-picker (photo/camera copy, microphone disabled).
- `web.output: "single"`, typed routes enabled.
- Generate app icon, adaptive icon, splash mark, favicon from the ReSell mark (SVG → PNG using available tooling). Replace Expo template assets.
- Remove template files/components/assets that are not used.

### Commands and verification

```bash
npx expo install --check
npx tsc --noEmit
npx expo lint
npm test -- --ci
npx expo export --platform web
npx expo start --web
```

No iOS/Android directories are created or edited. The user's Expo Go smoke test is documented in the README.

---

## 11. Testing Strategy

Core logic only, under `__tests__/`:

- Product filtering: query matching title/brand, category, price range, conditions, city.
- Sorting: recent, price ascending/descending, popular.
- INR formatting and relative time formatting.
- Zod schemas: login, register, OTP, listing steps, profile edit.
- Favorites store: add/remove/toggle/persist shape.
- Catalog mock DB: create listing, update, delete, view increment, reset.
- Chat service/store: send message, unread count, mark read, conversation preview.
- Theme resolution: system/light/dark.
- Recommended products fallback logic.

Jest config: `preset: jest-expo`, Jest 30, AsyncStorage mock from `@react-native-async-storage/async-storage/jest/async-storage-mock`, reset stores between tests. No component snapshots. RNTL is not required; if added, use v14 async APIs.

Visual/manual verification: start web, walk every route in light and dark, test search/filter/empty states, create/edit/delete a listing, favorite/undo, chat reply/attachment, profile edit, theme switch, reload persistence. Capture screenshots of key screens for review.

---

## 12. Delivery Phases

### Phase 1 — Foundation

- Install dependencies, configure app, generate brand assets, remove template code.
- Theme provider, typography, tokens, core primitives, screen shell.
- Domain types, seed data, stores with persistence, services, query client, storage adapter.
- Root layout with guards, splash overlay, custom tab bar, placeholder routes.
- Verify: typecheck, lint, web boots to gate.

### Phase 2 — Entry

- Onboarding, Login, Register, Forgot Password, OTP, mock session, demo shortcut, logout plumbing.
- Verify: full auth loop, persistence after reload, web route guards.

### Phase 3 — Discovery

- Home sections, Browse, search, filter/sort sheets, skeletons, empty/error states.
- Verify: search/filter/sort correctness, pull-to-refresh, responsive grids, favorites from cards.

### Phase 4 — Commerce

- Product Details, carousel, seller card, similar products, Favorites screen, 5-step create/edit flow, My Listings.
- Verify: publish appears everywhere, edit updates, delete removes, own-listing behavior, image picking on web.

### Phase 5 — Messaging & Account

- Chat list/conversation, mock replies, read receipts, typing, attachments.
- Notifications, Profile, Edit Profile, Settings, Help, Terms, About.
- Verify: chat persistence/unread, notification routing, profile save, theme toggles.

### Phase 6 — Polish & Verification

- Dark-mode audit every screen; animation and press-state audit; accessibility labels/targets.
- Empty/error/loading coverage; edge cases (no images, sold items, zero results, long text).
- Core logic tests; fix all type/lint/test/build issues.
- Web walkthrough + screenshots; README with setup, architecture, demo credentials, Expo Go checklist.
- Final user review.

Each phase ends with `tsc --noEmit` and `expo lint`. No phase is declared complete without verification output.

---

## 13. Acceptance Criteria

- [ ] Every screen in Section 7 is implemented and reachable.
- [ ] Onboarding, mock login, register → OTP, forgot password, demo shortcut, and logout work and persist.
- [ ] Home, Browse, search, filters, and all four sort options return correct results.
- [ ] Favorites toggle everywhere, persist, support undo, and show availability.
- [ ] Create Listing validates each step, picks images, previews, publishes, and appears on Home/Browse/My Listings.
- [ ] Edit and delete listing work with confirmation and update all surfaces.
- [ ] Product details carousel, seller card, similar products, favorite, share, and chat actions work.
- [ ] Chat list and conversation work with mock replies, typing, read receipts, attachment, persistence, and unread counts.
- [ ] Notifications mark read, mark all read, filter, and route to targets.
- [ ] Profile editing, settings toggles, theme switch (System/Light/Dark), Help, Terms, About, and reset demo data work.
- [ ] Light/dark themes are complete and consistent on all screens.
- [ ] Loading, empty, error, success, and confirmation states are present where specified.
- [ ] No dead buttons, no placeholder lorem ipsum, no `any` in app code.
- [ ] `npx tsc --noEmit`, `npx expo lint`, `npm test -- --ci`, and `npx expo export --platform web` pass.
- [ ] README documents setup, architecture, demo credentials, verification, and backend integration path.

---

## 14. Risks and Mitigations

| Risk | Mitigation |
| --- | --- |
| Remote Unsplash images fail or are slow | Sized placeholders, `expo-image` cache, graceful fallback icon, curated stable photo URLs. Portfolio/demo usage only. |
| SecureStore unsupported on web | Storage adapter with localStorage fallback and `Platform.OS` branch. |
| Expo Go cannot show the native splash or dev-only behavior | In-app brand overlay; document expected differences; test final app on user device. |
| Reanimated 4 / React Compiler conflicts | Keep `babel-preset-expo` defaults, no legacy plugin; validate animations early; disable React Compiler if it conflicts. |
| Large scope causes drift | Phase gates, shared component library, spec as source of truth. |
| Image picker blob URIs break after web reload | Show fallback for missing images; document attachments/avatars as best-effort local persistence. |
| Persisted seed data becomes stale after code changes | Store version + migration/reset; Settings "Reset demo data". |
| SDK 58 API drift | Use `npx expo install`, consult versioned docs, run `expo-doctor` and `expo install --check`. |

---

## 15. Future Backend Integration

- Replace `services/*` with HTTP calls, keeping signatures and types.
- Add auth token injection and refresh in a shared API client; SecureStore already holds the token.
- Swap Zustand mock DB writes for server mutations; TanStack Query invalidation remains.
- Add Socket.IO for chat and typing; the message shapes and conversation model already match.
- Upload picked images to object storage; `Product.images` stays a URL array.
