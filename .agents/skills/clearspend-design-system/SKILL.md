---
name: clearspend-design-system
description: >-
  Use this skill when creating, styling, theming, or reviewing ClearSpend pages
  and UI components to ensure alignment with the Minimalist Sage Stone palette,
  warm charcoal dark mode, floating capsule dock layout, plain-language copy,
  and Privacy Shield balance masking.
---

# ClearSpend Design System

Follow these conventions when building or updating ClearSpend interfaces so every screen stays cohesive across light and dark modes.

## 1. Color & Theme Tokens

- **Use CSS variables and Tailwind theme tokens** defined in `src/app/globals.css` and `tailwind.config.js` (`bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `bg-secondary`, `border-border`).
- **Preserve the Minimalist Sage Stone identity**:
  - Light canvas (`--background`): `#ECEAE3` (warm stone), cards `#FFFFFF`, primary forest sage `#315446` (hover `#264338`), active ink `#1B2321`.
  - Dark canvas (`--background` under `.dark`): `#181B19` (deep warm charcoal), cards `#222624`, primary `#4C7B68` (hover `#5E947F`). **Never use pure `#000000`** for dark surfaces—warm dark grays prevent harsh contrast and eye strain.
- **Semantic financial colors**:
  - Positive / Money In: `--income-surface` (`#DDF2E4` / `#1E3326`) and `--income-text` (`#226E3F` / `#7CE0A1`).
  - Negative / Money Out: `--expense-surface` (`#FCE6E6` / `#381E22`) and `--expense-text` (`#B83838` / `#F3989B`).
- **Category identity**: Resolve category icons and colors via `getCategoryDetails(name)` (`src/lib/utils.ts`) and `<CategoryIcon />` (`src/components/ui/CategoryIcon.tsx`) rather than hardcoding colors.

## 2. Surface Geometry & Shell Layout

- **Rounded soft-card hierarchy**:
  - Primary cards and dialogs: `rounded-3xl` with `shadow-soft-card` and subtle `border border-black/5 dark:border-white/5`.
  - Inner controls, inputs, and action pills: `rounded-2xl` or `rounded-xl`; floating docks and search/action pills use `rounded-full` with `shadow-dock`.
- **Responsive shell (`src/components/layout/AppShell.tsx`)**:
  - Desktop (`md+`): Fixed-width floating vertical capsule `Sidebar` (`w-20`, `rounded-3xl`, `shadow-dock`).
  - Mobile (`< md`): Floating bottom capsule `BottomNav` respecting `pb-[env(safe-area-inset-bottom,0px)]`; keep `pb-24 md:pb-8` on `<main>` so content never hides under the dock.
  - Top bar (`TopHeader`): Brand sunburst logo (`BrandLogo`), personalized greeting, pill search with quick suggestions, quick-add trigger, notification popover, Privacy Shield toggle, and theme toggle.

## 3. Currency, Numeric Alignment & Privacy Shield

- **Format amounts with `formatCurrency(amount, currency.symbol, decimals)`** (`src/lib/utils.ts`, default symbol `₱` from `CURRENCIES` in `src/lib/constants.ts`).
- **Use `tabular-nums`** on monetary columns, stat readouts, and table cells so digits align vertically.
- **Respect Privacy Shield everywhere**: Read `isPrivacyMode` from `useFinance()` and mask every monetary readout (balances, totals, category rows, chart callouts, tooltips) as `` `${currency.symbol}••••••` `` when active.

## 4. Plain-Language Copy

- Replace accounting jargon with plain language: **"Money In"** (income), **"Money Out"** (expense), **"Net Balance"**, **"Budget Cap"**, **"Remaining"**.

## Reference

- Full token hex table, Tailwind extensions, all 16 categories, and core layout/context exports: [tokens-and-components.md](./references/tokens-and-components.md).

## Verification

1. Inspect rendered classes to confirm no `#000000` dark surfaces and all new surfaces define `dark:` or CSS-variable tokens.
2. Toggle light/dark mode and Privacy Shield (`isPrivacyMode`) on affected views to confirm legibility and complete masking.
3. Run `npm test` and `npm run build` in the project root to verify compilation and tests pass.
