'use client';

import React, { memo } from 'react';
import Link from 'next/link';
import { useFinance } from '@/context/FinanceContext';
import { formatCurrency } from '@/lib/utils';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { PiggyBank, ArrowRight, Plus } from 'lucide-react';

export const SavingsGoalsWidget = memo(function SavingsGoalsWidget() {
  const { savingsGoals, currency, isPrivacyMode } = useFinance();

  const maskOrFormat = (val: number) =>
    isPrivacyMode ? `${currency.symbol}••••••` : formatCurrency(val, currency.symbol, 0);

  const totalSaved = savingsGoals.reduce((sum, g) => sum + g.currentAmount, 0);
  const totalTarget = savingsGoals.reduce((sum, g) => sum + g.targetAmount, 0);

  return (
    <article className="p-6 rounded-3xl bg-card shadow-soft-card border border-black/5 dark:border-white/5 flex flex-col justify-between h-full">
      <div className="flex items-center justify-between gap-2 mb-4">
        <div>
          <h2 className="text-base font-bold text-foreground">Savings Goals</h2>
          <p className="text-xs text-muted-foreground mt-0.5 tabular-nums">
            {savingsGoals.length > 0
              ? `${maskOrFormat(totalSaved)} of ${maskOrFormat(totalTarget)} saved`
              : 'Track funds for goals & emergencies'}
          </p>
        </div>

        <Link
          href="/savings"
          className="text-xs font-semibold text-[#315446] dark:text-[#9DC1B1] hover:underline flex items-center gap-1"
        >
          <span>Manage</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>

      {savingsGoals.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-6 text-center rounded-2xl border border-dashed border-border">
          <PiggyBank className="w-8 h-8 text-muted-foreground/40 mb-2" aria-hidden="true" />
          <p className="text-xs font-semibold text-foreground">No savings goals yet</p>
          <p className="text-[11px] text-muted-foreground mt-0.5 mb-3 max-w-[200px]">
            Create an emergency fund or purchase goal to track your progress.
          </p>
          <Link
            href="/savings"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-bold touch-target"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Goal</span>
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {savingsGoals.slice(0, 3).map((goal) => {
            const pct =
              goal.targetAmount > 0
                ? Math.round((goal.currentAmount / goal.targetAmount) * 100)
                : 0;
            const barWidth = Math.min(Math.max(pct, 0), 100);
            const color = goal.color || '#315446';

            return (
              <Link
                key={goal.id}
                href="/savings"
                className="block p-3 rounded-2xl bg-secondary/40 hover:bg-secondary/70 border border-border/50 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${color}22` }}
                    >
                      <CategoryIcon name={goal.icon || 'PiggyBank'} color={color} className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-foreground truncate">{goal.name}</p>
                      <p className="text-[11px] text-muted-foreground tabular-nums">
                        {maskOrFormat(goal.currentAmount)} / {maskOrFormat(goal.targetAmount)}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-extrabold text-foreground tabular-nums shrink-0">
                    {pct}%
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-valuenow={barWidth}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuetext={`${pct}% of ${goal.name} saved`}
                  className="w-full h-1.5 rounded-full bg-background mt-2 overflow-hidden"
                >
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${barWidth}%`, backgroundColor: color }}
                  />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </article>
  );
});
