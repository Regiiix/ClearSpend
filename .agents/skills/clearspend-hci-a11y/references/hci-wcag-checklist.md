# ClearSpend HCI & WCAG 2.1 AA Audit Checklist

Use this checklist when reviewing existing components or validating new features.

## 1. HCI Compliance Checks

| Principle | What to Verify |
| :--- | :--- |
| **Hick's Law** | Dashboard cards stay concise; bulk tables, deep filters, and settings remain on `/transactions`, `/budget`, and `/settings`. |
| **Fitts's Law** | All buttons, icon triggers, inputs, and list actions use `.touch-target` (`>= 44x44px`); primary mobile CTA sits in `BottomNav`. |
| **System Status** | Mutations trigger `showToast`; empty states explain why data is absent and offer an immediate action; live calculations update synchronously. |
| **Error Prevention** | Forms block invalid/negative amounts via Zod; unsaved dirty modals prompt before discarding; destructive deletes confirm or offer 6s Undo. |
| **Cognitive Load** | Plain language ("Money In", "Money Out", "Net Balance", "Budget Cap", "Remaining"); consistent `CategoryIcon` badges. |

## 2. WCAG 2.1 AA Checks

- **Semantic Elements**:
  - `<button type="button">` for actions (never bare clickable `<div>`s; never omit `type="button"` inside forms).
  - `<a href>` / Next.js `<Link>` for navigation with `aria-current="page"` when active.
  - `<label htmlFor="...">` explicitly wired to every `<input>` and `<select>`.
- **ARIA & Screen Readers**:
  - Icon-only buttons have concise `aria-label` (e.g., `aria-label="Close dialog"`).
  - Decorative Lucide icons and color dots carry `aria-hidden="true"`.
  - Expandable sections and popovers declare `aria-expanded={isOpen}`.
  - Progress indicators use `role="progressbar"`, `aria-valuenow`, `aria-valuemin={0}`, `aria-valuemax={100}`, and descriptive `aria-valuetext`.
  - Charts pair with an `<p className="sr-only" aria-live="polite">` summary and a semantic `<table>` (`<caption className="sr-only">`, `<th scope="col">`).
- **Keyboard & Motion**:
  - Popovers (`TopHeader` search/notifications) and `<dialog>` modals close cleanly on `Escape`.
  - Focus returns or moves sensibly on dialog open (primary input in `TransactionModal`; safe `Cancel` button in `ConfirmationContext`).

## 3. Known Anti-Patterns to Avoid

1. **Clickable `<div>` with `role="button"`**: Prefer a real `<button type="button" className="w-full text-left ...">` so native keyboard activation, form isolation, and focus behavior work automatically.
2. **Inline HTML via `dangerouslySetInnerHTML`**: Render plain JSX text/Unicode (e.g., `&bull;` directly in JSX or `•`) instead of `dangerouslySetInnerHTML` for status labels.
3. **Unlabeled `<svg>` or icon-only triggers**: Always set `aria-hidden="true"` on decorative SVGs and `aria-label` on icon-only buttons.
4. **Status conveyed by color only**: Always include text (`"On Track"`, `"Nearing Limit"`, `"Over Budget"`) + icon alongside green/amber/red styling.

## 4. Accessible Testing Patterns (`@testing-library/react`)

- Query elements by accessibility tree first: `screen.getByRole('button', { name: /save record/i })`, `screen.getByLabelText(/amount/i)`, `screen.getByRole('progressbar')`, `screen.getByRole('status')`.
- Assert error states via `aria-invalid="true"` and `screen.getByRole('alert')`.
- Test keyboard interactions with `@testing-library/user-event` (`user.tab()`, `user.keyboard('{Escape}')`).
