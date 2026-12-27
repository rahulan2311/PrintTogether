# PrintTogether — UI Fixes Report

## Dark Mode Removal
- Deleted `frontend/src/context/ThemeContext.tsx`
- Deleted `frontend/src/components/ui/ThemeToggle.tsx`
- Deleted `frontend/src/lib/theme.ts` and `frontend/src/lib/theme.test.ts`
- Removed `<ThemeProvider>` wrapper from `frontend/src/main.tsx`
- Removed `<ThemeToggle />` from `CustomerLayout.tsx` and `OperatorLayout.tsx`
- Removed `src/lib/theme.test.ts` from `frontend/package.json` `"test"` script
- Removed all `[data-theme="dark"]` rules and dark overrides from `frontend/src/index.css`

## Light Theme CSS Refinement
- Consolidated clean `:root` design tokens (`color-scheme: light`, `--pt-canvas`, `--pt-ink`, `--pt-muted`, `--pt-surface`, `--pt-border`, `--pt-accent`, `--pt-accent-hover`).
- Added global `:focus-visible` ring for accessible keyboard navigation.
- Preserved selective frosted glass utilities (`.glass`, `.glass-strong`, `.glass-nav`) with higher opacity for better text readability on forms and tables.
- Retained `.card-colour-accent` high-contrast gradient (`#4b5cd6` → `#6f63e8`) overriding `.glass` on the Landing page **Colour Printing** card.

## Stale Mock Copy & Dead Code Removed
- `CustomerLayout.tsx`: replaced WhatsApp `(placeholder)` with live `https://wa.me/...` link; replaced footer `"UI preview — mock data only"` with accurate pickup/hours text.
- `SupportPage.tsx`: replaced placeholder WhatsApp toast button with real `https://wa.me/...` link and `tel:` call link.
- `LoginPage.tsx`: removed `"UI-only mock authentication"` and `"(simulated in Phase 2.5)"` with honest wording noting DLT approval requirement.
- `VerifyOtpPage.tsx`: removed `"Mock tip: enter 123456..."`.
- `ProfilePage.tsx`: removed `"mock Mobile OTP login flow"` and `"Verified via OTP (mock)."`.
- `PriceSummaryCard.tsx`: replaced `"mock UI estimates"` with `"Exact page counts are verified by the server on upload."`.
- `StatusTimeline.tsx`: removed `"Mock UI state:"` prefix on refund guidance.
- `App.tsx`: updated stale route-guard comment.
- `mockData.ts`: removed dead `MOCK_CUSTOMERS`, `INITIAL_MOCK_ORDERS`, `REPORT_DAILY_SERIES`, and `REPORT_SUMMARY` exports; cleared mock private pickup address/instructions defaults; updated FAQ copy.

## Backend Safety
- Zero backend files, migrations, API contracts, pricing logic, or secrets were modified.
