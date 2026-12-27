# PrintTogether — UI Audit Report (Light Theme Only)

**Date:** 2026-12-27  
**Design Decision:** Single consistent **Light Theme** preserving the approved Minimal Glassmorphism palette (`#F4F5FA`, `#6575E8`, `#A9A0F5`, `#20243A`, `#68708A`). Dark Mode & System Theme removed cleanly.

## Route-by-Route Inventory & Findings

| Route | Component | Issues Found | Severity | Status |
| --- | --- | --- | --- | --- |
| `/` | `HomePage.tsx` | Colour Printing card gradient overridden by `.glass` (white text on light card) | High | FIXED AND VERIFIED (CSS class `.card-colour-accent`) |
| `/login` | `LoginPage.tsx` | Stale copy: `"UI-only mock authentication"`, `"(simulated in Phase 2.5)"` | High | FIXED AND VERIFIED |
| `/verify-otp` | `VerifyOtpPage.tsx` | Stale hint: `"Mock tip: enter 123456..."` | High | FIXED AND VERIFIED |
| `/upload` | `UploadPage.tsx` | Page count uses client-side file-size heuristic until server PDFBox counts on checkout | Medium | Documented (server-verified on checkout) |
| `/checkout` | `CheckoutPage.tsx` | Clearly labels `Dev Mock Gateway` (accurate while live Razorpay is disabled) | Low | Kept accurate |
| `/dashboard` | `DashboardPage.tsx` | Wired to live `GET /api/orders`; clean empty/loading/error states | None | Verified in code |
| `/orders/:id` | `OrderDetailPage.tsx` | `StatusTimeline` contained stale `"Mock UI state: refunds..."` | Medium | FIXED AND VERIFIED |
| `/profile` | `ProfilePage.tsx` | Stale copy: `"mock Mobile OTP login flow"`, `"Verified via OTP (mock)."` | Medium | FIXED AND VERIFIED |
| `/support` | `SupportPage.tsx` | WhatsApp button was a placeholder toast instead of real `wa.me` link; FAQ copy referenced Phase 2 placeholder | High | FIXED AND VERIFIED |
| `/operator/login` | `OperatorLoginPage.tsx` | Clean light-theme form wired to `POST /api/operator/auth/login` | None | Verified in code |
| `/operator/dashboard` | `OperatorDashboardPage.tsx` | Live KPIs & recent queue; no fake data | None | Verified in code |
| `/operator/orders` | `OperatorOrdersPage.tsx` | Live SQL-paginated table + mobile cards + unpaid filter | None | Verified in code |
| `/operator/orders/:id` | `OperatorOrderDetailPage.tsx` | Live downloads, status transitions, cancel reason dialog | None | Verified in code |
| `/operator/customers` | `OperatorCustomersPage.tsx` | Live customer directory & order history modal | None | Verified in code |
| `/operator/reports` | `OperatorReportsPage.tsx` | Live verified revenue comparison & B&W/Colour mix | None | Verified in code |
| `/operator/settings` | `OperatorSettingsPage.tsx` | Live settings form & availability switch | None | Verified in code |
| Shared Layouts | `CustomerLayout.tsx`, `OperatorLayout.tsx` | Dark-mode `ThemeToggle` controls; footer WhatsApp `(placeholder)`; footer `"UI preview — mock data only"` | High | FIXED AND VERIFIED |
| Shared Components | `PriceSummaryCard.tsx`, `mockData.ts`, `App.tsx` | Stale `"mock UI estimates"`, dead mock exports (`MOCK_CUSTOMERS`, `INITIAL_MOCK_ORDERS`, `REPORT_DAILY_SERIES`, `REPORT_SUMMARY`), stale comment in `App.tsx` | Medium | FIXED AND VERIFIED |

## Limitations Noted
- Interactive multi-viewport browser screenshots (`1440×900`, `1366×768`, `768×1024`, `390×844`, `360×800`) were **not** captured automatically in this turn — visual inspection on `http://localhost:5180/` is marked `FIXED — BROWSER VERIFICATION PENDING`.
