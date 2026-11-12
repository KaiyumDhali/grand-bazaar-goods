# Deployment guide

Two parts are deployed separately:

| Part | Folder | Runs on |
|---|---|---|
| Storefront (React, TanStack Start, SSR) | repo root | Cloudflare Workers (build output is a Workers bundle) |
| API (Laravel 12) | `backend/` | Any PHP 8.2+ host, or the included Docker image, with MySQL |

> **Read this first.** The code passes `tsc`, `eslint` and `vite build`. The Laravel test suite, the Docker
> image and the live storefront-to-API connection were written without being run (the authoring environment could not
> reach Packagist or a Docker daemon). **Before going live**, run the checklist at the bottom.

## 1. API (backend)

### Option A: Docker Compose (VPS)

```sh
cp .env.docker.example .env
# Fill in: APP_KEY  (run: docker run --rm php:8.3-cli php -r 'echo "base64:".base64_encode(random_bytes(32)),"\n";')
#          APP_URL, FRONTEND_URL, CORS_ALLOWED_ORIGINS, DB_PASSWORD, DB_ROOT_PASSWORD, ADMIN_EMAIL, ADMIN_PASSWORD, MAIL_*
docker compose up -d --build
docker compose exec api php artisan db:seed --force      # first time only
```

The container runs migrations on start, caches config and serves on port `API_PORT` (default 8000).
Put a TLS reverse proxy (Caddy, nginx, Cloudflare Tunnel) in front, then set `TRUSTED_PROXIES=*`
**only if** port 8000 is not publicly reachable.

`db:seed` loads the demo catalogue (8 products, 4 coupons) plus the admin account. For a real store, seed only
the admin and delete or replace the demo products from **/admin**:
`docker compose exec api php artisan db:seed --class=UserSeeder --force`.
In production the admin is created only if `ADMIN_PASSWORD` is set and is not `password`.

### Option B: Shared hosting / cPanel / VPS without Docker

```sh
cd backend
cp .env.production.example .env        # fill in values, APP_ENV=production, APP_DEBUG=false
composer install --no-dev --optimize-autoloader
php artisan key:generate
php artisan migrate --force
php artisan db:seed --class=UserSeeder --force
php artisan storage:link
php artisan config:cache
```

Point the web server's document root at `backend/public`. Make `storage/` and `bootstrap/cache/` writable.
After changing `.env` run `php artisan config:cache` again.

### Required production settings

- `APP_ENV=production`, `APP_DEBUG=false`, a unique `APP_KEY` (keep it secret and stable).
- `CORS_ALLOWED_ORIGINS` = your storefront origin(s), exactly (scheme + host, no trailing slash).
- `MAIL_*` real SMTP, otherwise password-reset e-mails are only written to the log.
- `DB_*` MySQL credentials. Back up the database and the `storage/app/public` (uploaded images) volume.

## 2. Storefront (frontend)

The API URL is baked in **at build time**:

```sh
echo 'VITE_API_URL=https://api.your-domain.com/api/v1' > .env
npm ci
npm run build
npx wrangler deploy        # Cloudflare account required (wrangler login)
```

Alternatively, publish from the Lovable editor and set `VITE_API_URL` in its environment settings.
After the first deploy add the storefront's final origin to `CORS_ALLOWED_ORIGINS` in the API and restart it.

## 3. Payments

Card and mobile-wallet checkout only **record** the chosen method; the order stays `pending` until an admin marks
it paid in **/admin → Orders**. The API deliberately never accepts card numbers. To take online payments, integrate a
gateway (SSLCommerz, bKash, Stripe, ...) and have its webhook set `payment_status=paid`. That needs merchant credentials
that are not part of this project.

## 4. Go-live checklist

1. `cd backend && composer install && php artisan test`: all tests must pass (CI runs the same on every push).
2. Register a customer, add items to the cart as a guest, sign in (cart merges), place a COD order, see it in **Your Orders**.
3. Sign in as admin: change the order to Shipped, then Delivered; create a product with an uploaded image; create a coupon and use it at checkout.
4. Cancel a processing order and confirm the stock is returned.
5. Trigger "Forgot password" and confirm the e-mail arrives and the link opens `/reset-password`.
6. Check `https://api.your-domain.com/up` returns 200 and the browser shows no CORS errors.
7. Change the seeded admin password and make sure no `customer@shopio.bd` demo account exists (`APP_ENV=production` does not create it).
