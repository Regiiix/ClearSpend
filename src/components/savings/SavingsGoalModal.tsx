'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useFinance } from '@/context/FinanceContext';
import { useToast } from '@/context/ToastContext';
import { SavingsGoal } from '@/lib/types';
import { AVAILABLE_CATEGORY_ICONS, CategoryIcon } from '@/components/ui/CategoryIcon';
import { PiggyBank, X, Check } from 'lucide-react';

const goalSchema = z.object({
  name: z.string().trim().min(2, 'Goal name must be at least 2 characters').max(50),
  targetAmount: z
    .number({ invalid_type_error: 'Enter a valid target amount' })
    .positive('Target amount must be greater than zero')
    .max(999999999, 'Amount too large'),
  currentAmount: z
    .number({ invalid_type_error: 'Enter a valid current amount' })
    .min(0, 'Saved amount cannot be negative')
    .max(999999999, 'Amount too large'),
  targetDate: z.string().optional(),
  accountId: z.string().optional(),
  icon: z.string().default('PiggyBank'),
  color: z.string().default('#315446'),
});

type FormValues = z.infer<typeof goalSchema>;

const GOAL_COLORS: { hex: string; name: string }[] = [
  { hex: '#315446', name: 'Sage' },
  { hex: '#247040', name: 'Emerald' },
  { hex: '#3D7068', name: 'Teal' },
  { hex: '#476579', name: 'Slate' },
  { hex: '#8F7E4F', name: 'Amber' },
  { hex: '#7E5265', name: 'Plum' },
];
const GOAL_ICONS = ['PiggyBank', 'Shield', 'Plane', 'Home', 'GraduationCap', 'Laptop', 'Car', 'HeartPulse'];

interface SavingsGoalModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingGoal: SavingsGoal | null;
}

