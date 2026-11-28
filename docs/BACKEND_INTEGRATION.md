# Yoginee Healthcare — Laravel & Razorpay Backend Integration Guide

## 1. Switching from Mock to API Mode
Update `.env`:
```env
VITE_DATA_MODE=api
VITE_API_BASE_URL=/api/v1
VITE_DEV_MODE=false
```
In API mode:
- `src/services/index.ts` routes all service calls to `src/services/api/apiServices.ts`.
- If the Laravel backend is unreachable or returns an error, `HttpClientError` is thrown cleanly without falling back to demonstration data.

## 2. Local Development Proxy
`vite.config.ts` forwards `/api` and `/sanctum` to `http://localhost:8000` (Laravel artisan serve).

## 3. Production Deployment (Hostinger Shared Hosting)
- Run `npm run build` to compile static assets into `dist/`.
- Serve `dist/` on the same origin as Laravel (`https://yogineehealthcare.com`) so Sanctum cookie-based authentication (`HttpOnly`, `Secure`, `SameSite=Lax`, CSRF via `/sanctum/csrf-cookie`) works cleanly without CORS issues.
- Both `/` (storefront) and `/admin` (admin dashboard) are served by the compiled SPA and consume `/api/v1/*`.

## 4. Authoritative Razorpay Payment Flow
1. Frontend submits cart item IDs, variant IDs, quantities, coupon code, and shipping address to `POST /api/v1/orders`.
2. Laravel queries current prices, stock, shipping, COD rules, and coupon eligibility from **MySQL** — never trusting frontend totals.
3. Laravel creates the Razorpay Order in **paise** using `razorpay/razorpay` PHP SDK and returns `{ razorpayOrderId, amountPaise, currency, keyId, orderNumber }`.
4. Frontend opens Razorpay Checkout using only the public `keyId` (Key Secret stays strictly on Laravel).
5. On completion, frontend posts `{ orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature }` to `POST /api/v1/payments/razorpay/verify`.
6. Laravel verifies HMAC-SHA256 signature and webhook events before setting `payment_status = 'paid'`.
