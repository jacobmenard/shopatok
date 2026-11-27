# Shopatok Mobile

Customer app for Shopatok on Android and iOS. Expo SDK 58 · React Native 0.88 · TypeScript · Expo Router · TanStack Query.

## Requirements

- Node **22.13.1** (pinned in `.nvmrc` and `engines`; `.npmrc` enforces it). With nvm: `nvm use`.
- The Shopatok API running (see `shopatok-api`).
- Expo Go on your phone, or an Android emulator / iOS simulator.

## Setup

```bash
nvm use
npm install
cp .env.example .env
npx expo start
```

Set `EXPO_PUBLIC_API_URL` in `.env`:

| Where the app runs | API URL |
| --- | --- |
| iOS simulator | `http://localhost:8000/api/v1` |
| Android emulator | `http://10.0.2.2:8000/api/v1` |
| Real phone (same Wi-Fi) | `http://<your computer's LAN IP>:8000/api/v1`, and run the API with `php artisan serve --host=0.0.0.0` |

`EXPO_PUBLIC_` values are bundled into the app, so never put secrets there. Production builds must point to the HTTPS API.

Scripts: `npm start` · `npm run android` · `npm run ios` · `npm run typecheck` · `npm run lint`.

Always add packages with `npx expo install <package>` so versions match the SDK.

## Screens

| Route | Screen |
| --- | --- |
| `(tabs)/index` | Feed ranked by visits; likes; views counted when a post is half on screen for 1 second |
| `(tabs)/shops` | Shop search with category, sort and follow |
| `(tabs)/cart` | Cart grouped by shop, Cash on Delivery checkout |
| `(tabs)/orders` | Order history |
| `(tabs)/account` | Profile and sign out |
| `shops/[slug]` | Shop page with products |
| `shops/[slug]/products/[productSlug]` | Product page with variants, stock and add to cart |
| `shops/[slug]/products/[productSlug]/reviews` | Rating summary and reviews with filters and "helpful" |
| `orders/[id]` | Order tracking: transaction code, rider booking guide, pickup address, status timeline, write review |
| `review/[itemId]` | Write a review with stars, tags and up to 3 photos |
| `login`, `register` | Sign in and sign up (modals) |

Sellers use the web seller center; the app is for customers.

## Security notes

- The API token lives in `expo-secure-store` (Keychain / Keystore), never AsyncStorage, and is cleared on sign-out or on any 401.
- Requests time out after 15 seconds and show a clear message instead of hanging.
- Only the customer who placed an order receives its transaction code from the API.

## Builds

Use Expo's build service (`npx eas-cli@latest build`) for store builds. `ios/` and `android/` are generated from `app.json`; don't edit them by hand. Bundle IDs are `com.shopatok.app` on both platforms; change them before publishing if you own a different domain.
