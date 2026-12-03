'use client';

import React, { useState, memo } from 'react';
import Link from 'next/link';
import { useFinance } from '@/context/FinanceContext';
import { formatCurrency } from '@/lib/utils';
import { Target, CheckCircle, AlertTriangle, AlertCircle, PieChart as PieIcon, Table2 } from 'lucide-react';

export const EarningsGaugeCard = memo(function EarningsGaugeCard() {
  const { budgetGoals, currency, isPrivacyMode } = useFinance();
  const [viewMode, setViewMode] = useState<'chart' | 'table'>('chart');

  const totalBudgeted = budgetGoals.reduce((sum, g) => sum + g.limitAmount, 0);
  const totalSpentInBudgets = budgetGoals.reduce((sum, g) => sum + g.currentSpent, 0);
  const percentage = totalBudgeted > 0 ? Math.round((totalSpentInBudgets / totalBudgeted) * 100) : 0;
  const cappedArcPct = Math.min(Math.max(percentage, 0), 100);
  const remaining = totalBudgeted - totalSpentInBudgets;

  const isOver = totalBudgeted > 0 && totalSpentInBudgets > totalBudgeted;
  const isNear = !isOver && percentage >= 75;

  const maskOrFormat = (val: number) =>
    isPrivacyMode ? `${currency.symbol}••••••` : formatCurrency(val, currency.symbol);

  let statusLabel = 'On Track';
  let strokeColor = '#3D6657';
  let badgeClasses = 'bg-[#E8F5EC] text-[#247040] dark:bg-[#1C3325] dark:text-[#7DE0A2]';
  let StatusIcon = CheckCircle;

  if (budgetGoals.length === 0) {
    statusLabel = 'No Caps Set';
    strokeColor = '#7A9A8B';
    badgeClasses = 'bg-secondary text-muted-foreground';
  } else if (isOver) {
    statusLabel = 'Over Budget';
    strokeColor = '#B83838';
    badgeClasses = 'bg-[#FDECEC] text-[#C23C3C] dark:bg-[#381E22] dark:text-[#F3989B]';
    StatusIcon = AlertCircle;
  } else if (isNear) {
    statusLabel = 'Nearing Limit';
    strokeColor = '#D97706';
    badgeClasses = 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300';
    StatusIcon = AlertTriangle;
  }

  const screenReaderSummary =
    budgetGoals.length > 0
      ? `Monthly budget utilization is ${percentage}% (${statusLabel}). ${maskOrFormat(
          totalSpentInBudgets
        )} spent out of ${maskOrFormat(totalBudgeted)} total cap.`
      : 'No monthly budget targets set yet.';

  return (
    <article className="p-6 rounded-3xl bg-card shadow-soft-card border border-black/5 dark:border-white/5 flex flex-col justify-between h-full group hover:border-[#315446]/30 transition-all">
      <div>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-foreground">Monthly Budget</h2>
          <div className="flex items-center gap-1.5">
            {budgetGoals.length > 0 && (
              <div
                role="group"
                aria-label="Budget Gauge View Mode"
                className="flex items-center p-0.5 rounded-lg bg-secondary/70 border border-border/60"
              >
                <button
                  type="button"
                  onClick={() => setViewMode('chart')}
                  aria-pressed={viewMode === 'chart'}
                  aria-label="Budget gauge view"
                  className={`p-1 rounded-md transition-colors cursor-pointer ${
                    viewMode === 'chart'
                      ? 'bg-[#1B2321] text-white dark:bg-[#315446]'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <PieIcon className="w-3 h-3" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  aria-pressed={viewMode === 'table'}
                  aria-label="Budget table view"
                  className={`p-1 rounded-md transition-colors cursor-pointer ${
                    viewMode === 'table'
                      ? 'bg-[#1B2321] text-white dark:bg-[#315446]'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Table2 className="w-3 h-3" aria-hidden="true" />
                </button>
              </div>
            )}
            <Link
              href="/budget"
              className="text-[11px] font-bold text-[#315446] dark:text-[#7A9A8B] hover:underline inline-flex items-center gap-1"
              title="View budget benchmarks & category limits"
            >
              <Target className="w-3 h-3" aria-hidden="true" />
              <span>Budgets</span>
            </Link>
          </div>
        </div>

        <p className="sr-only" aria-live="polite">
          {screenReaderSummary}
        </p>

        <div className="flex items-center justify-between gap-2 mt-1.5">
          <p className="text-xs text-muted-foreground">Spent of Total Cap</p>
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${badgeClasses}`}>
            <StatusIcon className="w-3 h-3" aria-hidden="true" />
            <span>{statusLabel}</span>
          </span>
        </div>

        <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground mt-2 tabular-nums">
          {maskOrFormat(totalSpentInBudgets)}
        </p>
        <p className="text-xs text-muted-foreground mt-1 tabular-nums">
          {budgetGoals.length === 0
            ? 'Set category limits in Budgets'
            : isOver
              ? `Over cap by ${maskOrFormat(Math.abs(remaining))}`
              : `${maskOrFormat(remaining)} remaining of ${maskOrFormat(totalBudgeted)}`}
        </p>
      </div>

      {viewMode === 'chart' || budgetGoals.length === 0 ? (
        /* Semi-Circular SVG Arc Gauge */
        <div
          className="relative flex flex-col items-center justify-center pt-4"
          role="progressbar"
          aria-valuenow={cappedArcPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuetext={`${percentage}% of monthly budget spent (${statusLabel})`}
        >
          <svg width="150" height="85" viewBox="0 0 150 85" className="overflow-visible" aria-hidden="true">
            <path
              d="M 15 75 A 60 60 0 0 1 135 75"
              fill="none"
              stroke="currentColor"
              strokeWidth="14"
              strokeLinecap="round"
              className="text-secondary"
            />
            <path
              d="M 15 75 A 60 60 0 0 1 135 75"
              fill="none"
              stroke={strokeColor}
              strokeWidth="14"
              strokeLinecap="round"
              strokeDasharray={Math.PI * 60}
              strokeDashoffset={(Math.PI * 60) * (1 - cappedArcPct / 100)}
              className="transition-all duration-500 ease-out"
            />
          </svg>

          <div className="absolute bottom-2 text-center">
            <span className="text-2xl font-black text-foreground tabular-nums">{percentage}%</span>
          </div>
        </div>
      ) : (
        <div className="mt-3 max-h-28 overflow-y-auto rounded-xl border border-border/60">
          <table className="w-full text-left text-[11px]">
            <caption className="sr-only">Monthly Budget Utilization Table</caption>
            <thead>
              <tr className="border-b border-border/70 bg-secondary/50 text-muted-foreground">
                <th scope="col" className="py-1.5 px-2.5 font-bold">Category</th>
                <th scope="col" className="py-1.5 px-2.5 text-right font-bold">Used</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {budgetGoals.map((g) => {
                const pct = g.limitAmount > 0 ? Math.round((g.currentSpent / g.limitAmount) * 100) : 0;
                return (
                  <tr key={g.id}>
                    <td className="py-1.5 px-2.5 font-medium text-foreground truncate max-w-[110px]">
                      {g.category}
                    </td>
                    <td className="py-1.5 px-2.5 text-right font-bold tabular-nums text-foreground">
                      {pct}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </article>
  );
});
