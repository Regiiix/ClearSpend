'use client';

import React from 'react';
import { ArrowDownRight, ArrowUpRight, Plus, Wallet } from 'lucide-react';
import { useFinance } from '@/context/FinanceContext';
import { formatCurrency, cn } from '@/lib/utils';

export function BalanceCard() {
  const { totalIncome, totalExpense, netBalance, currency, openAddModal } = useFinance();

  const savingsRate =
    totalIncome > 0
      ? Math.max(0, Math.round(((totalIncome - totalExpense) / totalIncome) * 100))
      : 0;

  return (
    <section
      aria-labelledby="balance-summary-heading"
      className="p-6 sm:p-7 rounded-3xl bg-card border border-border shadow-elevation relative overflow-hidden"
    >
      {/* Decorative subtle background gradient */}
      <div
        className="absolute -right-16 -top-16 w-56 h-56 rounded-full bg-primary/5 blur-3xl pointer-events-none"
        aria-hidden="true"
      />

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="p-1.5 rounded-lg bg-primary/10 text-primary">
              <Wallet className="w-4 h-4" aria-hidden="true" />
            </span>
            <h2 id="balance-summary-heading" className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
              Total Net Balance
            </h2>
          </div>

          {/* Large, highly legible typography (Fitts's & Hick's Law) */}
          <div className="flex items-baseline gap-3 flex-wrap">
            <span
              className={cn(
                'text-4xl sm:text-5xl font-black tracking-tight',
                netBalance >= 0 ? 'text-foreground' : 'text-expense'
              )}
            >
              {formatCurrency(netBalance, currency.symbol)}
            </span>
            {totalIncome > 0 && (
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                {savingsRate}% saved this period
              </span>
            )}
          </div>
        </div>

        {/* Quick Add CTA on Desktop */}
        <div className="hidden sm:block">
          <button
            type="button"
            onClick={() => openAddModal()}
            className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-primary hover:bg-primary-hover text-primary-foreground font-semibold text-sm shadow-md transition-all active:scale-95 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 touch-target"
            aria-label="Add transaction"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Transaction</span>
          </button>
        </div>
      </div>

      {/* Money In vs Money Out Metric Cards (Distinct accessible color-coding) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6 pt-6 border-t border-border">
        {/* Money In (Income) */}
        <div className="flex items-center gap-4 p-4 rounded-2xl bg-income-surface border border-emerald-200 dark:border-emerald-900/60">
          <div className="w-12 h-12 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
            <ArrowUpRight className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider">
              Money In
            </p>
            <p className="text-2xl font-bold text-emerald-950 dark:text-emerald-100 tracking-tight">
              +{formatCurrency(totalIncome, currency.symbol)}
            </p>
          </div>
        </div>

        {/* Money Out (Expense) */}
        <div className="flex items-center gap-4 p-4 rounded-2xl bg-expense-surface border border-rose-200 dark:border-rose-900/60">
          <div className="w-12 h-12 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-sm">
            <ArrowDownRight className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold text-rose-800 dark:text-rose-300 uppercase tracking-wider">
              Money Out
            </p>
            <p className="text-2xl font-bold text-rose-950 dark:text-rose-100 tracking-tight">
              -{formatCurrency(totalExpense, currency.symbol)}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
