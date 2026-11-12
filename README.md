# Grand Bazaar Online (54)

amar akta big budget er ecommerce site dorkar jeta kina amzone alibaba daraz ai typer seta baniye dao

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/2d767247-2143-4b89-916c-736c1627fca3).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Full-stack setup (storefront + Laravel API)

The storefront (this folder) talks to the Laravel API in [`backend/`](backend/README.md).

```sh
# 1. API  (needs PHP 8.2+, Composer)
cd backend
composer install
cp .env.example .env && php artisan key:generate
touch database/database.sqlite
php artisan migrate --seed
php artisan storage:link
php artisan serve            # http://localhost:8000

# 2. Storefront (new terminal, repo root)
cp .env.example .env         # VITE_API_URL=http://localhost:8000/api/v1
npm i
npm run dev
```

- Seeded logins (local only): `admin@shopio.bd` / `password` (opens **/admin**), `customer@shopio.bd` / `password`.
- Add your storefront's origin to `CORS_ALLOWED_ORIGINS` in `backend/.env` if it is not localhost:3000/5173/8080.
- Card payments are **not** processed: choosing "card" only records the choice and the order stays *pending*.
  Integrate a payment gateway (e.g. SSLCommerz, Stripe) before taking real card payments.
- Run the API tests with `cd backend && php artisan test`.
- Going live: see [DEPLOYMENT.md](DEPLOYMENT.md) (Docker Compose, CI, checklist).

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
