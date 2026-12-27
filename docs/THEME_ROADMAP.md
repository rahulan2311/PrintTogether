# PrintTogether — Future Theme Roadmap (Light / Dark / System)

> **Status:** Planned enhancement — **do not implement** during core backend phases.

The approved Minimal Premium Glassmorphism UI (`frontend/`) is currently light-first (`#F4F5FA` ambient canvas, `#6575E8` primary, `#A9A0F5` lavender secondary).

When dark mode is scheduled after the core backend is stable, implement **Light / Dark / System** switching using centralized CSS custom properties so individual components do **not** need to be rebuilt:

1. **Semantic CSS Variables in `frontend/src/index.css`:**
   - `--pt-bg`, `--pt-ambient-1`, `--pt-ambient-2`, `--pt-surface`, `--pt-surface-strong`
   - `--pt-border`, `--pt-text`, `--pt-text-muted`
   - `--pt-accent` (`#6575E8`), `--pt-accent-hover` (`#5060D6`), `--pt-lavender` (`#A9A0F5`)
   - Override variables under `[data-theme="dark"]` (and `@media (prefers-color-scheme: dark)` for `system`).

2. **Glass Surface Adaptation:**
   - Light mode: `rgba(255, 255, 255, 0.72)` with `rgba(255, 255, 255, 0.78)` borders.
   - Dark mode: `rgba(24, 28, 46, 0.72)` with `rgba(255, 255, 255, 0.12)` borders and deep navy-slate ambient backdrop (`#0F1221`).

3. **Persistence & Toggle:**
   - Store preference (`light` | `dark` | `system`) in `localStorage`.
   - Apply before first paint in `index.html` to prevent flash of wrong theme.
   - Expose a clean selector in Profile and Operator Settings.
