# Yoginee Healthcare — Laravel 13 Backend

Local development backend powered by **PHP 8.4**, **Laravel 13**, **MySQL 8.4**, **Laravel Sanctum** (session/cookie SPA auth), and **Laravel Socialite** (Google OAuth authorization-code flow with state verification).

## API & Auth Overview
- Public storefront & customer/admin REST endpoints are mounted under `/api/v1/*`.
- Customer OAuth routes are mounted on web middleware at:
  - `GET /auth/google/redirect`
  - `GET /auth/google/callback`
- Customers (`customers` table) and administrators (`admins` table) use isolated guards and middleware (`auth.customer` and `auth.admin`).

## Local Setup (WSL2 Ubuntu)
1. Configure `backend/.env` from `backend/.env.example` with local MySQL credentials and Google OAuth credentials (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`).
2. Run migrations and catalog seeders:
   ```bash
   php artisan migrate --seed
   ```
3. Provision an administrator account securely:
   ```bash
   php artisan admin:provision
   ```
4. Start the local API server on port `8000`:
   ```bash
   PHP_CLI_SERVER_WORKERS=6 php artisan serve --host=127.0.0.1 --port=8000
   ```
5. Run backend automated tests:
   ```bash
   php artisan test
   ```
