---
name: clearspend-forms-modals
description: >-
  Use this skill when building, editing, or testing ClearSpend forms, native
  HTML <dialog> modals, mobile bottom sheets, Zod validation schemas, toast
  notifications with undo recovery, or destructive confirmation dialogs.
---

# ClearSpend Forms & Modals Guide

Follow these patterns for all data-entry forms, dialogs, and user recovery flows in ClearSpend.

## 1. Native `<dialog>` Modals

- **Use native `<dialog>` elements** with `dialogRef.current.showModal()` / `.close()`, leveraging the global `dialog:modal` and `dialog::backdrop` scroll-containment rules in `src/app/globals.css`.
- **Handle all dismissal paths**:
  - Intercept `onCancel={(e) => { e.preventDefault(); handleDismiss(); }}` for `Escape`.
  - Check `if (e.target === dialogRef.current)` in `onClick` for backdrop light-dismiss.
  - Guard unsaved edits: if `isDirty` is true, confirm via `confirmAction(...)` before discarding.
- **Focus management**:
  - For entry forms (`TransactionModal`), auto-focus the primary amount input on open.
  - For destructive confirmation dialogs (`ConfirmationContext`), focus the safe **Cancel** button by default.
- **Accessible dialog attributes**: Set `aria-labelledby` (and `aria-describedby` for confirmations), and use `.touch-target` on close (`X`) and action buttons.

## 2. Frictionless Entry (Fitts's Law)

- **Segmented Flow Control**: Use `role="radiogroup"` with `role="radio"` and `aria-checked` for Expense ("Money Out") vs. Income ("Money In"), defaulting to `'expense'` on new entries.
- **Oversized Numeric Input**: Pair a fixed `currency.symbol` prefix with `type="number"`, `step="0.01"`, `min="0.01"`, `inputMode="decimal"`, and large typography (`text-3xl sm:text-4xl font-black`).
- **Category & Date Defaults**: Filter `CATEGORIES` by selected transaction type, show quick-pick category buttons + a full `<select>` with explicit `<label htmlFor>`, default `date` to today (`YYYY-MM-DD`), and end with a full-width primary submit button.

## 3. Error Prevention & Recovery

- **React Hook Form + Zod**: Use `zodResolver` from `@hookform/resolvers/zod` with strict rules (positive amount, sensible upper bound, ISO date format, note length cap).
- **Accessible Validation**: Bind `aria-invalid={!!errors.field}`, `aria-describedby`, and `role="alert"` on inline errors, plus an `onInvalid` toast summary.
- **Toast & Undo Recovery**: Trigger `useToast().showToast(...)` on mutations; attach `undoAction` (with default 5–6s window) for reversible deletes (e.g., deleting a transaction) and require `useConfirmation().confirmAction(...)` (`isDestructive: true`) before irreversible deletes or resets.

## Reference

- Native `<dialog>` lifecycle, Zod schema template, Toast/Confirmation hooks, and Vitest polyfill notes: [dialog-form-patterns.md](./references/dialog-form-patterns.md).

## Verification

1. Add or update integration tests in `tests/integration/` using Vitest + `@testing-library/react` (leveraging the `HTMLDialogElement.prototype.showModal`/`close` polyfill in `tests/setup.ts`).
2. Cover invalid input rejection, valid submission, `Escape`/backdrop dismissal (including dirty-form guard), and toast/undo or confirmation behavior.
3. Run `npm test` to confirm all tests pass.
