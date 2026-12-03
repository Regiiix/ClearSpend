'use client';

import React, { memo } from 'react';
import { BudgetGoal } from '@/lib/types';
import { formatCurrency, getCategoryDetails, cn } from '@/lib/utils';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { useFinance } from '@/context/FinanceContext';
import { AlertTriangle, CheckCircle, AlertCircle, Edit2, Trash2 } from 'lucide-react';

interface BudgetProgressBarProps {
  goal: BudgetGoal;
  onEdit: (goal: BudgetGoal) => void;
  onDelete: (goal: BudgetGoal) => void;
}

export const BudgetProgressBar = memo(function BudgetProgressBar({ goal, onEdit, onDelete }: BudgetProgressBarProps) {
  const { currency, isPrivacyMode, customCategories } = useFinance();
  const cat = getCategoryDetails(goal.category, customCategories);

  const percentage =
    goal.limitAmount > 0 ? Math.round((goal.currentSpent / goal.limitAmount) * 100) : 0;
  const remaining = goal.limitAmount - goal.currentSpent;
  const isOver = goal.limitAmount > 0 && goal.currentSpent > goal.limitAmount;
  const isNear = !isOver && percentage >= 75;

  const maskOrFormat = (val: number) =>
    isPrivacyMode ? `${currency.symbol}••••••` : formatCurrency(val, currency.symbol);

  // Determine color and status indicator (color-blind friendly with explicit status label)
  let statusColor = 'bg-[#226E3F]';
  let badgeStyle = 'bg-[#E8F5EC] text-[#247040] dark:bg-[#1C3325] dark:text-[#7DE0A2] border-emerald-200 dark:border-emerald-800';
  let statusText = `${percentage}% used • On Track`;
  let StatusIcon = CheckCircle;

  if (isOver) {
    statusColor = 'bg-[#B83838]';
    badgeStyle = 'bg-[#FDECEC] text-[#C23C3C] dark:bg-[#381E22] dark:text-[#F3989B] border-rose-200 dark:border-rose-800';
    statusText = `Over by ${maskOrFormat(Math.abs(remaining))}`;
    StatusIcon = AlertCircle;
  } else if (isNear) {
    statusColor = 'bg-amber-500';
    badgeStyle = 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800';
    statusText = `${percentage}% used • Nearing Limit`;
    StatusIcon = AlertTriangle;
  }

  // Cap visual bar width between 0% and 100%
  const barWidth = Math.min(Math.max(percentage, 0), 100);

  return (
    <article
      aria-labelledby={`budget-goal-${goal.id}`}
      className="p-5 sm:p-6 rounded-3xl bg-card border border-black/5 dark:border-white/5 shadow-soft-card flex flex-col gap-4 hover:border-black/10 transition-all"
    >
      {/* Category header & actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: `${cat.color}20` }}
          >
            <CategoryIcon name={cat.icon} color={cat.color} className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 id={`budget-goal-${goal.id}`} className="font-bold text-sm text-foreground truncate">
              {goal.category}
            </h3>
            <p className="text-xs text-muted-foreground tabular-nums">
              Budget Cap: {maskOrFormat(goal.limitAmount)}
            </p>
          </div>
        </div>

        {/* Status Tag (Color-Blind Friendly Text + Icon) & Quick Actions */}
        <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto shrink-0">
          <span
            className={cn(
              'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border tabular-nums whitespace-nowrap',
              badgeStyle
            )}
          >
            <StatusIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{statusText}</span>
          </span>

          {/* Quick Actions */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onEdit(goal)}
              className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary focus-visible:ring-2 focus-visible:ring-primary touch-target flex items-center justify-center"
              aria-label={`Edit ${goal.category} budget limit`}
              title="Edit Budget Target"
            >
              <Edit2 className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(goal)}
              className="p-2 rounded-xl text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 focus-visible:ring-2 focus-visible:ring-rose-500 touch-target flex items-center justify-center"
              aria-label={`Delete ${goal.category} budget limit`}
              title="Remove Budget Target"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Accessible Progress Bar */}
      <div>
        <div
          role="progressbar"
          aria-valuenow={barWidth}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuetext={`${percentage}% of ${goal.category} budget spent`}
          className="w-full h-3 rounded-full bg-secondary overflow-hidden relative"
        >
          <div
            className={cn('h-full transition-all duration-300 rounded-full', statusColor)}
            style={{ width: `${barWidth}%` }}
          />
        </div>

        {/* Supporting text under progress bar */}
        <div className="flex items-center justify-between text-xs text-muted-foreground mt-2 tabular-nums">
          <span>
            Spent: <strong className="text-foreground">{maskOrFormat(goal.currentSpent)}</strong>
          </span>
          <span>
            {isOver ? (
              <span className="text-[#B83838] dark:text-[#F3989B] font-bold">
                {maskOrFormat(Math.abs(remaining))} over limit
              </span>
            ) : (
              <span>
                <strong className="text-foreground">{maskOrFormat(remaining)}</strong> left
              </span>
            )}
          </span>
        </div>
      </div>
    </article>
  );
});
