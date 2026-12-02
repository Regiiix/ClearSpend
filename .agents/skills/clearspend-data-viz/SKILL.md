---
name: clearspend-data-viz
description: >-
  Use this skill when building, modifying, or auditing ClearSpend charts, gauges,
  balance trajectory cards, spending breakdowns, and budget progress bars with
  Recharts, accessible data-table toggles, and Privacy Shield support.
---

# ClearSpend Data Visualization Guide

Follow these rules whenever creating or updating financial visualizations in ClearSpend.

## 1. Mandatory Accessible Alternatives

- **Dual-Mode Chart + Data Table Toggle**: Every analytical chart must expose a view switcher (`role="group"`, `aria-pressed`) allowing users to toggle between the visual chart and a semantic `<table>` (`<caption className="sr-only">`, `<thead>`, `<th scope="col">`, `<tbody>`), matching `src/components/dashboard/SpendingChart.tsx`.
- **Screen Reader Summary**: Include a visually hidden live trend summary (`<p className="sr-only" aria-live="polite">`) stating totals, top categories, or empty-period status.
- **ARIA Progress Bars**: Budget progress visuals (`src/components/budget/BudgetProgressBar.tsx`) must include `role="progressbar"`, `aria-valuenow`, `aria-valuemin={0}`, `aria-valuemax={100}`, and descriptive `aria-valuetext`.

## 2. Next.js 14 SSR & Recharts Safety

- **Client Mount Guard**: Recharts depends on browser measurement APIs and can trigger hydration warnings or zero-size flashes in Next.js App Router. Track `const [isMounted, setIsMounted] = useState(false)` via `useEffect` and render a fixed-height placeholder matching the chart container until mounted.
- **Explicit Container Sizing**: Wrap `ResponsiveContainer` inside a container with an explicit height (e.g., `h-36`, `min-h-[280px]`) or pass explicit dimensions (`width={280} height={280}`) to prevent layout shift.

## 3. Privacy Shield, Formatting & Edge Cases

- **Mask Sensitive Figures**: Always check `isPrivacyMode` from `useFinance()` across center callouts, Recharts `<Tooltip content={...} />`, stat pills, and data table cells—render `` `${currency.symbol}••••••` `` when enabled.
- **Division-by-Zero & Overflow Guards**:
  - Guard `limitAmount <= 0` before computing percentages (`limitAmount > 0 ? Math.round((currentSpent / limitAmount) * 100) : 0`).
  - Cap visual bar width with `Math.min(percentage, 100)` so over-budget bars never overflow their track.
- **Empty States**: When `spendingByCategory.length === 0` or `totalExpense <= 0`, render a centered empty state with an icon and plain-language guidance instead of an empty SVG canvas.

## 4. Color-Blind Safety & Sage Aesthetic

- **Threshold Semantics**: For budget gauges and bars, pair `< 75%` (`#226E3F` / emerald), `75%–100%` (amber), and `> 100%` (`#B83838` / rose) with both a Lucide status icon and explicit text (`"On Track"`, `"Nearing Limit"`, `"Over by ..."`).
- **Palette & Interactive Sync**: Pull category colors from `CATEGORIES` (`src/lib/constants.ts`) via `getCategoryDetails`, style tooltips with `bg-card/95 backdrop-blur-md border border-border rounded-2xl shadow-xl`, and sync hover/focus highlights between chart slices and legend/category items.

## Reference

- Implementation templates for SSR guards, tooltips, semantic tables, and progress bars: [recharts-patterns.md](./references/recharts-patterns.md).

## Verification

1. Test with empty data (`0` expenses), single-category data, and over-budget (`> 100%`) records.
2. Toggle between **Chart** and **Data Table** views and verify keyboard navigation (`Tab`, `Enter`/`Space`) on interactive rows/cards.
3. Toggle **Privacy Shield** (`isPrivacyMode`) and **Light/Dark mode** to confirm complete masking and readable tooltip/label contrast.
4. Run `npm test` to confirm all unit and integration tests pass.
