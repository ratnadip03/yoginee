# Yoginee Healthcare — Frontend Architecture

## Overview
- **Framework**: React 19 + TypeScript + Vite 8
- **Styling**: Tailwind CSS v4 with centralized design tokens (`src/config/theme.ts` and `src/styles/globals.css`)
- **State**:
  - Client UI & session state: Zustand (`src/stores/`)
  - Server/async state & cache invalidation: TanStack Query (`src/hooks/`)
- **Validation**: React Hook Form + Zod (`src/pages/store/CheckoutPage.tsx`, `src/pages/admin/ProductFormPage.tsx`, etc.)
- **Monetary Precision**: All prices, MRPs, shipping fees, and discounts are stored and computed in integer **paise** (`Paise`) via `src/utils/currency.ts`.

## Service Layer Pattern
UI components and Zustand stores never access `localStorage` or `fetch` directly. All data access goes through the service factory in `src/services/index.ts`:
- `VITE_DATA_MODE=mock` -> Uses `src/services/mock/*` with localStorage + IndexedDB media persistence + BroadcastChannel cross-tab sync.
- `VITE_DATA_MODE=api` -> Uses `src/services/api/*` (`httpClient.ts` + `apiServices.ts`) targeting Laravel REST APIs. Never falls back silently to mock data.

## Folder Structure
- `src/components/` — Reusable UI, layout, product, cart, and common components
- `src/layouts/` — `StorefrontLayout`, `AdminLayout`, `AuthLayout`
- `src/pages/store/` — Storefront pages
- `src/pages/admin/` — Admin dashboard pages
- `src/services/` — `contracts/`, `mock/`, `api/`, and factory `index.ts`
- `src/stores/` — Zustand stores (`authStore`, `cartStore`, `wishlistStore`, `uiStore`)
- `src/hooks/` — TanStack Query hooks
- `src/utils/` — Integer paise currency helpers, order status transition rules, general utilities
