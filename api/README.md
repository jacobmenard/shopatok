# Shopatok API

REST API for Shopatok, a social-commerce marketplace for the Philippines: customers discover products in a feed of shop posts, order from the shop, and send their own rider to pick up with a transaction code.

Laravel 12 · PHP 8.2+ · MySQL 8 · Sanctum bearer tokens.

## Setup

```bash
composer install
cp .env.example .env
php artisan key:generate
# create the MySQL database named in .env (default: shopatok)
php artisan migrate --seed
php artisan storage:link
php artisan serve            # http://localhost:8000
php artisan schedule:work    # re-ranks the feed every 15 minutes
php artisan test             # feature tests run on in-memory SQLite
```

Seeded accounts (password `password`): `juan@shopatok.test` (customer), `maricel@shopatok.test` (Bahay Threads seller), `lola@shopatok.test` (Kusina ni Lola seller), `admin@shopatok.test`.

## Business rules in code

| Rule | Where |
| --- | --- |
| ₱10 platform fee added to every unit (`SHOPATOK_PLATFORM_FEE_CENTS`) | `App\Services\Pricing`, `CheckoutService` |
| One order per shop per checkout; stock locked and decremented in one transaction | `App\Services\CheckoutService` |
| 5 posts per shop per day, reset at 12:00 midnight Asia/Manila; deleted posts still count | `App\Services\PostQuota` |
| Feed ranked by recent visits balanced with age | `App\Services\FeedRanking`, `shopatok:rank-feed` |
| Rider pickup: only the customer sees the transaction code; the seller must type the matching code (5 tries/min) | `Seller\OrderController@verifyPickup` |
| Order steps: pending → confirmed → ready_for_pickup → picked_up → delivered (or cancelled before pickup) | `App\Enums\OrderStatus` |
| Reviews only after delivery, one per order item; one public shop reply | `ReviewController`, `Seller\ReviewController` |

Money is stored and returned as integer centavos (`*_cents`).

## Endpoints (`/api/v1`)

Public (a bearer token, if sent, personalises `liked_by_me` / `is_following`):
`POST auth/register` · `POST auth/login` · `GET categories` · `GET feed` · `GET posts/{id}` · `POST posts/{id}/view` · `GET posts/{id}/comments` · `GET shops?q=&category=&sort=` · `GET shops/{slug}` · `GET shops/{slug}/products` · `GET shops/{slug}/posts` · `GET shops/{slug}/products/{productSlug}` · `GET shops/{slug}/products/{productSlug}/reviews` · `GET products?q=`

Signed in:
`POST auth/logout` · `GET|PATCH me` · `POST|DELETE posts/{id}/like` · `POST posts/{id}/comments` · `POST|DELETE shops/{slug}/follow` · `GET cart` · `POST cart/items` · `PATCH|DELETE cart/items/{id}` · `POST checkout` · `GET orders` · `GET orders/{id}` · `POST orders/{id}/cancel` · `POST order-items/{id}/review` · `POST|DELETE reviews/{id}/helpful` · `POST seller/shop`

Seller (`/seller`, needs a shop): `GET|PATCH shop` · `GET dashboard` · `products` (CRUD) · `GET posts` · `GET posts/quota` · `POST posts` · `DELETE posts/{id}` · `GET posts/{id}/comments` · `PATCH comments/{id}` · `POST comments/{id}/reply` · `DELETE comments/{id}` · `GET orders?status=` · `GET orders/{id}` · `POST orders/{id}/confirm|reject|ready|verify-pickup|deliver` · `GET reviews` · `GET reviews/summary` · `POST reviews/{id}/reply|report`

Admin: `GET admin/shops?status=` · `PATCH admin/shops/{slug}`

File uploads (product photos, post media, review photos, shop logo/banner) are `multipart/form-data`. To update with files, send `POST` with `_method=PATCH`.

## Not in this build yet

Promos, Xendit (GCash/card), chat, notifications, earnings/payouts, OTP verification for mobile numbers. See the product doc for the roadmap.