export function SavingsGoalModal({ isOpen, onClose, editingGoal }: SavingsGoalModalProps) {
  const { addSavingsGoal, updateSavingsGoal, accounts, currency, isAppLocked } = useFinance();
  const { showToast } = useToast();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const nameRef = useRef<HTMLInputElement | null>(null);
  const mouseDownOnBackdropRef = useRef(false);

  const [targetText, setTargetText] = useState('');
  const [currentText, setCurrentText] = useState('0');

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(goalSchema),
    defaultValues: {
      name: '',
      targetAmount: undefined,
      currentAmount: 0,
      targetDate: '',
      accountId: accounts[0]?.id || '',
      icon: 'PiggyBank',
      color: '#315446',
    },
  });

  const { ref: nameRegisterRef, ...nameReg } = register('name');

  const selectedIcon = watch('icon');
  const selectedColor = watch('color');

  useEffect(() => {
    if (isOpen && !isAppLocked) {
      if (editingGoal) {
        const validAccountId =
          editingGoal.accountId && accounts.some((a) => a.id === editingGoal.accountId)
            ? editingGoal.accountId
            : '';
        setTargetText(String(editingGoal.targetAmount));
        setCurrentText(String(editingGoal.currentAmount));
        reset({
          name: editingGoal.name,
          targetAmount: editingGoal.targetAmount,
          currentAmount: editingGoal.currentAmount,
          targetDate: editingGoal.targetDate || '',
          accountId: validAccountId,
          icon: editingGoal.icon || 'PiggyBank',
          color: editingGoal.color || '#315446',
        });
      } else {
        setTargetText('');
        setCurrentText('0');
        reset({
          name: '',
          targetAmount: undefined,
          currentAmount: 0,
          targetDate: '',
          accountId: accounts[0]?.id || '',
          icon: 'PiggyBank',
          color: '#315446',
        });
      }

      if (dialogRef.current && !dialogRef.current.open) {
        dialogRef.current.showModal();
      }
      setTimeout(() => nameRef.current?.focus(), 50);
    } else if (dialogRef.current?.open) {
      dialogRef.current.close();
    }
  }, [isOpen, isAppLocked, editingGoal, accounts, reset]);

  if (!isOpen || isAppLocked) return null;

  const onSubmit = (data: FormValues) => {
    const payload: Omit<SavingsGoal, 'id'> = {
      name: data.name.trim(),
      targetAmount: Number(data.targetAmount),
      currentAmount: Number(data.currentAmount),
      targetDate: data.targetDate?.trim() || undefined,
      accountId: data.accountId || undefined,
      icon: data.icon,
      color: data.color,
    };

    if (editingGoal) {
      updateSavingsGoal(editingGoal.id, payload);
    } else {
      addSavingsGoal(payload);
    }
    onClose();
  };

  const onInvalid = (formErrors: any) => {
    const msg =
      formErrors.name?.message ||
      formErrors.targetAmount?.message ||
      formErrors.currentAmount?.message ||
      'Please enter a goal name and a valid target amount greater than zero.';
    showToast({
      title: 'Validation Error',
      description: String(msg),
      type: 'error',
    });
  };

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
      aria-labelledby="savings-goal-modal-title"
      className="fixed inset-0 mt-auto mb-0 sm:m-auto z-50 w-full sm:max-w-md p-0 bg-transparent rounded-t-3xl sm:rounded-3xl shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm open:flex flex-col max-h-[92vh] overflow-hidden"
    >
      <div className="w-full bg-card text-card-foreground border border-border rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        <div className="shrink-0 flex items-center justify-between px-5 py-4 border-b border-border bg-secondary/30">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-primary/10 text-primary">
              <PiggyBank className="w-4 h-4" aria-hidden="true" />
            </span>
            <h2 id="savings-goal-modal-title" className="text-base font-bold text-foreground">
              {editingGoal ? 'Edit Savings Goal' : 'New Savings Goal'}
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
          <div>
            <label htmlFor="sg-name" className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
              Goal Name
            </label>
            <input
              id="sg-name"
              {...nameReg}
              ref={(e) => {
                nameRegisterRef(e);
                nameRef.current = e;
              }}
              type="text"
              placeholder="e.g. Emergency Fund, Home Downpayment"
              className="w-full px-4 py-2.5 rounded-2xl bg-background border border-input text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary touch-target"
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? 'sg-name-error' : undefined}
            />
            {errors.name && (
              <p id="sg-name-error" role="alert" className="text-xs text-rose-600 dark:text-rose-400 font-medium mt-1">
                {errors.name.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="sg-target" className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                Target ({currency.code})
              </label>
              <input
                id="sg-target"
                type="text"
                inputMode="decimal"
                placeholder="50000"
                value={targetText}
                onChange={(e) => {
                  const raw = e.target.value;
                  if (raw !== '' && !/^\d*\.?\d*$/.test(raw)) return;
                  setTargetText(raw);
                  const num = raw === '' || raw === '.' ? undefined : parseFloat(raw);
                  setValue('targetAmount', num as any, { shouldValidate: Boolean(errors.targetAmount) });
                }}
                aria-invalid={Boolean(errors.targetAmount)}
                aria-describedby={errors.targetAmount ? 'sg-target-error' : undefined}
                className="w-full px-4 py-2.5 rounded-2xl bg-background border border-input text-sm font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-primary touch-target tabular-nums"
              />
              {errors.targetAmount && (
                <p id="sg-target-error" role="alert" className="text-xs text-rose-600 dark:text-rose-400 font-medium mt-1">
                  {errors.targetAmount.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="sg-current" className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                Saved So Far ({currency.code})
              </label>
              <input
                id="sg-current"
                type="text"
                inputMode="decimal"
                placeholder="0"
                value={currentText}
                onChange={(e) => {
                  const raw = e.target.value;
                  if (raw !== '' && !/^\d*\.?\d*$/.test(raw)) return;
                  setCurrentText(raw);
                  const num = raw === '' || raw === '.' ? 0 : parseFloat(raw);
                  setValue('currentAmount', num, { shouldValidate: Boolean(errors.currentAmount) });
                }}
                aria-invalid={Boolean(errors.currentAmount)}
                aria-describedby={errors.currentAmount ? 'sg-current-error' : undefined}
                className="w-full px-4 py-2.5 rounded-2xl bg-background border border-input text-sm font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-primary touch-target tabular-nums"
              />
              {errors.currentAmount && (
                <p id="sg-current-error" role="alert" className="text-xs text-rose-600 dark:text-rose-400 font-medium mt-1">
                  {errors.currentAmount.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="sg-date" className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                Target Date (Optional)
              </label>
              <input
                id="sg-date"
                type="date"
                {...register('targetDate')}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-background border border-input text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary touch-target"
              />
            </div>
            <div>
              <label htmlFor="sg-account" className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                Account (Optional)
              </label>
              <select
                id="sg-account"
                {...register('accountId')}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-background border border-input text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary touch-target"
              >
                <option value="">Any / Unlinked</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
              Icon &amp; Color
            </span>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {GOAL_ICONS.filter((ic) => AVAILABLE_CATEGORY_ICONS.includes(ic)).map((iconName) => (
                <button
                  key={iconName}
                  type="button"
                  onClick={() => setValue('icon', iconName)}
                  aria-label={`Choose ${iconName} icon`}
                  aria-pressed={selectedIcon === iconName}
                  className={`p-2 rounded-xl border transition-colors touch-target flex items-center justify-center ${
                    selectedIcon === iconName
                      ? 'border-primary bg-primary/10'
                      : 'border-border bg-card hover:bg-secondary'
                  }`}
                >
                  <CategoryIcon name={iconName} color={selectedColor} className="w-4 h-4" />
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1 flex-wrap">
              {GOAL_COLORS.map(({ hex, name }) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setValue('color', hex)}
                  aria-label={`Select color ${name}`}
                  aria-pressed={selectedColor === hex}
                  className="touch-target flex items-center justify-center rounded-xl"
                >
                  <span
                    className={`w-7 h-7 rounded-full border-2 transition-transform ${
                      selectedColor === hex ? 'border-foreground scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 px-5 rounded-2xl bg-[#315446] hover:bg-[#264338] text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 touch-target"
          >
            <Check className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
            <span>{editingGoal ? 'Update Savings Goal' : 'Create Savings Goal'}</span>
          </button>
        </form>
      </div>
    </dialog>
  );
}
