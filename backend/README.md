# Shopio.bd — Laravel API

REST API (Laravel 12 + Sanctum) for the storefront in the repo root. It replaces the browser-only
`localStorage` contexts (cart, wishlist, orders, reviews, coupons, recently viewed) and `mock.ts`
with a real database. JSON field names match the storefront's TypeScript types.

> **Status:** all PHP files pass `php -l` and every route points to an existing controller method,
> but the PHPUnit suite has **not been run yet** (Composer could not reach Packagist where this was
> written). Run `composer install && php artisan test` first and fix anything it reports.

## Setup

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
touch database/database.sqlite          # or configure MySQL in .env
php artisan migrate --seed
php artisan storage:link                 # needed for admin image uploads
php artisan serve                        # http://localhost:8000
php artisan test
```

Seeded accounts (local): `admin@shopio.bd` / `password`, `customer@shopio.bd` / `password`.
In production set `ADMIN_PASSWORD` before seeding. Seeded data = the 8 products, 8 categories and
4 coupons (`SAVE10`, `NEW20`, `FLAT25`, `FREESHIP`) from `src/data/mock.ts`.

Point the storefront at the API with `CORS_ALLOWED_ORIGINS` in `.env`.

## Conventions

- Base URL `/api/v1`, send `Accept: application/json`. Auth: `Authorization: Bearer <token>`.
- Prices, stock and discounts are always computed server-side; client prices are ignored.
- Totals: tax 5% of (subtotal − discount); shipping $5.99 unless subtotal > $50 or a free-shipping coupon.
- Raw card numbers are never accepted. `paymentMethod` (`card|cod|wallet`) only records the choice;
  real card payments need a gateway integration (not included).

## Endpoints

**Auth** — `POST auth/register`, `auth/login`, `auth/forgot-password`, `auth/reset-password`;
signed in: `POST auth/logout`, `GET auth/me`, `PUT auth/profile`, `PUT auth/password`

**Catalog (public)** — `GET categories`, `categories/{slug}`, `products` (`q, category, minPrice,
maxPrice, minRating, prime, inStock, sort, perPage`), `products/suggest?q=`, `products/{id}`,
`products/{id}/related`, `deals`

**Reviews** — `GET products/{id}/reviews` (with rating summary), `POST products/{id}/reviews`
(guest needs `author`), `DELETE reviews/{id}` (owner or admin)

**Checkout (public)** — `GET coupons`, `POST coupons/validate`, `POST checkout/quote`,
`POST orders` (guest or customer), `GET orders/track?orderNumber=&email=`, `POST contact`

**Customer** — `GET orders`, `GET orders/{SHP-xxxxxxxx}`, `POST orders/{no}/cancel`;
cart: `GET cart`, `POST cart/items`, `POST cart/merge`, `PATCH|DELETE cart/items/{productId}`, `DELETE cart`;
wishlist: `GET wishlist`, `POST|DELETE wishlist/{productId}`, `DELETE wishlist`;
`GET|POST|DELETE recently-viewed`; `addresses` (CRUD)

**Admin** (`role=admin`) — `GET admin/dashboard`; CRUD `admin/categories`, `admin/products`,
`admin/coupons`; `admin/orders` (list, show, `PUT` status/paymentStatus — forward-only, cancel restocks);
`GET admin/reviews`, `admin/users`; `admin/messages` (list, `PATCH`, `DELETE`); `POST admin/uploads`

## Wiring the storefront

Replace each context's `localStorage` read/write with calls to the endpoints above, keep the cart in
`localStorage` for guests and call `POST cart/merge` after login, and replace `mock.ts` imports with
`GET products` / `categories`.
