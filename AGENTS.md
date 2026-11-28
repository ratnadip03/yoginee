# AGENTS.md — Yoginee Healthcare Project Conventions

- **Data Layer Boundary**: Never import from `src/services/mock/` or `src/services/api/` inside UI components or pages. Always go through `src/services/index.ts`, `src/stores/`, or `src/hooks/`.
- **Currency**: Always store and calculate prices in integer paise (`Paise`). Use `formatPrice()` for display.
- **No Fabricated Claims**: Do not add medical/clinical claims, invented certifications, or fake customer ratings/reviews.
- **Security**: Never hardcode production credentials or Razorpay Key Secret in frontend code. In `api` mode, never fall back to mock data.
- **Excluded Integrations**: Do not add WhatsApp, SMS/email OTP, SMTP, Shiprocket/Blue Dart, newsletters, Firebase, or Supabase.
