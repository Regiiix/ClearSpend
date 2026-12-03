'use client';

import React, { useEffect, useRef } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  X,
  ArrowDownRight,
  ArrowUpRight,
  ArrowLeftRight,
  Calendar,
  Tag,
  FileText,
  Check,
  Trash2,
  Wallet,
} from 'lucide-react';
import { useFinance } from '@/context/FinanceContext';
import { useToast } from '@/context/ToastContext';
import { useConfirmation } from '@/context/ConfirmationContext';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { cn, formatCurrency } from '@/lib/utils';

const transactionSchema = z.object({
  type: z.enum(['expense', 'income', 'transfer']),
  amount: z
    .number({ invalid_type_error: 'Please enter a valid amount' })
    .positive('Amount must be greater than zero')
    .max(999999999, 'Amount is too large'),
  category: z.string().min(1, 'Please select a category'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Please enter a valid date (YYYY-MM-DD)'),
  note: z.string().max(200, 'Note cannot exceed 200 characters').optional(),
  accountId: z.string().optional(),
  toAccountId: z.string().optional(),
});

type FormValues = z.infer<typeof transactionSchema>;

export function TransactionModal() {
  const {
    isAddModalOpen,
    closeAddModal,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    addTransfer,
    editingTransaction,
    currency,
    accounts,
    allCategories,
  } = useFinance();

  const { showToast } = useToast();
  const { confirmAction } = useConfirmation();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const amountInputRef = useRef<HTMLInputElement | null>(null);

  const getTodayISO = () => new Date().toISOString().split('T')[0];

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      type: 'expense',
      amount: undefined,
      category: 'Groceries',
      date: getTodayISO(),
      note: '',
      accountId: accounts[0]?.id || '',
      toAccountId: accounts[1]?.id || accounts[0]?.id || '',
    },
  });

  const selectedType = watch('type');
  const selectedCategory = watch('category');

  const availableCategories =
    selectedType === 'transfer'
      ? []
      : allCategories.filter((c) => c.type === selectedType || c.type === 'both');

  useEffect(() => {
    if (isAddModalOpen) {
      if (editingTransaction) {
        reset({
          type: editingTransaction.type,
          amount: editingTransaction.amount,
          category: editingTransaction.category,
          date: editingTransaction.date,
          note: editingTransaction.note || '',
          accountId: editingTransaction.accountId || accounts[0]?.id || '',
          toAccountId: editingTransaction.toAccountId || accounts[1]?.id || '',
        });
      } else {
        reset({
          type: 'expense',
          amount: undefined,
          category: 'Groceries',
          date: getTodayISO(),
          note: '',
          accountId: accounts[0]?.id || '',
          toAccountId: accounts[1]?.id || accounts[0]?.id || '',
        });
      }

      if (dialogRef.current && !dialogRef.current.open) {
        dialogRef.current.showModal();
      }

      setTimeout(() => {
        amountInputRef.current?.focus();
      }, 50);
    } else if (dialogRef.current?.open) {
      dialogRef.current.close();
    }
  }, [isAddModalOpen, editingTransaction, accounts, reset]);

  const handleTypeChange = (newType: 'expense' | 'income' | 'transfer') => {
    setValue('type', newType);
    if (newType === 'transfer') {
      setValue('category', 'Account Transfer');
      return;
    }
    const validCats = allCategories.filter((c) => c.type === newType || c.type === 'both');
    if (!validCats.some((c) => c.name === selectedCategory)) {
      setValue('category', validCats[0]?.name || '');
    }
  };

  const handleDismiss = () => {
    if (isDirty) {
      confirmAction({
        title: 'Discard Unsaved Changes?',
        description:
          'You have entered transaction details that have not been saved. Are you sure you want to discard them?',
        confirmLabel: 'Discard Changes',
        cancelLabel: 'Keep Editing',
        isDestructive: true,
        onConfirm: () => closeAddModal(),
      });
    } else {
      closeAddModal();
    }
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (e.target === dialogRef.current) {
      handleDismiss();
    }
  };

  const onSubmit = (data: FormValues) => {
    if (data.type === 'transfer' && !editingTransaction) {
      if (!data.accountId || !data.toAccountId || data.accountId === data.toAccountId) {
        showToast({
          title: 'Validation Error',
          description: 'Please choose two different accounts for a transfer.',
          type: 'error',
        });
        return;
      }
      addTransfer({
        fromAccountId: data.accountId,
        toAccountId: data.toAccountId,
        amount: Number(data.amount),
        date: data.date,
        note: data.note,
      });
      closeAddModal();
      return;
    }

    if (editingTransaction) {
      updateTransaction(editingTransaction.id, {
        type: data.type,
        amount: Number(data.amount),
        category: data.type === 'transfer' ? 'Account Transfer' : data.category,
        date: data.date,
        note: data.note?.trim() || undefined,
        accountId: data.accountId || undefined,
        toAccountId: data.type === 'transfer' ? data.toAccountId || undefined : undefined,
      });
    } else {
      addTransaction({
        type: data.type,
        amount: Number(data.amount),
        category: data.category,
        date: data.date,
        note: data.note?.trim() || undefined,
        accountId: data.accountId || undefined,
      });
    }
    closeAddModal();
  };

  const onInvalid = (formErrors: any) => {
    const errorMsg =
      formErrors.amount?.message ||
      formErrors.category?.message ||
      formErrors.date?.message ||
      'Please check the required fields and enter a valid positive amount.';
    showToast({
      title: 'Validation Error',
      description: String(errorMsg),
      type: 'error',
    });
  };

  const handleDeleteInModal = () => {
    if (!editingTransaction) return;
    confirmAction({
      title: 'Delete Transaction Record?',
      description: `Are you sure you want to remove this ${editingTransaction.type} record of ${formatCurrency(
        editingTransaction.amount,
        currency.symbol
      )} for ${editingTransaction.category}? You can undo this immediately after deleting.`,
      confirmLabel: 'Delete Record',
      cancelLabel: 'Keep Record',
      isDestructive: true,
      onConfirm: () => {
        deleteTransaction(editingTransaction.id);
        closeAddModal();
      },
    });
  };

  if (!isAddModalOpen) return null;

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        handleDismiss();
      }}
      onClick={handleBackdropClick}
      aria-labelledby="transaction-modal-title"
      className="fixed inset-0 mt-auto mb-0 sm:m-auto z-50 w-full sm:max-w-lg p-0 bg-transparent rounded-t-3xl sm:rounded-3xl shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm open:flex flex-col max-h-[92vh] overflow-hidden"
    >
      <div className="w-full bg-card text-card-foreground border border-border rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-border bg-secondary/30">
          <div>
            <h2 id="transaction-modal-title" className="text-base sm:text-lg font-bold tracking-tight">
              {editingTransaction ? 'Edit Transaction' : 'Record Transaction'}
            </h2>
            <p className="text-[11px] sm:text-xs text-muted-foreground">
              {editingTransaction
                ? 'Update transaction amount, category or note'
                : 'Frictionless entry for income, expense, or transfer'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary focus-visible:ring-2 focus-visible:ring-primary touch-target flex items-center justify-center"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="p-4 sm:p-6 space-y-4 sm:space-y-5 overflow-y-auto max-h-[75vh]">
          {/* 1. Segmented Control (Expense / Income / Transfer) */}
          <div>
            <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Transaction Flow
            </label>
            <div
              role="radiogroup"
              aria-label="Transaction Type"
              className={`grid ${accounts.length >= 2 ? 'grid-cols-3' : 'grid-cols-2'} gap-1.5 p-1 bg-secondary rounded-2xl`}
            >
              <button
                type="button"
                role="radio"
                aria-checked={selectedType === 'expense'}
                onClick={() => handleTypeChange('expense')}
                className={cn(
                  'flex items-center justify-center gap-1 py-2.5 px-2 rounded-xl font-bold text-xs transition-all touch-target focus-visible:ring-2 focus-visible:ring-rose-500',
                  selectedType === 'expense'
                    ? 'bg-[#B83838] text-white shadow-md'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <ArrowDownRight className="w-3.5 h-3.5 stroke-[2.5] shrink-0" aria-hidden="true" />
                <span className="truncate">Money Out</span>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={selectedType === 'income'}
                onClick={() => handleTypeChange('income')}
                className={cn(
                  'flex items-center justify-center gap-1 py-2.5 px-2 rounded-xl font-bold text-xs transition-all touch-target focus-visible:ring-2 focus-visible:ring-emerald-500',
                  selectedType === 'income'
                    ? 'bg-[#226E3F] text-white shadow-md'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.5] shrink-0" aria-hidden="true" />
                <span className="truncate">Money In</span>
              </button>

              {accounts.length >= 2 && (
                <button
                  type="button"
                  role="radio"
                  aria-checked={selectedType === 'transfer'}
                  onClick={() => handleTypeChange('transfer')}
                  className={cn(
                    'flex items-center justify-center gap-1 py-2.5 px-2 rounded-xl font-bold text-xs transition-all touch-target focus-visible:ring-2 focus-visible:ring-primary',
                    selectedType === 'transfer'
                      ? 'bg-[#315446] text-white shadow-md'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <ArrowLeftRight className="w-3.5 h-3.5 stroke-[2.5] shrink-0" aria-hidden="true" />
                  <span className="truncate">Transfer</span>
                </button>
              )}
            </div>
          </div>

          {/* 2. Numeric Keypad-Friendly Oversized Input for Amount */}
          <div>
            <label
              htmlFor="tx-amount"
              className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5"
            >
              Amount ({currency.code})
            </label>
            <div className="flex items-center gap-3 rounded-2xl border border-input bg-background/60 focus-within:bg-background focus-within:ring-2 focus-within:ring-primary focus-within:border-transparent transition-all px-4 py-1.5">
              <span className="text-2xl sm:text-3xl font-black text-muted-foreground select-none shrink-0 pointer-events-none">
                {currency.symbol}
              </span>
              <Controller
                name="amount"
                control={control}
                render={({ field }) => (
                  <input
                    {...field}
                    id="tx-amount"
                    ref={(e) => {
                      field.ref(e);
                      amountInputRef.current = e;
                    }}
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder="0.00"
                    inputMode="decimal"
                    value={field.value !== undefined ? field.value : ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      field.onChange(val === '' ? undefined : parseFloat(val));
                    }}
                    className="w-full py-2.5 text-3xl sm:text-4xl font-black bg-transparent text-foreground placeholder:text-muted-foreground/30 focus:outline-none tabular-nums"
                    aria-describedby={errors.amount ? 'tx-amount-error' : undefined}
                    aria-invalid={!!errors.amount}
                  />
                )}
              />
            </div>
            {errors.amount && (
              <p id="tx-amount-error" className="text-xs text-rose-500 font-medium mt-1.5" role="alert">
                {errors.amount.message}
              </p>
            )}
          </div>

          {/* Account Selector(s) */}
          {accounts.length > 0 && (
            selectedType === 'transfer' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="tx-from-account" className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                    From Account
                  </label>
                  <select
                    id="tx-from-account"
                    {...register('accountId')}
                    className="w-full px-3.5 py-2.5 bg-background border border-input rounded-2xl text-sm font-medium text-foreground focus-visible:ring-2 focus-visible:ring-primary focus:outline-none touch-target"
                  >
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="tx-to-account" className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                    To Account
                  </label>
                  <select
                    id="tx-to-account"
                    {...register('toAccountId')}
                    className="w-full px-3.5 py-2.5 bg-background border border-input rounded-2xl text-sm font-medium text-foreground focus-visible:ring-2 focus-visible:ring-primary focus:outline-none touch-target"
                  >
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ) : (
              <div>
                <label
                  htmlFor="tx-account"
                  className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 flex items-center gap-1.5"
                >
                  <Wallet className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Account</span>
                </label>
                <select
                  id="tx-account"
                  {...register('accountId')}
                  className="w-full px-4 py-2.5 bg-background border border-input rounded-2xl text-sm font-medium text-foreground focus-visible:ring-2 focus-visible:ring-primary focus:outline-none touch-target"
                >
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name}
                    </option>
                  ))}
                </select>
              </div>
            )
          )}

          {/* 3. Category Selector (hidden for transfers) */}
          {selectedType !== 'transfer' && (
            <div>
              <label
                htmlFor="tx-category"
                className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5"
              >
                <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Category</span>
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-3">
                {availableCategories.slice(0, 6).map((cat) => {
                  const isSelected = selectedCategory === cat.name;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setValue('category', cat.name, { shouldValidate: true })}
                      className={cn(
                        'flex items-center gap-2.5 p-2.5 rounded-2xl border text-left text-xs font-medium transition-all touch-target focus-visible:ring-2 focus-visible:ring-primary',
                        isSelected
                          ? 'border-primary bg-primary/10 text-primary font-bold shadow-sm'
                          : 'border-border bg-card hover:bg-secondary text-foreground'
                      )}
                    >
                      <div
                        className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                        style={{ backgroundColor: `${cat.color}20` }}
                      >
                        <CategoryIcon name={cat.icon} color={cat.color} className="w-4 h-4" />
                      </div>
                      <span className="truncate">{cat.name}</span>
                    </button>
                  );
                })}
              </div>

              <div className="relative">
                <select
                  id="tx-category"
                  {...register('category')}
                  className="w-full px-4 py-3 bg-background border border-input rounded-2xl text-sm font-medium text-foreground focus-visible:ring-2 focus-visible:ring-primary focus:outline-none touch-target"
                  aria-describedby={errors.category ? 'tx-category-error' : undefined}
                >
                  {availableCategories.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
              {errors.category && (
                <p id="tx-category-error" className="text-xs text-rose-500 font-medium mt-1.5" role="alert">
                  {errors.category.message}
                </p>
              )}
            </div>
          )}

          {/* 4. Date Picker */}
          <div>
            <label
              htmlFor="tx-date"
              className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 flex items-center gap-1.5"
            >
              <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Date</span>
            </label>
            <input
              id="tx-date"
              type="date"
              {...register('date')}
              className="w-full px-4 py-3 bg-background border border-input rounded-2xl text-sm font-medium text-foreground focus-visible:ring-2 focus-visible:ring-primary focus:outline-none touch-target"
              aria-describedby={errors.date ? 'tx-date-error' : undefined}
            />
            {errors.date && (
              <p id="tx-date-error" className="text-xs text-rose-500 font-medium mt-1.5" role="alert">
                {errors.date.message}
              </p>
            )}
          </div>

          {/* 5. Optional Note Field */}
          <div>
            <label
              htmlFor="tx-note"
              className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 flex items-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Note (Optional)</span>
            </label>
            <input
              id="tx-note"
              type="text"
              placeholder="e.g. Weekly farmer's market"
              {...register('note')}
              className="w-full px-4 py-3 bg-background border border-input rounded-2xl text-sm text-foreground placeholder:text-muted-foreground/50 focus-visible:ring-2 focus-visible:ring-primary focus:outline-none touch-target"
              maxLength={200}
            />
          </div>

          {/* 6. Primary Action */}
          <div className="pt-2">
            {editingTransaction ? (
              <div className="flex flex-col sm:flex-row items-center gap-3">
                <button
                  type="button"
                  onClick={handleDeleteInModal}
                  className="w-full sm:w-auto px-5 py-4 rounded-2xl border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-sm font-bold flex items-center justify-center gap-2 touch-target focus-visible:ring-2 focus-visible:ring-rose-500 transition-colors"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  <span>Delete Record</span>
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 w-full py-4 px-6 rounded-2xl bg-[#315446] hover:bg-[#264338] active:scale-[0.99] text-white font-bold text-base shadow-lg transition-all flex items-center justify-center gap-2 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 touch-target disabled:opacity-50"
                >
                  <Check className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
                  <span>Save Changes</span>
                </button>
              </div>
            ) : (
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 px-6 rounded-2xl bg-[#315446] hover:bg-[#264338] active:scale-[0.99] text-white font-bold text-base shadow-lg transition-all flex items-center justify-center gap-2 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 touch-target disabled:opacity-50"
              >
                <Check className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
                <span>Save Record</span>
              </button>
            )}
          </div>
        </form>
      </div>
    </dialog>
  );
}
