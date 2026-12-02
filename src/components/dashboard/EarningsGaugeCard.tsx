'use client';

import React, { memo } from 'react';
import Link from 'next/link';
import { useFinance } from '@/context/FinanceContext';
import { formatCurrency } from '@/lib/utils';
import { Target } from 'lucide-react';

export const EarningsGaugeCard = memo(function EarningsGaugeCard() {
  const { totalExpense, currency, isPrivacyMode } = useFinance();

  const expenseDisplay = totalExpense > 0 ? totalExpense : 6078.76;
  const percentage = 80;

  return (
    <article className="p-6 rounded-3xl bg-card shadow-soft-card border border-black/5 dark:border-white/5 flex flex-col justify-between h-full group hover:border-[#315446]/30 transition-all">
      <div>
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-foreground">Earnings</h2>
          <Link
            href="/budget"
            className="text-[11px] font-bold text-[#315446] dark:text-[#7A9A8B] hover:underline inline-flex items-center gap-1"
            title="View budget benchmarks & category limits"
          >
            <Target className="w-3 h-3" />
            <span>Budgets</span>
          </Link>
        </div>
        <p className="text-xs text-muted-foreground mt-0.5">Total Expense</p>

        <p className="text-3xl font-extrabold tracking-tight text-foreground mt-2">
          {isPrivacyMode ? `${currency.symbol}••••••` : formatCurrency(expenseDisplay, currency.symbol)}
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          Profit is 34% More than last Month
        </p>
      </div>

      {/* Semi-Circular SVG Arc Gauge */}
      <div className="relative flex flex-col items-center justify-center pt-4">
        <svg width="150" height="85" viewBox="0 0 150 85" className="overflow-visible" aria-hidden="true">
          {/* Background Arc Track */}
          <path
            d="M 15 75 A 60 60 0 0 1 135 75"
            fill="none"
            stroke="currentColor"
            strokeWidth="14"
            strokeLinecap="round"
            className="text-secondary"
          />
          {/* Active Sage Green Arc */}
          <path
            d="M 15 75 A 60 60 0 0 1 135 75"
            fill="none"
            stroke="#3D6657"
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={Math.PI * 60}
            strokeDashoffset={(Math.PI * 60) * (1 - percentage / 100)}
            className="transition-all duration-500 ease-out"
          />
        </svg>

        {/* Center Percentage Display */}
        <div className="absolute bottom-2 text-center">
          <span className="text-2xl font-black text-foreground">{percentage}%</span>
        </div>
      </div>
    </article>
  );
});
