'use client';

import React, { useState } from 'react';
import { useFinance } from '@/context/FinanceContext';
import { useConfirmation } from '@/context/ConfirmationContext';
import { BudgetProgressBar } from '@/components/budget/BudgetProgressBar';
import { BudgetModal } from '@/components/budget/BudgetModal';
import { BudgetGoal } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';
import { PlusCircle, Target, ShieldCheck, AlertTriangle } from 'lucide-react';

function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  if (!y || !m) return ym;
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

export default function BudgetPage() {
  const {
    budgetGoals,
    deleteBudgetGoal,
    currency,
    isPrivacyMode,
    selectedMonth,
    setSelectedMonth,
    availableMonths,
  } = useFinance();
  const { confirmAction } = useConfirmation();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<BudgetGoal | null>(null);

  const handleOpenAdd = () => {
    setEditingGoal(null);
    setIsModalOpen(true);
  };

  const handleEdit = (goal: BudgetGoal) => {
    setEditingGoal(goal);
    setIsModalOpen(true);
  };

  const handleDeleteWithConfirmation = (goal: BudgetGoal) => {
    const capDisplay = isPrivacyMode
      ? `${currency.symbol}••••••`
      : formatCurrency(goal.limitAmount, currency.symbol);
    confirmAction({
      title: 'Remove Budget Target?',
      description: `Are you sure you want to delete the spending cap of ${capDisplay} for ${goal.category}?`,
      confirmLabel: 'Remove Target',
      cancelLabel: 'Keep Target',
      isDestructive: true,
      onConfirm: () => {
        deleteBudgetGoal(goal.id);
      },
    });
  };

  // High-level budget statistics
  const totalBudgeted = budgetGoals.reduce((sum, b) => sum + b.limitAmount, 0);
  const totalSpentInBudgets = budgetGoals.reduce((sum, b) => sum + b.currentSpent, 0);
  const totalRemaining = totalBudgeted - totalSpentInBudgets;
  const overallPercentage =
    totalBudgeted > 0 ? Math.round((totalSpentInBudgets / totalBudgeted) * 100) : 0;

  const overBudgetCount = budgetGoals.filter((b) => b.currentSpent > b.limitAmount).length;
  const nearLimitCount = budgetGoals.filter(
    (b) =>
      b.limitAmount > 0 &&
      b.currentSpent <= b.limitAmount &&
      b.currentSpent / b.limitAmount >= 0.75
  ).length;

  const maskOrFormat = (val: number) =>
    isPrivacyMode ? `${currency.symbol}••••••` : formatCurrency(val, currency.symbol);

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
            Budget Goals & Limits
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Set spending guardrails to reduce overspending and maintain healthy cash reserves.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div>
            <label htmlFor="budget-month-select" className="sr-only">
              Select budget period
            </label>
            <select
              id="budget-month-select"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-3.5 py-3 bg-card border border-border rounded-2xl text-xs font-semibold text-foreground focus-visible:ring-2 focus-visible:ring-primary focus:outline-none touch-target shadow-sm"
            >
              {availableMonths.map((ym) => (
                <option key={ym} value={ym}>
                  {formatMonthLabel(ym)}
                </option>
              ))}
              <option value="all">All Time</option>
            </select>
          </div>

          <button
            type="button"
            onClick={handleOpenAdd}
            className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#315446] hover:bg-[#264338] text-white font-bold text-sm shadow-md transition-all active:scale-95 touch-target focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <PlusCircle className="w-5 h-5" aria-hidden="true" />
            <span>Set Budget Target</span>
          </button>
        </div>
      </div>

      {/* Aggregate Overview Card */}
      <div className="p-6 sm:p-7 rounded-3xl bg-card shadow-soft-card border border-black/5 dark:border-white/5 grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Total Budgeted Cap
          </p>
          <p className="text-3xl font-black text-foreground mt-1 tabular-nums">
            {maskOrFormat(totalBudgeted)}
          </p>
          <p className="text-xs text-muted-foreground mt-1 tabular-nums">
            Across {budgetGoals.length} {budgetGoals.length === 1 ? 'category' : 'categories'}
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Total Spent
          </p>
          <p className="text-3xl font-black text-[#B83838] dark:text-[#F3989B] mt-1 tabular-nums">
            {maskOrFormat(totalSpentInBudgets)}
          </p>
          <p className="text-xs text-muted-foreground mt-1 tabular-nums">
            {overallPercentage}% of total budgeted funds
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Budget Health
          </p>
          <div className="flex items-center gap-2 mt-2">
            {overBudgetCount > 0 ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#FDECEC] text-[#C23C3C] dark:bg-[#381E22] dark:text-[#F3989B] border border-rose-200 dark:border-rose-800">
                <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{overBudgetCount} Over Budget</span>
              </span>
            ) : nearLimitCount > 0 ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{nearLimitCount} Nearing Limit</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#E8F5EC] text-[#247040] dark:bg-[#1C3325] dark:text-[#7DE0A2] border border-emerald-200 dark:border-emerald-800">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>All Budgets On Track</span>
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-2 tabular-nums">
            {totalRemaining < 0 ? 'Over cap by: ' : 'Remaining reserve: '}
            <strong className="text-foreground">
              {maskOrFormat(Math.abs(totalRemaining))}
            </strong>
          </p>
        </div>
      </div>

      {/* Category Progress Bars List */}
      <section aria-labelledby="budget-categories-heading" className="space-y-4">
        <h2 id="budget-categories-heading" className="text-lg font-bold text-foreground">
          Category Progress Bars
        </h2>

        {budgetGoals.length === 0 ? (
          <div className="p-12 text-center rounded-3xl border border-dashed border-border bg-card/50 flex flex-col items-center justify-center shadow-sm">
            <Target className="w-12 h-12 text-muted-foreground/40 mb-3" aria-hidden="true" />
            <h3 className="text-base font-bold text-foreground">No budget targets set</h3>
            <p className="text-xs text-muted-foreground max-w-sm mt-1 mb-5">
              Create monthly spending caps for your frequent categories to monitor overspending.
            </p>
            <button
              type="button"
              onClick={handleOpenAdd}
              className="px-4 py-2.5 rounded-xl bg-[#315446] text-white text-xs font-bold shadow touch-target"
            >
              Add First Budget Cap
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {budgetGoals.map((goal) => (
              <BudgetProgressBar
                key={goal.id}
                goal={goal}
                onEdit={handleEdit}
                onDelete={handleDeleteWithConfirmation}
              />
            ))}
          </div>
        )}
      </section>

      {/* Add / Edit Budget Goal Modal */}
      <BudgetModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        editingGoal={editingGoal}
      />
    </div>
  );
}
