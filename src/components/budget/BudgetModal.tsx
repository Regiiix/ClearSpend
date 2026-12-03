'use client';

import React, { useEffect, useRef } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { X, Check, Target, Trash2 } from 'lucide-react';
import { useFinance } from '@/context/FinanceContext';
import { useToast } from '@/context/ToastContext';
import { useConfirmation } from '@/context/ConfirmationContext';
import { CATEGORIES } from '@/lib/constants';
import { BudgetGoal } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';

const budgetSchema = z.object({
  category: z.string().min(1, 'Please choose a category'),
  limitAmount: z
    .number({ invalid_type_error: 'Please enter a valid amount' })
    .positive('Limit amount must be greater than zero')
    .max(9999999, 'Amount too large'),
});

type FormValues = z.infer<typeof budgetSchema>;

interface BudgetModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingGoal: BudgetGoal | null;
}

export function BudgetModal({ isOpen, onClose, editingGoal }: BudgetModalProps) {
  const { budgetGoals, addBudgetGoal, updateBudgetGoal, deleteBudgetGoal, currency } = useFinance();
  const { showToast } = useToast();
  const { confirmAction } = useConfirmation();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const expenseCategories = CATEGORIES.filter((c) => c.type === 'expense' || c.type === 'both');
  const existingCategorySet = new Set(budgetGoals.map((b) => b.category.toLowerCase()));
  const firstUnbudgetedCategory =
    expenseCategories.find((c) => !existingCategorySet.has(c.name.toLowerCase()))?.name ||
    'Groceries';

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(budgetSchema),
    defaultValues: {
      category: firstUnbudgetedCategory,
      limitAmount: undefined,
    },
  });

  useEffect(() => {
    if (isOpen) {
      if (editingGoal) {
        reset({
          category: editingGoal.category,
          limitAmount: editingGoal.limitAmount,
        });
      } else {
        reset({
          category: firstUnbudgetedCategory,
          limitAmount: undefined,
        });
      }

      if (dialogRef.current && !dialogRef.current.open) {
        dialogRef.current.showModal();
      }

      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    } else {
      if (dialogRef.current && dialogRef.current.open) {
        dialogRef.current.close();
      }
    }
  }, [isOpen, editingGoal, firstUnbudgetedCategory, reset]);

  const handleDismiss = () => {
    if (isDirty) {
      confirmAction({
        title: 'Discard Budget Changes?',
        description:
          'You have unsaved changes to this budget target. Are you sure you want to discard them?',
        confirmLabel: 'Discard Changes',
        cancelLabel: 'Keep Editing',
        isDestructive: true,
        onConfirm: () => {
          onClose();
        },
      });
    } else {
      onClose();
    }
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (e.target === dialogRef.current) {
      handleDismiss();
    }
  };

  const onSubmit = (data: FormValues) => {
    if (editingGoal) {
      updateBudgetGoal(editingGoal.id, {
        category: data.category,
        limitAmount: Number(data.limitAmount),
      });
    } else {
      addBudgetGoal({
        category: data.category,
        limitAmount: Number(data.limitAmount),
      });
    }
    onClose();
  };

  const onInvalid = (formErrors: any) => {
    const errorMsg =
      formErrors.limitAmount?.message ||
      formErrors.category?.message ||
      'Please enter a valid monthly limit amount greater than zero.';
    showToast({
      title: 'Validation Error',
      description: String(errorMsg),
      type: 'error',
    });
  };

  const handleDeleteInModal = () => {
    if (!editingGoal) return;
    confirmAction({
      title: 'Remove Budget Target?',
      description: `Are you sure you want to remove the monthly cap of ${formatCurrency(
        editingGoal.limitAmount,
        currency.symbol
      )} for ${editingGoal.category}?`,
      confirmLabel: 'Remove Target',
      cancelLabel: 'Keep Target',
      isDestructive: true,
      onConfirm: () => {
        deleteBudgetGoal(editingGoal.id);
        onClose();
      },
    });
  };

  if (!isOpen) return null;

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        handleDismiss();
      }}
      onClick={handleBackdropClick}
      aria-labelledby="budget-modal-title"
      className="fixed inset-0 mt-auto mb-0 sm:m-auto z-50 w-full sm:max-w-md p-0 bg-transparent rounded-t-3xl sm:rounded-3xl shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm open:flex flex-col overflow-hidden"
    >
      <div className="w-full bg-card text-card-foreground border border-border rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-border bg-secondary/30">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-primary/10 text-primary">
              <Target className="w-4 h-4" aria-hidden="true" />
            </span>
            <h2 id="budget-modal-title" className="text-base font-bold tracking-tight">
              {editingGoal ? 'Edit Budget Cap' : 'Set Budget Target'}
            </h2>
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

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="p-4 sm:p-6 space-y-4 sm:space-y-5">
          {/* Category selection */}
          <div>
            <label
              htmlFor="budget-category"
              className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2"
            >
              Category to Track
            </label>
            <select
              id="budget-category"
              {...register('category')}
              disabled={!!editingGoal}
              className="w-full px-4 py-3 bg-background border border-input rounded-2xl text-sm font-medium text-foreground focus-visible:ring-2 focus-visible:ring-primary focus:outline-none touch-target disabled:opacity-60"
            >
              {expenseCategories.map((cat) => {
                const alreadyExists = !editingGoal && existingCategorySet.has(cat.name.toLowerCase());
                return (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}{alreadyExists ? ' (updates existing cap)' : ''}
                  </option>
                );
              })}
            </select>
            {errors.category && (
              <p className="text-xs text-rose-500 font-medium mt-1.5" role="alert">
                {errors.category.message}
              </p>
            )}
          </div>

          {/* Limit amount */}
          <div>
            <label
              htmlFor="budget-limit"
              className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2"
            >
              Monthly Limit ({currency.code})
            </label>
            <div className="flex items-center gap-3 rounded-2xl border border-input bg-background/60 focus-within:bg-background focus-within:ring-2 focus-within:ring-primary transition-all px-4 py-1.5">
              <span className="text-2xl font-black text-muted-foreground select-none shrink-0 pointer-events-none">
                {currency.symbol}
              </span>
              <Controller
                name="limitAmount"
                control={control}
                render={({ field }) => (
                  <input
                    {...field}
                    id="budget-limit"
                    ref={(e) => {
                      field.ref(e);
                      inputRef.current = e;
                    }}
                    type="number"
                    step="1"
                    min="1"
                    placeholder="5000"
                    inputMode="numeric"
                    value={field.value !== undefined ? field.value : ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      field.onChange(val === '' ? undefined : parseFloat(val));
                    }}
                    className="w-full py-2.5 text-2xl font-black bg-transparent text-foreground placeholder:text-muted-foreground/30 focus:outline-none tabular-nums"
                  />
                )}
              />
            </div>
            {errors.limitAmount && (
              <p className="text-xs text-rose-500 font-medium mt-1.5" role="alert">
                {errors.limitAmount.message}
              </p>
            )}
          </div>

          {/* Submit & Delete Actions */}
          <div className="pt-2">
            {editingGoal ? (
              <div className="flex flex-col sm:flex-row items-center gap-3">
                <button
                  type="button"
                  onClick={handleDeleteInModal}
                  className="w-full sm:w-auto px-4 py-3.5 rounded-2xl border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-bold flex items-center justify-center gap-2 touch-target focus-visible:ring-2 focus-visible:ring-rose-500 transition-colors"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  <span>Remove Target</span>
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 w-full py-3.5 px-4 rounded-2xl bg-[#315446] hover:bg-[#264338] text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 touch-target disabled:opacity-50"
                >
                  <Check className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                  <span>Update Budget Cap</span>
                </button>
              </div>
            ) : (
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 px-4 rounded-2xl bg-[#315446] hover:bg-[#264338] text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 touch-target disabled:opacity-50"
              >
                <Check className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                <span>Save Budget Cap</span>
              </button>
            )}
          </div>
        </form>
      </div>
    </dialog>
  );
}
