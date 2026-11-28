# Yoginee Healthcare — API Contract Documentation

> Proposed Laravel REST API endpoints for future backend integration.
> These endpoints are NOT currently implemented. This document serves as the contract
> between the React frontend and the future Laravel backend.

## Base URL

- **Development**: `http://localhost:8000/api/v1`
- **Production**: `https://yogineehealthcare.com/api/v1`

## Authentication

All authenticated endpoints require Laravel Sanctum session authentication.
- Same-origin SPA architecture
- CSRF protection via `/sanctum/csrf-cookie`
- HttpOnly, Secure, SameSite cookies

---

## Public Storefront Endpoints

### Products

#### `GET /api/v1/products`
List products with filtering, sorting, and pagination.

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| category_id | string | Filter by category ID |
| search | string | Search in name, description |
| min_price | integer | Minimum price in paise |
| max_price | integer | Maximum price in paise |
| in_stock | boolean | Only in-stock products |
| has_discount | boolean | Only discounted products |
| sort | string | `price_asc`, `price_desc`, `newest`, `popular` |
| page | integer | Page number (default: 1) |
| per_page | integer | Items per page (default: 12) |

**Response:** `PaginatedResponse<Product>`

#### `GET /api/v1/products/:slug`
Get single product by slug.

**Response:** `Product`

### Categories

#### `GET /api/v1/categories`
List all active categories sorted by sort_order.

**Response:** `Category[]`

### Banners

#### `GET /api/v1/banners`
List active banners sorted by sort_order.

**Response:** `Banner[]`

### Content

#### `GET /api/v1/content/homepage`
Get homepage content: announcements, sections, FAQs.

**Response:**
```json
{
  "announcements": AnnouncementBar[],
  "sections": HomepageSection[],
  "faqs": FAQ[]
}
```

### Settings

#### `GET /api/v1/settings/public`
Get public site settings.

**Response:** `SiteSettings`

---

## Customer Authentication

#### `POST /api/v1/auth/register`
**Body:**
```json
{
  "name": "string",
  "email": "string",
  "phone": "string",
  "password": "string",
  "password_confirmation": "string"
}
```
**Response:** `Customer`

#### `POST /api/v1/auth/login`
**Body:**
```json
{
  "email": "string",
  "password": "string"
}
```
**Response:** `Customer`

#### `POST /api/v1/auth/logout`
**Response:** `{ "message": "Logged out" }`

#### `GET /api/v1/auth/me`
**Auth Required**
**Response:** `Customer`

---

## Cart & Checkout

#### `GET /api/v1/cart`
Get current cart.
**Auth Required**
**Response:** `Cart`

#### `POST /api/v1/cart/items`
Add item to cart.
**Body:**
```json
{
  "product_id": "string",
  "variant_id": "string|null",
  "quantity": "integer"
}
```

#### `PATCH /api/v1/cart/items/:id`
Update cart item quantity.
**Body:** `{ "quantity": "integer" }`

#### `DELETE /api/v1/cart/items/:id`
Remove cart item.

#### `POST /api/v1/coupons/validate`
Validate a coupon code.
**Body:** `{ "code": "string", "subtotal_paise": "integer" }`
**Response:** `{ "valid": boolean, "discount": integer, "message": string }`

#### `POST /api/v1/checkout/validate`
Server-side checkout validation.
**Body:** Cart details + address.
**Response:** Verified totals.

#### `POST /api/v1/orders`
Create order.
**Auth Required**
**Body:**
```json
{
  "items": [{ "product_id": "string", "variant_id": "string|null", "quantity": "integer" }],
  "shipping_address": Address,
  "payment_method": "razorpay|cod",
  "coupon_code": "string|null"
}
```
**Response:** `Order`

> **Important**: Laravel MUST fetch current prices from MySQL, not trust frontend amounts.

---

## Razorpay Payment Flow

#### `POST /api/v1/payments/razorpay/create-order`
**Auth Required**
**Body:** `{ "order_id": "string" }`
**Response:**
```json
{
  "razorpay_order_id": "string",
  "amount": "integer (paise)",
  "currency": "INR",
  "key_id": "string (public key only)"
}
```

