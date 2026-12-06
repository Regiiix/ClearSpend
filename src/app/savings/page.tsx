'use client';

import React, { useState } from 'react';
import { useFinance } from '@/context/FinanceContext';
import { useConfirmation } from '@/context/ConfirmationContext';
import { SavingsGoal } from '@/lib/types';
import { formatCurrency, formatDate } from '@/lib/utils';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { SavingsGoalModal } from '@/components/savings/SavingsGoalModal';
import {
  PlusCircle,
  PiggyBank,
  Edit2,
  Trash2,
  Plus,
  Minus,
  CheckCircle2,
  Calendar,
} from 'lucide-react';

const DEPOSIT_PRESETS = [500, 1000, 5000];

export default function SavingsPage() {
  const {
    savingsGoals,
    accounts,
    deleteSavingsGoal,
    contributeToSavingsGoal,
    currency,
    isPrivacyMode,
  } = useFinance();
  const { confirmAction } = useConfirmation();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [syncEnabled, setSyncEnabled] = useState<Record<string, boolean>>({});
  const [syncAccountIds, setSyncAccountIds] = useState<Record<string, string>>({});

  const maskOrFormat = (val: number) =>
    isPrivacyMode ? `${currency.symbol}••••••` : formatCurrency(val, currency.symbol);

  const totalSaved = savingsGoals.reduce((sum, g) => sum + g.currentAmount, 0);
  const totalTarget = savingsGoals.reduce((sum, g) => sum + g.targetAmount, 0);
  const overallPct = totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0;

  const handleDelete = (goal: SavingsGoal) => {
    confirmAction({
      title: 'Remove Savings Goal?',
      description: `Delete "${goal.name}" from your savings goals?`,
      confirmLabel: 'Remove Goal',
      cancelLabel: 'Keep Goal',
      isDestructive: true,
      onConfirm: () => deleteSavingsGoal(goal.id),
    });
  };

  const getGoalSyncAccountId = (goal: SavingsGoal): string | undefined => {
    if (!syncEnabled[goal.id] || accounts.length === 0) return undefined;
    if (syncAccountIds[goal.id]) return syncAccountIds[goal.id];
    const alt = accounts.find((a) => a.id !== goal.accountId);
    return alt?.id || accounts[0]?.id;
  };

  const handleAdjust = (goal: SavingsGoal, sign: 1 | -1) => {
    const raw = amounts[goal.id] || '';
    const parsed = parseFloat(raw);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    const syncAccId = getGoalSyncAccountId(goal);
    contributeToSavingsGoal(goal.id, sign * parsed, syncAccId ? { syncWithAccountId: syncAccId } : undefined);
    setAmounts((prev) => ({ ...prev, [goal.id]: '' }));
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
            Savings Goals
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Track emergency funds, major purchases, and personal milestones stored locally on your device.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingGoal(null);
            setIsModalOpen(true);
          }}
          className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#315446] hover:bg-[#264338] text-white font-bold text-sm shadow-md transition-all active:scale-95 touch-target focus-visible:ring-2 focus-visible:ring-primary self-start sm:self-auto"
        >
          <PlusCircle className="w-5 h-5" aria-hidden="true" />
          <span>New Savings Goal</span>
        </button>
      </div>

      {/* Overview Card */}
      <div className="p-6 sm:p-7 rounded-3xl bg-card shadow-soft-card border border-black/5 dark:border-white/5 grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Total Saved
          </p>
          <p className="text-3xl font-black text-[#226E3F] dark:text-[#7DE0A2] mt-1 tabular-nums">
            {maskOrFormat(totalSaved)}
          </p>
          <p className="text-xs text-muted-foreground mt-1 tabular-nums">
            Across {savingsGoals.length} active {savingsGoals.length === 1 ? 'goal' : 'goals'}
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Combined Target
          </p>
          <p className="text-3xl font-black text-foreground mt-1 tabular-nums">
            {maskOrFormat(totalTarget)}
          </p>
          <p className="text-xs text-muted-foreground mt-1 tabular-nums">
            Remaining: {maskOrFormat(Math.max(0, totalTarget - totalSaved))}
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Overall Progress
          </p>
          <p className="text-3xl font-black text-foreground mt-1 tabular-nums">
            {overallPct}%
          </p>
          <div
            role="progressbar"
            aria-valuenow={Math.min(Math.max(overallPct, 0), 100)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuetext={`${overallPct}% of combined savings goals achieved`}
            className="w-full h-2 rounded-full bg-secondary mt-2 overflow-hidden"
          >
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${Math.min(Math.max(overallPct, 0), 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Goals Grid */}
      {savingsGoals.length === 0 ? (
        <div className="p-12 text-center rounded-3xl border border-dashed border-border bg-card/50 flex flex-col items-center justify-center shadow-sm">
          <PiggyBank className="w-12 h-12 text-muted-foreground/40 mb-3" aria-hidden="true" />
          <h2 className="text-base font-bold text-foreground">No savings goals yet</h2>
          <p className="text-xs text-muted-foreground max-w-sm mt-1 mb-5">
            Set a target for your emergency fund, upcoming trip, or big purchase and record deposits anytime.
          </p>
          <button
            type="button"
            onClick={() => {
              setEditingGoal(null);
              setIsModalOpen(true);
            }}
            className="px-4 py-2.5 rounded-xl bg-[#315446] text-white text-xs font-bold shadow touch-target"
          >
            Create First Savings Goal
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {savingsGoals.map((goal) => {
            const pct =
              goal.targetAmount > 0
                ? Math.round((goal.currentAmount / goal.targetAmount) * 100)
                : 0;
            const barWidth = Math.min(Math.max(pct, 0), 100);
            const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);
            const isComplete = goal.currentAmount >= goal.targetAmount;
            const color = goal.color || '#315446';
            const linkedAccount = accounts.find((a) => a.id === goal.accountId);
            const rawVal = amounts[goal.id] || '';
            const parsedVal = parseFloat(rawVal);
            const hasValidCustomAmount = Number.isFinite(parsedVal) && parsedVal > 0;
            const defaultSyncAccId =
              accounts.find((a) => a.id !== goal.accountId)?.id || accounts[0]?.id || '';
            const selectedSyncAccId = syncAccountIds[goal.id] || defaultSyncAccId;
            const isSyncChecked = Boolean(syncEnabled[goal.id] && accounts.length > 0);

            return (
              <article
                key={goal.id}
                aria-labelledby={`goal-heading-${goal.id}`}
                className="p-6 rounded-3xl bg-card shadow-soft-card border border-black/5 dark:border-white/5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div
                      className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${color}22` }}
                    >
                      <CategoryIcon name={goal.icon || 'PiggyBank'} color={color} className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h2 id={`goal-heading-${goal.id}`} className="text-base font-bold text-foreground truncate">
                        {goal.name}
                      </h2>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground flex-wrap mt-0.5">
                        {isComplete && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E8F5EC] text-[#247040] dark:bg-[#1C3325] dark:text-[#7DE0A2]">
                            <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                            <span>Funded</span>
                          </span>
                        )}
                        {linkedAccount && <span className="truncate">{linkedAccount.name}</span>}
                        {goal.targetDate && (
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3 h-3" aria-hidden="true" />
                            Target {formatDate(goal.targetDate)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingGoal(goal);
                        setIsModalOpen(true);
                      }}
                      className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary touch-target flex items-center justify-center"
                      aria-label={`Edit ${goal.name}`}
                    >
                      <Edit2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(goal)}
                      className="p-2 rounded-xl text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 touch-target flex items-center justify-center"
                      aria-label={`Delete ${goal.name}`}
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div>
                  <div className="flex items-baseline justify-between text-xs mb-2 tabular-nums">
                    <span>
                      <strong className="text-base font-extrabold text-foreground">
                        {maskOrFormat(goal.currentAmount)}
                      </strong>{' '}
                      <span className="text-muted-foreground">of {maskOrFormat(goal.targetAmount)}</span>
                    </span>
                    <span className="font-bold text-foreground">{pct}%</span>
                  </div>

                  <div
                    role="progressbar"
                    aria-valuenow={barWidth}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuetext={`${pct}% of ${goal.name} saved`}
                    className="w-full h-3 rounded-full bg-secondary overflow-hidden"
                  >
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${barWidth}%`, backgroundColor: color }}
                    />
                  </div>

                  <p className="text-[11px] text-muted-foreground mt-1.5 tabular-nums">
                    {isComplete
                      ? 'Goal target reached!'
                      : `${maskOrFormat(remaining)} still needed`}
                  </p>
                </div>

                {/* 2-Row Quick Deposit Footer: 1-Tap Presets + Custom Input */}
                <div className="space-y-2.5 pt-3 border-t border-border">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] font-semibold text-muted-foreground mr-1">
                      Quick add:
                    </span>
                    {DEPOSIT_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          const syncAccId = getGoalSyncAccountId(goal);
                          contributeToSavingsGoal(
                            goal.id,
                            preset,
                            syncAccId ? { syncWithAccountId: syncAccId } : undefined
                          );
                        }}
                        aria-label={`Quick deposit ${preset} to ${goal.name}`}
                        className="px-2.5 py-1.5 rounded-xl bg-secondary hover:bg-primary/10 hover:text-primary dark:hover:text-accent-foreground text-xs font-bold text-foreground transition-colors tabular-nums"
                      >
                        +{currency.symbol}{preset.toLocaleString()}
                      </button>
                    ))}
                  </div>

                  {accounts.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <label className="inline-flex items-center gap-1.5 font-medium text-muted-foreground hover:text-foreground cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={isSyncChecked}
                          onChange={(e) =>
                            setSyncEnabled((prev) => ({ ...prev, [goal.id]: e.target.checked }))
                          }
                          aria-label={`Sync with account for ${goal.name}`}
                          className="w-3.5 h-3.5 rounded border-input accent-[#315446]"
                        />
                        <span>Sync with account</span>
                      </label>
                      {isSyncChecked && (
                        <select
                          aria-label={`Account to sync with ${goal.name}`}
                          value={selectedSyncAccId}
                          onChange={(e) =>
                            setSyncAccountIds((prev) => ({ ...prev, [goal.id]: e.target.value }))
                          }
                          className="px-2.5 py-1 rounded-xl bg-background border border-input text-[11px] font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                        >
                          {accounts.map((acc) => (
                            <option key={acc.id} value={acc.id}>
                              {acc.name}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                    <label htmlFor={`adjust-${goal.id}`} className="sr-only">
                      Deposit or withdraw amount for {goal.name}
                    </label>
                    <input
                      id={`adjust-${goal.id}`}
                      type="text"
                      inputMode="decimal"
                      placeholder={`Custom amount (${currency.symbol})`}
                      value={rawVal}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val !== '' && !/^\d*\.?\d*$/.test(val)) return;
                        setAmounts((prev) => ({ ...prev, [goal.id]: val }));
                      }}
                      className="flex-1 min-w-[120px] px-3 py-2 rounded-xl bg-background border border-input text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary touch-target tabular-nums"
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleAdjust(goal, 1)}
                        disabled={!hasValidCustomAmount}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#315446] hover:bg-[#264338] text-white text-xs font-bold shadow-sm touch-target disabled:opacity-45"
                        aria-label={`Deposit to ${goal.name}`}
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Deposit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAdjust(goal, -1)}
                        disabled={!hasValidCustomAmount || goal.currentAmount <= 0}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-secondary hover:bg-secondary/80 text-foreground text-xs font-semibold touch-target disabled:opacity-45"
                        aria-label={`Withdraw from ${goal.name}`}
                      >
                        <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Withdraw</span>
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {isModalOpen ? (
        <SavingsGoalModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          editingGoal={editingGoal}
        />
      ) : null}
    </div>
  );
}
