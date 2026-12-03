'use client';

import React, { useEffect, useRef } from 'react';
import { useForm, Controller } from 'react-hook-form';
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

const GOAL_COLORS = ['#315446', '#247040', '#3D7068', '#476579', '#8F7E4F', '#7E5265'];
const GOAL_ICONS = ['PiggyBank', 'Shield', 'Plane', 'Home', 'GraduationCap', 'Laptop', 'Car', 'HeartPulse'];

interface SavingsGoalModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingGoal: SavingsGoal | null;
}

export function SavingsGoalModal({ isOpen, onClose, editingGoal }: SavingsGoalModalProps) {
  const { addSavingsGoal, updateSavingsGoal, accounts, currency } = useFinance();
  const { showToast } = useToast();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const nameRef = useRef<HTMLInputElement | null>(null);

  const {
    register,
    handleSubmit,
    control,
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

  const selectedIcon = watch('icon');
  const selectedColor = watch('color');

  useEffect(() => {
    if (isOpen) {
      if (editingGoal) {
        reset({
          name: editingGoal.name,
          targetAmount: editingGoal.targetAmount,
          currentAmount: editingGoal.currentAmount,
          targetDate: editingGoal.targetDate || '',
          accountId: editingGoal.accountId || '',
          icon: editingGoal.icon || 'PiggyBank',
          color: editingGoal.color || '#315446',
        });
      } else {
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
  }, [isOpen, editingGoal, accounts, reset]);

  if (!isOpen) return null;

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

  const onInvalid = () => {
    showToast({
      title: 'Validation Error',
      description: 'Please enter a goal name and a valid target amount greater than zero.',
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
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      aria-labelledby="savings-goal-modal-title"
      className="fixed inset-0 mt-auto mb-0 sm:m-auto z-50 w-full sm:max-w-md p-0 bg-transparent rounded-t-3xl sm:rounded-3xl shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm open:flex flex-col max-h-[92vh] overflow-hidden"
    >
      <div className="w-full bg-card text-card-foreground border border-border rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border bg-secondary/30">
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

        <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="p-5 sm:p-6 space-y-4 overflow-y-auto">
          <div>
            <label htmlFor="sg-name" className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
              Goal Name
            </label>
            <input
              id="sg-name"
              {...register('name')}
              ref={(e) => {
                register('name').ref(e);
                nameRef.current = e;
              }}
              type="text"
              placeholder="e.g. Emergency Fund, Home Downpayment"
              className="w-full px-4 py-2.5 rounded-2xl bg-background border border-input text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary touch-target"
              aria-invalid={!!errors.name}
            />
            {errors.name && (
              <p role="alert" className="text-xs text-rose-500 font-medium mt-1">
                {errors.name.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="sg-target" className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                Target ({currency.code})
              </label>
              <Controller
                name="targetAmount"
                control={control}
                render={({ field }) => (
                  <input
                    {...field}
                    id="sg-target"
                    type="number"
                    step="0.01"
                    min="1"
                    inputMode="decimal"
                    placeholder="50000"
                    value={field.value !== undefined ? field.value : ''}
                    onChange={(e) =>
                      field.onChange(e.target.value === '' ? undefined : parseFloat(e.target.value))
                    }
                    className="w-full px-4 py-2.5 rounded-2xl bg-background border border-input text-sm font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-primary touch-target tabular-nums"
                  />
                )}
              />
              {errors.targetAmount && (
                <p role="alert" className="text-xs text-rose-500 font-medium mt-1">
                  {errors.targetAmount.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="sg-current" className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                Saved So Far ({currency.code})
              </label>
              <Controller
                name="currentAmount"
                control={control}
                render={({ field }) => (
                  <input
                    {...field}
                    id="sg-current"
                    type="number"
                    step="0.01"
                    min="0"
                    inputMode="decimal"
                    placeholder="0"
                    value={field.value !== undefined ? field.value : 0}
                    onChange={(e) =>
                      field.onChange(e.target.value === '' ? 0 : parseFloat(e.target.value))
                    }
                    className="w-full px-4 py-2.5 rounded-2xl bg-background border border-input text-sm font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-primary touch-target tabular-nums"
                  />
                )}
              />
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
              Icon & Color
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
            <div className="flex items-center gap-2">
              {GOAL_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setValue('color', hex)}
                  aria-label={`Select color ${hex}`}
                  className={`w-7 h-7 rounded-full border-2 transition-transform ${
                    selectedColor === hex ? 'border-foreground scale-110' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: hex }}
                />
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
