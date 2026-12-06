'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useFinance } from '@/context/FinanceContext';
import { useToast } from '@/context/ToastContext';
import { RecurringRule } from '@/lib/types';
import { getLocalTodayISO } from '@/lib/utils';
import { Repeat, X, Check } from 'lucide-react';

const recurringSchema = z.object({
  title: z.string().trim().min(2, 'Enter a descriptive title').max(50),
  type: z.enum(['expense', 'income']),
  amount: z
    .number({ invalid_type_error: 'Enter a valid amount' })
    .positive('Amount must be greater than zero')
    .max(999999999),
  category: z.string().min(1, 'Please select a category'),
  accountId: z.string().optional(),
  frequency: z.enum(['weekly', 'biweekly', 'monthly', 'quarterly', 'yearly']),
  nextDueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a valid date (YYYY-MM-DD)'),
  note: z.string().max(150).optional(),
});

type FormValues = z.infer<typeof recurringSchema>;

interface RecurringModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingRule: RecurringRule | null;
}

export function RecurringModal({ isOpen, onClose, editingRule }: RecurringModalProps) {
  const { addRecurringRule, updateRecurringRule, allCategories, accounts, currency, isAppLocked } =
    useFinance();
  const { showToast } = useToast();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLInputElement | null>(null);
  const mouseDownOnBackdropRef = useRef(false);

  const [amountText, setAmountText] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(recurringSchema),
    defaultValues: {
      title: '',
      type: 'expense',
      amount: undefined,
      category: 'Utilities & Bills',
      accountId: accounts[0]?.id || '',
      frequency: 'monthly',
      nextDueDate: getLocalTodayISO(),
      note: '',
    },
  });

  const { ref: titleRegisterRef, ...titleReg } = register('title');

  const selectedType = watch('type');
  const selectedCategory = watch('category');
  const availableCategories = allCategories.filter(
    (c) => c.type === selectedType || c.type === 'both'
  );

  useEffect(() => {
    if (isOpen && !isAppLocked) {
      if (editingRule) {
        setAmountText(String(editingRule.amount));
        reset({
          title: editingRule.title,
          type: editingRule.type,
          amount: editingRule.amount,
          category: editingRule.category,
          accountId: editingRule.accountId || accounts[0]?.id || '',
          frequency: editingRule.frequency,
          nextDueDate: editingRule.nextDueDate,
          note: editingRule.note || '',
        });
      } else {
        setAmountText('');
        reset({
          title: '',
          type: 'expense',
          amount: undefined,
          category: 'Utilities & Bills',
          accountId: accounts[0]?.id || '',
          frequency: 'monthly',
          nextDueDate: getLocalTodayISO(),
          note: '',
        });
      }
      if (dialogRef.current && !dialogRef.current.open) {
        dialogRef.current.showModal();
      }
      setTimeout(() => titleRef.current?.focus(), 50);
    } else if (dialogRef.current?.open) {
      dialogRef.current.close();
    }
  }, [isOpen, isAppLocked, editingRule, accounts, reset]);

  if (!isOpen || isAppLocked) return null;

  const handleTypeChange = (newType: 'expense' | 'income') => {
    setValue('type', newType);
    const valid = allCategories.filter((c) => c.type === newType || c.type === 'both');
    if (!valid.some((c) => c.name === selectedCategory)) {
      setValue('category', valid[0]?.name || '');
    }
  };

  const onSubmit = (data: FormValues) => {
    const payload: Omit<RecurringRule, 'id'> = {
      title: data.title.trim(),
      type: data.type,
      amount: Number(data.amount),
      category: data.category,
      accountId: data.accountId || undefined,
      frequency: data.frequency,
      nextDueDate: data.nextDueDate,
      note: data.note?.trim() || undefined,
      active: editingRule ? editingRule.active : true,
    };

    if (editingRule) {
      updateRecurringRule(editingRule.id, payload);
    } else {
      addRecurringRule(payload);
    }
    onClose();
  };

  const onInvalid = () => {
    showToast({
      title: 'Validation Error',
      description: 'Please fill out title, positive amount, category, and next due date.',
      type: 'error',
    });
  };

  const missingCategory =
    editingRule && !availableCategories.some((c) => c.name === editingRule.category);
  const missingAccount =
    editingRule?.accountId && !accounts.some((a) => a.id === editingRule.accountId);

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onMouseDown={(e) => {
        mouseDownOnBackdropRef.current = e.target === dialogRef.current;
      }}
      onClick={(e) => {
        if (mouseDownOnBackdropRef.current && e.target === dialogRef.current) onClose();
        mouseDownOnBackdropRef.current = false;
      }}
      aria-labelledby="recurring-modal-title"
      className="fixed inset-0 mt-auto mb-0 sm:m-auto z-50 w-full sm:max-w-md p-0 bg-transparent rounded-t-3xl sm:rounded-3xl shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm open:flex flex-col max-h-[92vh] overflow-hidden"
    >
      <div className="w-full bg-card text-card-foreground border border-border rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        <div className="shrink-0 flex items-center justify-between px-5 py-4 border-b border-border bg-secondary/30">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-primary/10 text-primary">
              <Repeat className="w-4 h-4" aria-hidden="true" />
            </span>
            <h2 id="recurring-modal-title" className="text-base font-bold text-foreground">
              {editingRule ? 'Edit Recurring Item' : 'Schedule Recurring Item'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary touch-target flex items-center justify-center"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form noValidate onSubmit={handleSubmit(onSubmit, onInvalid)} className="p-5 sm:p-6 space-y-4 overflow-y-auto">
          <div role="radiogroup" aria-label="Recurring type" className="grid grid-cols-2 gap-1.5 p-1 bg-secondary rounded-2xl">
            <button
              type="button"
              role="radio"
              aria-checked={selectedType === 'expense'}
              onClick={() => handleTypeChange('expense')}
              className={`py-2 rounded-xl text-xs font-bold touch-target ${
                selectedType === 'expense' ? 'bg-[#B83838] text-white shadow-sm' : 'text-muted-foreground'
              }`}
            >
              Recurring Bill (Out)
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={selectedType === 'income'}
              onClick={() => handleTypeChange('income')}
              className={`py-2 rounded-xl text-xs font-bold touch-target ${
                selectedType === 'income' ? 'bg-[#226E3F] text-white shadow-sm' : 'text-muted-foreground'
              }`}
            >
              Recurring Income (In)
            </button>
          </div>

          <div>
            <label htmlFor="rec-title" className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
              Title
            </label>
            <input
              id="rec-title"
              {...titleReg}
              ref={(e) => {
                titleRegisterRef(e);
                titleRef.current = e;
              }}
              type="text"
              placeholder="e.g. Monthly Salary, Internet Bill, Rent"
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? 'rec-title-error' : undefined}
              className="w-full px-4 py-2.5 rounded-2xl bg-background border border-input text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary touch-target"
            />
            {errors.title && (
              <p id="rec-title-error" role="alert" className="text-xs text-rose-600 dark:text-rose-400 mt-1">
                {errors.title.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="rec-amount" className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                Amount ({currency.code})
              </label>
              <input
                id="rec-amount"
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                value={amountText}
                onChange={(e) => {
                  const raw = e.target.value;
                  if (raw !== '' && !/^\d*\.?\d*$/.test(raw)) return;
                  setAmountText(raw);
                  const num = raw === '' || raw === '.' ? undefined : parseFloat(raw);
                  setValue('amount', num as any, { shouldValidate: Boolean(errors.amount) });
                }}
                aria-invalid={Boolean(errors.amount)}
                aria-describedby={errors.amount ? 'rec-amount-error' : undefined}
                className="w-full px-4 py-2.5 rounded-2xl bg-background border border-input text-sm font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-primary touch-target tabular-nums"
              />
              {errors.amount && (
                <p id="rec-amount-error" role="alert" className="text-xs text-rose-600 dark:text-rose-400 mt-1">
                  {errors.amount.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="rec-frequency" className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                Frequency
              </label>
              <select
                id="rec-frequency"
                {...register('frequency')}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-background border border-input text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary touch-target"
              >
                <option value="weekly">Weekly</option>
                <option value="biweekly">Every 2 Weeks</option>
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly (Every 3 Months)</option>
                <option value="yearly">Yearly (Annual)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="rec-category" className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                Category
              </label>
              <select
                id="rec-category"
                {...register('category')}
                aria-invalid={Boolean(errors.category)}
                aria-describedby={errors.category ? 'rec-category-error' : undefined}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-background border border-input text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary touch-target"
              >
                {missingCategory && (
                  <option value={editingRule!.category}>{editingRule!.category} (Deleted)</option>
                )}
                {availableCategories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
              {errors.category && (
                <p id="rec-category-error" role="alert" className="text-xs text-rose-600 dark:text-rose-400 mt-1">
                  {errors.category.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="rec-date" className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                Next Due Date
              </label>
              <input
                id="rec-date"
                type="date"
                {...register('nextDueDate')}
                aria-invalid={Boolean(errors.nextDueDate)}
                aria-describedby={errors.nextDueDate ? 'rec-date-error' : undefined}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-background border border-input text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary touch-target"
              />
              {errors.nextDueDate && (
                <p id="rec-date-error" role="alert" className="text-xs text-rose-600 dark:text-rose-400 mt-1">
                  {errors.nextDueDate.message}
                </p>
              )}
            </div>
          </div>

          {accounts.length > 0 && (
            <div>
              <label htmlFor="rec-account" className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                Account
              </label>
              <select
                id="rec-account"
                {...register('accountId')}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-background border border-input text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary touch-target"
              >
                {missingAccount && (
                  <option value={editingRule!.accountId}>Previous Account (Removed)</option>
                )}
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 px-5 rounded-2xl bg-[#315446] hover:bg-[#264338] text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 touch-target"
          >
            <Check className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
            <span>{editingRule ? 'Save Recurring Item' : 'Schedule Item'}</span>
          </button>
        </form>
      </div>
    </dialog>
  );
}
