'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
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
  Zap,
} from 'lucide-react';
import { useFinance } from '@/context/FinanceContext';
import { useToast } from '@/context/ToastContext';
import { useConfirmation } from '@/context/ConfirmationContext';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { cn, formatCurrency, getLocalTodayISO, evaluateAmountExpression } from '@/lib/utils';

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
    addQuickTemplate,
    editingTransaction,
    initialModalType,
    lastUsedAccountId,
    currency,
    accounts,
    allCategories,
    isAppLocked,
    isPrivacyMode,
  } = useFinance();

  const { showToast } = useToast();
  const { confirmAction } = useConfirmation();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const amountInputRef = useRef<HTMLInputElement | null>(null);
  const mouseDownOnBackdropRef = useRef(false);

  const [amountText, setAmountText] = useState('');
  const [saveAsTemplate, setSaveAsTemplate] = useState(false);
  const [templateLabel, setTemplateLabel] = useState('');

  const {
    register,
    handleSubmit,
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
      date: getLocalTodayISO(),
      note: '',
      accountId: accounts[0]?.id || '',
      toAccountId: accounts[1]?.id || accounts[0]?.id || '',
    },
  });

  const selectedType = watch('type');
  const selectedCategory = watch('category');
  const selectedAccountId = watch('accountId');

  const availableCategories =
    selectedType === 'transfer'
      ? []
      : allCategories.filter((c) => c.type === selectedType || c.type === 'both');

  const defaultAccountId =
    (lastUsedAccountId && accounts.some((a) => a.id === lastUsedAccountId)
      ? lastUsedAccountId
      : accounts[0]?.id) || '';

  useEffect(() => {
    if (isAddModalOpen && !isAppLocked) {
      setSaveAsTemplate(false);
      setTemplateLabel('');
      if (editingTransaction) {
        setAmountText(String(editingTransaction.amount));
        const fromAcc = editingTransaction.accountId || defaultAccountId;
        const fallbackToAcc =
          accounts.find((a) => a.id !== fromAcc)?.id || accounts[0]?.id || '';
        reset({
          type: editingTransaction.type,
          amount: editingTransaction.amount,
          category: editingTransaction.category,
          date: editingTransaction.date,
          note: editingTransaction.note || '',
          accountId: fromAcc,
          toAccountId: editingTransaction.toAccountId || fallbackToAcc,
        });
      } else {
        setAmountText('');
        const startType =
          initialModalType === 'transfer' && accounts.length < 2 ? 'expense' : initialModalType;
        const startCategories = allCategories.filter(
          (c) => c.type === startType || c.type === 'both'
        );
        const defaultCat =
          startType === 'transfer'
            ? 'Account Transfer'
            : startCategories.find((c) => c.name === 'Groceries')?.name ||
              startCategories[0]?.name ||
              'Groceries';
        const fallbackToAcc =
          accounts.find((a) => a.id !== defaultAccountId)?.id || accounts[0]?.id || '';

        reset({
          type: startType,
          amount: undefined,
          category: defaultCat,
          date: getLocalTodayISO(),
          note: '',
          accountId: defaultAccountId,
          toAccountId: fallbackToAcc,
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
  }, [
    isAddModalOpen,
    isAppLocked,
    editingTransaction,
    initialModalType,
    defaultAccountId,
    accounts,
    allCategories,
    reset,
  ]);

  const handleTypeChange = (newType: 'expense' | 'income' | 'transfer') => {
    setValue('type', newType, { shouldDirty: true });
    if (newType === 'transfer') {
      setValue('category', 'Account Transfer', { shouldDirty: true });
      const curFrom = selectedAccountId || defaultAccountId;
      const distinctTo = accounts.find((a) => a.id !== curFrom)?.id || '';
      if (distinctTo) {
        setValue('toAccountId', distinctTo, { shouldDirty: true });
      }
      return;
    }
    const validCats = allCategories.filter((c) => c.type === newType || c.type === 'both');
    if (!validCats.some((c) => c.name === selectedCategory)) {
      setValue('category', validCats[0]?.name || '', { shouldDirty: true });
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

  const handleBackdropMouseDown = (e: React.MouseEvent<HTMLDialogElement>) => {
    mouseDownOnBackdropRef.current = e.target === dialogRef.current;
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (mouseDownOnBackdropRef.current && e.target === dialogRef.current) {
      handleDismiss();
    }
    mouseDownOnBackdropRef.current = false;
  };

  const onSubmit = (data: FormValues) => {
    if (data.type === 'transfer') {
      if (!data.accountId || !data.toAccountId || data.accountId === data.toAccountId) {
        showToast({
          title: 'Validation Error',
          description: 'Please choose two different accounts for a transfer.',
          type: 'error',
        });
        return;
      }

      if (!editingTransaction) {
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
      if (saveAsTemplate && data.type !== 'transfer') {
        addQuickTemplate({
          label: templateLabel.trim() || data.note?.trim() || data.category,
          type: data.type,
          amount: Number(data.amount),
          category: data.category,
          accountId: data.accountId || undefined,
          note: data.note?.trim() || undefined,
        });
      }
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
    const maskedAmt = isPrivacyMode
      ? `${currency.symbol}••••••`
      : formatCurrency(editingTransaction.amount, currency.symbol);
    confirmAction({
      title: 'Delete Transaction Record?',
      description: `Are you sure you want to remove this ${editingTransaction.type} record of ${maskedAmt} for ${editingTransaction.category}? You can undo this immediately after deleting.`,
      confirmLabel: 'Delete Record',
      cancelLabel: 'Keep Record',
      isDestructive: true,
      onConfirm: () => {
        deleteTransaction(editingTransaction.id);
        closeAddModal();
      },
    });
  };

  if (!isAddModalOpen || isAppLocked) return null;

  const missingCategoryFallback =
    editingTransaction &&
    selectedType !== 'transfer' &&
    editingTransaction.category &&
    !availableCategories.some((c) => c.name === editingTransaction.category);

  const missingFromAccountFallback =
    editingTransaction?.accountId &&
    !accounts.some((a) => a.id === editingTransaction.accountId);

  const missingToAccountFallback =
    editingTransaction?.toAccountId &&
    !accounts.some((a) => a.id === editingTransaction.toAccountId);

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        handleDismiss();
      }}
      onMouseDown={handleBackdropMouseDown}
      onClick={handleBackdropClick}
      aria-labelledby="transaction-modal-title"
      className="fixed inset-0 mt-auto mb-0 sm:m-auto z-50 w-full sm:max-w-lg p-0 bg-transparent rounded-t-3xl sm:rounded-3xl shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm open:flex flex-col max-h-[92vh] overflow-hidden"
    >
      <div className="w-full bg-card text-card-foreground border border-border rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="shrink-0 flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-border bg-secondary/30">
          <div>
            <h2 id="transaction-modal-title" className="text-base sm:text-lg font-bold tracking-tight">
              {editingTransaction ? 'Edit Transaction' : 'Record Transaction'}
            </h2>
            <p className="text-[11px] sm:text-xs text-muted-foreground">
              {editingTransaction
                ? 'Update amount, category, or date'
                : 'Enter an amount and pick a category'}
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
        <form
          noValidate
          onSubmit={handleSubmit(onSubmit, onInvalid)}
          className="p-4 sm:p-6 space-y-4 overflow-y-auto"
        >
          {/* 1. Segmented Control (Expense / Income / Transfer) */}
          <div>
            <span
              id="tx-flow-label"
              className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5"
            >
              Type
            </span>
            <div
              role="radiogroup"
              aria-labelledby="tx-flow-label"
              className={`grid ${accounts.length >= 2 || selectedType === 'transfer' ? 'grid-cols-3' : 'grid-cols-2'} gap-1.5 p-1 bg-secondary rounded-2xl`}
            >
              <button
                type="button"
                role="radio"
                aria-checked={selectedType === 'expense'}
                onClick={() => handleTypeChange('expense')}
                className={cn(
                  'flex items-center justify-center gap-1 py-2 px-2 rounded-xl font-bold text-xs transition-all touch-target whitespace-nowrap focus-visible:ring-2 focus-visible:ring-rose-500',
                  selectedType === 'expense'
                    ? 'bg-[#B83838] text-white shadow-md'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <ArrowDownRight className="w-3.5 h-3.5 stroke-[2.5] shrink-0" aria-hidden="true" />
                <span>Money Out</span>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={selectedType === 'income'}
                onClick={() => handleTypeChange('income')}
                className={cn(
                  'flex items-center justify-center gap-1 py-2 px-2 rounded-xl font-bold text-xs transition-all touch-target whitespace-nowrap focus-visible:ring-2 focus-visible:ring-emerald-500',
                  selectedType === 'income'
                    ? 'bg-[#226E3F] text-white shadow-md'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.5] shrink-0" aria-hidden="true" />
                <span>Money In</span>
              </button>

              {(accounts.length >= 2 || selectedType === 'transfer') && (
                <button
                  type="button"
                  role="radio"
                  aria-checked={selectedType === 'transfer'}
                  onClick={() => handleTypeChange('transfer')}
                  disabled={accounts.length < 2}
                  className={cn(
                    'flex items-center justify-center gap-1 py-2 px-2 rounded-xl font-bold text-xs transition-all touch-target whitespace-nowrap focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50',
                    selectedType === 'transfer'
                      ? 'bg-[#315446] text-white shadow-md'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <ArrowLeftRight className="w-3.5 h-3.5 stroke-[2.5] shrink-0" aria-hidden="true" />
                  <span>Transfer</span>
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
            <div className="flex items-center gap-3 rounded-2xl border border-input bg-background/60 focus-within:bg-background focus-within:ring-2 focus-within:ring-primary focus-within:border-transparent transition-all px-4 py-1">
              <span className="text-2xl sm:text-3xl font-black text-muted-foreground select-none shrink-0 pointer-events-none">
                {currency.symbol}
              </span>
              <input
                id="tx-amount"
                ref={amountInputRef}
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                value={amountText}
                onChange={(e) => {
                  const raw = e.target.value;
                  if (raw !== '' && !/^[0-9.+\-*/()\s]*$/.test(raw)) return;
                  setAmountText(raw);
                  const evaluated = evaluateAmountExpression(raw);
                  setValue('amount', evaluated as any, {
                    shouldDirty: true,
                    shouldValidate: Boolean(errors.amount),
                  });
                }}
                onBlur={() => {
                  if (/[+\-*/()]/.test(amountText)) {
                    const resolved = evaluateAmountExpression(amountText);
                    if (resolved !== null) {
                      setAmountText(String(resolved));
                    }
                  }
                }}
                className="w-full py-2 text-3xl sm:text-4xl font-black bg-transparent text-foreground placeholder:text-muted-foreground/30 focus:outline-none tabular-nums"
                aria-describedby={errors.amount ? 'tx-amount-error' : undefined}
                aria-invalid={!!errors.amount}
              />
            </div>
            {/[+\-*/()]/.test(amountText) && evaluateAmountExpression(amountText) !== null && (
              <p className="text-xs font-semibold text-primary mt-1.5 tabular-nums">
                = {formatCurrency(evaluateAmountExpression(amountText)!, currency.symbol)}
              </p>
            )}
            {errors.amount && (
              <p id="tx-amount-error" className="text-xs text-rose-600 dark:text-rose-400 font-medium mt-1.5" role="alert">
                {errors.amount.message}
              </p>
            )}
          </div>

          {/* 3. Category Quick-Pick + Dropdown (hidden for transfers) */}
          {selectedType !== 'transfer' && (
            <div>
              <label
                htmlFor="tx-category"
                className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 flex items-center gap-1.5"
              >
                <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Category</span>
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-2.5">
                {availableCategories.slice(0, 6).map((cat) => {
                  const isSelected = selectedCategory === cat.name;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() =>
                        setValue('category', cat.name, { shouldValidate: true, shouldDirty: true })
                      }
                      className={cn(
                        'flex items-center gap-2 p-2 rounded-2xl border text-left text-xs font-medium transition-all touch-target focus-visible:ring-2 focus-visible:ring-primary',
                        isSelected
                          ? 'border-primary bg-primary/10 text-primary dark:text-accent-foreground font-bold shadow-sm'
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

              <select
                id="tx-category"
                {...register('category')}
                className="w-full px-4 py-2.5 bg-background border border-input rounded-2xl text-sm font-medium text-foreground focus-visible:ring-2 focus-visible:ring-primary focus:outline-none touch-target"
                aria-invalid={!!errors.category}
                aria-describedby={errors.category ? 'tx-category-error' : undefined}
              >
                {missingCategoryFallback && (
                  <option value={editingTransaction.category}>
                    {editingTransaction.category} (Deleted)
                  </option>
                )}
                {availableCategories.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
              {errors.category && (
                <p id="tx-category-error" className="text-xs text-rose-600 dark:text-rose-400 font-medium mt-1.5" role="alert">
                  {errors.category.message}
                </p>
              )}
            </div>
          )}

          {/* 4. Account Selector(s) */}
          {accounts.length > 0 &&
            (selectedType === 'transfer' ? (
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
                    {missingFromAccountFallback && (
                      <option value={editingTransaction!.accountId}>Previous Account (Removed)</option>
                    )}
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
                    {missingToAccountFallback && (
                      <option value={editingTransaction!.toAccountId}>Previous Account (Removed)</option>
                    )}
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
                  {missingFromAccountFallback && (
                    <option value={editingTransaction!.accountId}>Previous Account (Removed)</option>
                  )}
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name}
                    </option>
                  ))}
                </select>
              </div>
            ))}

          {/* 5. Compact Date & Note Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                className="w-full px-3.5 py-2.5 bg-background border border-input rounded-2xl text-sm font-medium text-foreground focus-visible:ring-2 focus-visible:ring-primary focus:outline-none touch-target"
                aria-invalid={!!errors.date}
                aria-describedby={errors.date ? 'tx-date-error' : undefined}
              />
              {errors.date && (
                <p id="tx-date-error" className="text-xs text-rose-600 dark:text-rose-400 font-medium mt-1.5" role="alert">
                  {errors.date.message}
                </p>
              )}
            </div>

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
                className="w-full px-3.5 py-2.5 bg-background border border-input rounded-2xl text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:ring-2 focus-visible:ring-primary focus:outline-none touch-target"
                maxLength={200}
              />
            </div>
          </div>

          {!editingTransaction && selectedType !== 'transfer' && (
            <div className="p-3 rounded-2xl bg-secondary/40 border border-border/60 space-y-2">
              <label className="flex items-center gap-2 text-xs font-semibold text-foreground cursor-pointer select-none">
                <input
                  id="tx-save-template"
                  type="checkbox"
                  checked={saveAsTemplate}
                  onChange={(e) => setSaveAsTemplate(e.target.checked)}
                  className="w-4 h-4 rounded border-input accent-[#315446]"
                />
                <Zap className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                <span>Pin as 1-tap Quick Template</span>
              </label>

              {saveAsTemplate && (
                <div>
                  <label htmlFor="tx-template-label" className="sr-only">
                    Quick template name
                  </label>
                  <input
                    id="tx-template-label"
                    type="text"
                    value={templateLabel}
                    onChange={(e) => setTemplateLabel(e.target.value)}
                    placeholder={`Template label (default: ${selectedCategory})`}
                    maxLength={40}
                    className="w-full px-3 py-2 rounded-xl bg-background border border-input text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              )}
            </div>
          )}

          {/* 6. Primary Action */}
          <div className="pt-1">
            {editingTransaction ? (
              <div className="flex flex-col sm:flex-row items-center gap-3">
                <button
                  type="button"
                  onClick={handleDeleteInModal}
                  className="w-full sm:w-auto px-5 py-3.5 rounded-2xl border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-sm font-bold flex items-center justify-center gap-2 touch-target focus-visible:ring-2 focus-visible:ring-rose-500 transition-colors"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  <span>Delete Record</span>
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 w-full py-3.5 px-6 rounded-2xl bg-[#315446] hover:bg-[#264338] active:scale-[0.99] text-white font-bold text-base shadow-lg transition-all flex items-center justify-center gap-2 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 touch-target disabled:opacity-50"
                >
                  <Check className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
                  <span>Save Changes</span>
                </button>
              </div>
            ) : (
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 px-6 rounded-2xl bg-[#315446] hover:bg-[#264338] active:scale-[0.99] text-white font-bold text-base shadow-lg transition-all flex items-center justify-center gap-2 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 touch-target disabled:opacity-50"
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
