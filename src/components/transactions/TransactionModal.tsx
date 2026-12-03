'use client';

import React, { useEffect, useRef } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { X, ArrowDownRight, ArrowUpRight, Calendar, Tag, FileText, Check, Trash2 } from 'lucide-react';
import { useFinance } from '@/context/FinanceContext';
import { useToast } from '@/context/ToastContext';
import { useConfirmation } from '@/context/ConfirmationContext';
import { CATEGORIES } from '@/lib/constants';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { cn, formatCurrency } from '@/lib/utils';

const transactionSchema = z.object({
  type: z.enum(['expense', 'income']),
  amount: z
    .number({ invalid_type_error: 'Please enter a valid amount' })
    .positive('Amount must be greater than zero')
    .max(999999999, 'Amount is too large'),
  category: z.string().min(1, 'Please select a category'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Please enter a valid date (YYYY-MM-DD)'),
  note: z.string().max(200, 'Note cannot exceed 200 characters').optional(),
});

type FormValues = z.infer<typeof transactionSchema>;

export function TransactionModal() {
  const {
    isAddModalOpen,
    closeAddModal,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    editingTransaction,
    currency,
  } = useFinance();

  const { showToast } = useToast();
  const { confirmAction } = useConfirmation();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const amountInputRef = useRef<HTMLInputElement | null>(null);

  const getTodayISO = () => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  };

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
    },
  });

  const selectedType = watch('type');
  const selectedCategory = watch('category');

  // Filter categories by selected transaction type
  const availableCategories = CATEGORIES.filter(
    (c) => c.type === selectedType || c.type === 'both'
  );

  // Sync form values when editingTransaction changes or modal opens
  useEffect(() => {
    if (isAddModalOpen) {
      if (editingTransaction) {
        reset({
          type: editingTransaction.type,
          amount: editingTransaction.amount,
          category: editingTransaction.category,
          date: editingTransaction.date,
          note: editingTransaction.note || '',
        });
      } else {
        reset({
          type: 'expense',
          amount: undefined,
          category: 'Groceries',
          date: getTodayISO(),
          note: '',
        });
      }

      if (dialogRef.current && !dialogRef.current.open) {
        dialogRef.current.showModal();
      }

      // Auto focus on amount input for frictionless entry
      setTimeout(() => {
        amountInputRef.current?.focus();
      }, 50);
    } else {
      if (dialogRef.current && dialogRef.current.open) {
        dialogRef.current.close();
      }
    }
  }, [isAddModalOpen, editingTransaction, reset]);

  // When switching type (expense <-> income), auto-select first available category
  const handleTypeChange = (newType: 'expense' | 'income') => {
    setValue('type', newType);
    const validCats = CATEGORIES.filter((c) => c.type === newType || c.type === 'both');
    if (!validCats.some((c) => c.name === selectedCategory)) {
      setValue('category', validCats[0]?.name || '');
    }
  };

  // Safe dismiss confirmation if user has unsaved edits
  const handleDismiss = () => {
    if (isDirty) {
      confirmAction({
        title: 'Discard Unsaved Changes?',
        description:
          'You have entered transaction details that have not been saved. Are you sure you want to discard them?',
        confirmLabel: 'Discard Changes',
        cancelLabel: 'Keep Editing',
        isDestructive: true,
        onConfirm: () => {
          closeAddModal();
        },
      });
    } else {
      closeAddModal();
    }
  };

  // Close modal when backdrop is clicked (Modern Web Guidance light-dismiss)
  const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (e.target === dialogRef.current) {
      handleDismiss();
    }
  };

  const onSubmit = (data: FormValues) => {
    if (editingTransaction) {
      updateTransaction(editingTransaction.id, {
        type: data.type,
        amount: Number(data.amount),
        category: data.category,
        date: data.date,
        note: data.note?.trim() || undefined,
      });
    } else {
      addTransaction({
        type: data.type,
        amount: Number(data.amount),
        category: data.category,
        date: data.date,
        note: data.note?.trim() || undefined,
      });
    }
    closeAddModal();
  };

  // Failed notification when user attempts to submit invalid data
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
                : 'Frictionless entry for income or expense'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary focus-visible:ring-2 focus-visible:ring-primary touch-target"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="p-4 sm:p-6 space-y-4 sm:space-y-5 overflow-y-auto max-h-[75vh]">
          {/* 1. Large Segmented Control (Income vs Expense) */}
          <div>
            <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Transaction Flow
            </label>
            <div
              role="radiogroup"
              aria-label="Transaction Type"
              className="grid grid-cols-2 gap-1.5 sm:gap-2 p-1 sm:p-1.5 bg-secondary rounded-2xl"
            >
              <button
                type="button"
                role="radio"
                aria-checked={selectedType === 'expense'}
                onClick={() => handleTypeChange('expense')}
                className={cn(
                  'flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 sm:py-3 px-2 sm:px-4 rounded-xl font-bold text-xs sm:text-sm transition-all touch-target focus-visible:ring-2 focus-visible:ring-rose-500',
                  selectedType === 'expense'
                    ? 'bg-[#B83838] text-white shadow-md'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <ArrowDownRight className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                <span className="truncate">Money Out (Expense)</span>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={selectedType === 'income'}
                onClick={() => handleTypeChange('income')}
                className={cn(
                  'flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 sm:py-3 px-2 sm:px-4 rounded-xl font-bold text-xs sm:text-sm transition-all touch-target focus-visible:ring-2 focus-visible:ring-emerald-500',
                  selectedType === 'income'
                    ? 'bg-[#226E3F] text-white shadow-md'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <ArrowUpRight className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                <span className="truncate">Money In (Income)</span>
              </button>
            </div>
          </div>

          {/* 2. Numeric Keypad-Friendly Oversized Input for Amount (Zero Overlap Flex Design) */}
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

          {/* 3. Category Selector with Recognizable Icons */}
          <div>
            <label
              htmlFor="tx-category"
              className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5"
            >
              <Tag className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Category</span>
            </label>

            {/* Visual Icon Grid for Top Categories */}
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

            {/* Dropdown for All Categories */}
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

          {/* 4. Date Picker (Defaults to today) */}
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

          {/* 6. Primary Action: Large Full-Width "Save Record" Button or Edit/Delete Actions */}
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
