# PrintTogether V1 — Theme Implementation (Stage J)

## J1. Colour Printing Contrast Fix
- **Root cause:** In [HomePage.tsx](../frontend/src/pages/customer/HomePage.tsx), `<Card>` applies `.glass` (`background: rgba(255,255,255,0.72)`) outside Tailwind `@layer`, overriding the gradient utility classes so white text rendered on a light glass card.
- **Fix:** Added `.card-colour-accent` in [index.css](../frontend/src/index.css) with an explicit high-contrast indigo-lavender gradient (`#4b5cd6` → `#6f63e8`), crisp white text/icons/badges, and a solid white **Print in Colour** button with `#3D4BB8` text and visible focus ring. Layout unchanged.

## J2. Light / Dark / System Theme
- **Tokens:** Centralized CSS variables in [index.css](../frontend/src/index.css) under `:root, [data-theme="light"]` and `[data-theme="dark"]` (deep navy `#0d1120` canvas, charcoal glass surfaces, lavender/blue accents, crisp `#eef1fb` primary & `#a6b0ca` muted text).
- **State:** [ThemeContext.tsx](../frontend/src/context/ThemeContext.tsx) persists only the UI preference (`printtogether-theme`: `light` | `dark` | `system`) and tracks `prefers-color-scheme: dark` in `system` mode.
- **Controls:** [ThemeToggle.tsx](../frontend/src/components/ui/ThemeToggle.tsx) placed in both `CustomerLayout` and `OperatorLayout` headers.
- **Tests:** [theme.test.ts](../frontend/src/lib/theme.test.ts) verifies valid modes, system resolution, and cycling.
