# ClearSpend Dialog, Form & Recovery Patterns

Reference patterns modeled on `src/components/transactions/TransactionModal.tsx`, `src/context/ToastContext.tsx`, `src/context/ConfirmationContext.tsx`, and `tests/setup.ts`.

## 1. Native `<dialog>` Lifecycle & Dismissal

```tsx
useEffect(() => {
  if (isOpen) {
    if (dialogRef.current && !dialogRef.current.open) {
      dialogRef.current.showModal();
    }
    setTimeout(() => primaryInputRef.current?.focus(), 50);
  } else if (dialogRef.current?.open) {
    dialogRef.current.close();
  }
}, [isOpen]);

<dialog
  ref={dialogRef}
  onCancel={(e) => {
    e.preventDefault();
    handleDismiss();
  }}
  onClick={(e) => {
    if (e.target === dialogRef.current) handleDismiss();
  }}
  aria-labelledby="modal-title"
  className="fixed inset-0 m-auto z-50 w-[calc(100%-1.5rem)] sm:w-full sm:max-w-lg p-0 bg-transparent rounded-3xl shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm open:flex flex-col max-h-[92vh] overflow-hidden"
>
  {/* Inner card: bg-card text-card-foreground border border-border rounded-3xl */}
</dialog>
```

## 2. Zod Validation & Error Binding

```ts
const schema = z.object({
  type: z.enum(['expense', 'income']),
  amount: z
    .number({ invalid_type_error: 'Please enter a valid amount' })
    .positive('Amount must be greater than zero')
    .max(999999999, 'Amount is too large'),
  category: z.string().min(1, 'Please select a category'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Please enter a valid date (YYYY-MM-DD)'),
  note: z.string().max(200, 'Note cannot exceed 200 characters').optional(),
});
```

- Wire `aria-invalid={!!errors.amount}` and `aria-describedby={errors.amount ? 'tx-amount-error' : undefined}`.
- Render `<p id="tx-amount-error" role="alert" className="text-xs text-rose-500 font-medium mt-1.5">{errors.amount.message}</p>`.
- Pass `(onSubmit, onInvalid)` to `handleSubmit` so failed submits also surface a `showToast({ title: 'Validation Error', type: 'error', ... })`.

## 3. Undo Toast & Destructive Confirmation

```tsx
// Reversible delete -> Toast with Undo
showToast({
  title: 'Transaction Deleted',
  description: 'Removed record from your ledger.',
  type: 'info',
  duration: 6000,
  undoLabel: 'Undo',
  undoAction: () => undoLastDelete(),
});

// Irreversible or high-risk action -> ConfirmationContext
confirmAction({
  title: 'Discard Unsaved Changes?',
  description: 'You have entered details that have not been saved.',
  confirmLabel: 'Discard Changes',
  cancelLabel: 'Keep Editing',
  isDestructive: true,
  onConfirm: () => closeModal(),
});
```

## 4. Testing Notes (`tests/setup.ts`)

- `tests/setup.ts` already mocks `window.matchMedia` and polyfills `HTMLDialogElement.prototype.showModal` / `.close` by toggling the `open` attribute.
- Render forms inside `<ThemeProvider>`, `<ToastProvider>`, `<ConfirmationProvider>`, and `<FinanceProvider>` (or inspect existing tests in `tests/integration/` for exact wrapper helpers).