#### `POST /api/v1/payments/razorpay/verify`
**Auth Required**
**Body:**
```json
{
  "razorpay_order_id": "string",
  "razorpay_payment_id": "string",
  "razorpay_signature": "string"
}
```
**Response:** `{ "verified": boolean, "order": Order }`

> **Security**: Key Secret NEVER exposed to frontend. Signature verified server-side.

---

## Customer Orders

#### `GET /api/v1/orders`
**Auth Required**
**Response:** `Order[]`

#### `GET /api/v1/orders/:id`
**Auth Required**
**Response:** `Order`

#### `GET /api/v1/orders/:id/tracking`
**Auth Required**
**Response:** `{ order: Order, statusHistory: StatusHistoryEntry[] }`

---

## Administrator Authentication

#### `POST /api/v1/admin/auth/login`
**Body:** `{ "email": "string", "password": "string" }`
**Response:** `AdminUser`

#### `POST /api/v1/admin/auth/logout`
**Response:** `{ "message": "Logged out" }`

#### `GET /api/v1/admin/auth/me`
**Admin Auth Required**
**Response:** `AdminUser`

---

## Administrator Management Endpoints

> All admin endpoints require admin authentication + admin role verification.

### Dashboard
- `GET /api/v1/admin/dashboard` — Dashboard stats
- `GET /api/v1/admin/dashboard/revenue?from=&to=` — Revenue chart data
- `GET /api/v1/admin/dashboard/top-products?limit=` — Top products

### Products
- `GET /api/v1/admin/products` — List all products (including draft/archived)
- `POST /api/v1/admin/products` — Create product
- `PATCH /api/v1/admin/products/:id` — Update product
- `DELETE /api/v1/admin/products/:id` — Delete/archive product

### Categories
- `GET /api/v1/admin/categories` — List all categories
- `POST /api/v1/admin/categories` — Create category
- `PATCH /api/v1/admin/categories/:id` — Update category
- `DELETE /api/v1/admin/categories/:id` — Delete category

### Orders
- `GET /api/v1/admin/orders` — List orders with filters
- `GET /api/v1/admin/orders/:id` — Order details
- `PATCH /api/v1/admin/orders/:id/status` — Update fulfillment status

### Coupons
- `GET /api/v1/admin/coupons` — List coupons
- `POST /api/v1/admin/coupons` — Create coupon
- `PATCH /api/v1/admin/coupons/:id` — Update coupon
- `DELETE /api/v1/admin/coupons/:id` — Delete coupon

### Banners
- `GET /api/v1/admin/banners` — List banners
- `POST /api/v1/admin/banners` — Create banner
- `PATCH /api/v1/admin/banners/:id` — Update banner
- `DELETE /api/v1/admin/banners/:id` — Delete banner

### Content
- `GET /api/v1/admin/content` — All content (announcements, sections, FAQs, policies)
- `PATCH /api/v1/admin/content/:id` — Update content item

### Settings
- `GET /api/v1/admin/settings` — Get all settings
- `PATCH /api/v1/admin/settings` — Update settings

### Media
- `POST /api/v1/admin/media` — Upload file (multipart)
- **Response:** `{ "url": "string" }`

### Customers
- `GET /api/v1/admin/customers` — List customers
- `GET /api/v1/admin/customers/:id` — Customer details

---

## Standard Response Formats

### Success
```json
{
  "data": { ... },
  "message": "Success"
}
```

### Paginated
```json
{
  "data": [ ... ],
  "meta": {
    "current_page": 1,
    "last_page": 5,
    "per_page": 12,
    "total": 60
  }
}
```

### Error
```json
{
  "message": "Validation error",
  "errors": {
    "field": ["Error message"]
  }
}
```

### HTTP Status Codes
- 200: Success
- 201: Created
- 204: No Content (delete)
- 400: Bad Request
- 401: Unauthenticated
- 403: Unauthorized (wrong role)
- 404: Not Found
- 422: Validation Error
- 429: Too Many Requests
- 500: Server Error
