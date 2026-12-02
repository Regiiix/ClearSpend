---
name: clearspend-hci-a11y
description: >-
  Use this skill when designing, implementing, or auditing UI/UX in ClearSpend
  to satisfy its Human-Computer Interaction (HCI) laws—Hick's Law, Fitts's Law,
  Visibility of System Status, Error Prevention & Recovery, and Cognitive Load
  Reduction—and WCAG 2.1 AA accessibility compliance.
---

# ClearSpend HCI & WCAG 2.1 AA Guide

Apply these rules whenever adding or auditing ClearSpend views, controls, and interactions.

## 1. Core HCI Principles

- **Hick's Law (Minimize Decision Time)**: Keep the `/` Dashboard focused on critical health indicators (Net Balance, Money In, Money Out, Trajectory/Earnings, Wallet, Transfers, Category Spending). Route detailed filtering/sorting to `/transactions`, spending caps to `/budget`, and preferences/import-export to `/settings`.
- **Fitts's Law (Target Size & Reachability)**:
  - Apply `.touch-target` (`min-height: 44px; min-width: 44px`) to every button, link, tab, and form input.
  - Keep primary mobile actions in the bottom thumb zone (`BottomNav`) and use oversized, numeric-keypad-friendly amount inputs.
- **Visibility of System Status**:
  - Emit immediate `useToast().showToast(...)` notifications on create, update, delete, filter, and error events.
  - Provide contextual empty states with a single clear call to action (e.g., "No expenses recorded yet" + add button).
  - Announce dynamic status banners and chart summaries with `role="status"` / `aria-live="polite"`.
- **Error Prevention & Recovery**: Validate forms inline with React Hook Form + Zod before submission, require `useConfirmation().confirmAction(...)` for destructive/irreversible actions, and attach a 6-second `undoAction` toast for reversible deletes.
- **Cognitive Load Reduction**: Use plain-language labels ("Money In", "Money Out", "Net Balance", "Budget Cap") paired with `CategoryIcon` visual anchors.

## 2. WCAG 2.1 AA Standards

- **Contrast**: Maintain at least 4.5:1 contrast for normal text and 3:1 for large text/UI boundaries across both light (`#ECEAE3`/`#FFFFFF`) and `.dark` (`#181B19`/`#222624`) themes.
- **Landmarks & Skip Link**: Preserve the `#main-content` skip link in `AppShell`, use `<header>`, `<nav aria-label="...">`, `<main id="main-content" tabIndex={-1}>`, `<section>`, and `<article>`, and set `aria-current="page"` on active navigation links.
- **Keyboard & Focus**:
  - Every interactive element must be reachable via `Tab` and operable via `Enter`/`Space` (and `Escape` for flyouts/dialogs).
  - Preserve `:focus-visible` outlines (`2px solid var(--ring)`) and `focus-visible:ring-2` classes; never remove focus rings without an equivalent visible replacement.
  - Use native `<button type="button">` rather than clickable `<div>` elements; mark decorative icons with `aria-hidden="true"` and give icon-only buttons descriptive `aria-label` attributes.
- **Color-Blind Safe Feedback**: Never communicate status by color alone. Pair green/amber/rose states with a status icon (`CheckCircle`, `AlertTriangle`, `AlertCircle`) and explicit text (`"On Track"`, `"Nearing Limit"`, `"Over Budget"`).

## Reference

- Complete audit checklist, known anti-patterns, and Testing Library verification guidance: [hci-wcag-checklist.md](./references/hci-wcag-checklist.md).

## Verification

1. Tab through the affected view using only the keyboard (`Tab`, `Shift+Tab`, `Enter`, `Space`, `Escape`) to confirm logical focus order, visible focus rings, and zero focus traps.
2. Verify all interactive controls expose semantic roles and accessible names via Vitest + `@testing-library/react` (`getByRole`, `getByLabelText`) and run `npm test`.
3. Check color contrast and status labels in both light and dark modes.
