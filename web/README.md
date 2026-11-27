# Shopatok Web

Customer and seller web app for Shopatok. React 19 + TypeScript + Vite + Tailwind CSS v4, with TanStack Query for server state and React Router.

## Requirements

- Node **22.13.1** (pinned in `.nvmrc` and `engines`; `.npmrc` enforces it). With nvm: `nvm use`.
- The Shopatok API running (see `shopatok-api`).

## Setup

```bash
nvm use
npm install
cp .env.example .env      # VITE_API_URL=http://localhost:8000/api/v1
npm run dev               # http://localhost:5173
```

Make sure the API's `CORS_ALLOWED_ORIGINS` includes `http://localhost:5173`.

Scripts: `npm run dev` · `npm run build` (type-check + production build) · `npm run typecheck` · `npm run lint` (oxlint) · `npm run preview`.

## What's in it

Customer: feed ranked by visits (likes, comments, view tracking), shop search with category and sort, shop page with follow, product page with variants and reviews, cart and Cash on Delivery checkout (one order per shop), order tracking with the rider transaction code and pickup address, writing reviews after delivery.

Seller center (`/seller`): dashboard with today's sales and earnings after the ₱10 per-item fee, rider pickup code check, orders (confirm, reject, ready, verify code, delivered), products with variants, stock and photos, posts with the 5-per-day limit and comment moderation, reviews with replies and reporting, and shop settings. New sellers open a shop at `/sell`; it starts pending until an admin approves it.

## Structure

```
src/
  lib/          api client (bearer token, errors), auth provider, formatting
  hooks/        shared data hooks (infinite lists, cart count, seller dashboard)
  components/   UI primitives and icons
  layouts/      customer and seller shells
  features/     pages grouped by domain (feed, shops, products, cart, orders, reviews, seller, auth)
  types/api.ts  API response types
```

The token is kept in `localStorage`. React escapes all rendered text and the app never injects HTML, which limits the XSS risk; moving to Sanctum's cookie-based SPA auth is an option if the web app and API share a domain later.
