'use client';

import React, { memo } from 'react';
import Link from 'next/link';
import { useFinance } from '@/context/FinanceContext';
import { formatCurrency } from '@/lib/utils';
import { ArrowDownRight, ArrowUpRight, Receipt, Wallet } from 'lucide-react';

export const MetricCardsRow = memo(function MetricCardsRow() {
  const {
    totalExpense,
    totalIncome,
    netBalance,
    previousMonthComparison,
    currency,
    transactions,
    budgetGoals,
    spendingByCategory,
    isPrivacyMode,
    selectedMonth,
  } = useFinance();

  const displayCurrency = (val: number, decimals = 2) => {
    if (isPrivacyMode) return `${currency.symbol}••••••`;
    const sign = val < 0 ? '-' : '';
    return `${sign}${formatCurrency(Math.abs(val), currency.symbol, decimals)}`;
  };

  const savingsRate =
    totalIncome > 0
      ? Math.max(0, Math.round(((totalIncome - totalExpense) / totalIncome) * 100))
      : 0;

  const topCategories = spendingByCategory.slice(0, 5);
  const maxCatAmount = topCategories[0]?.amount || 1;
  const barHeights = [0, 1, 2, 3, 4].map((idx) => {
    const item = topCategories[idx];
    if (!item || totalExpense <= 0) return 20;
    return Math.max(24, Math.round((item.amount / maxCatAmount) * 100));
  });

  const periodTag = selectedMonth === 'all' ? 'All time' : 'This period';

  return (
    <section
      aria-label="Key Financial Metrics"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5"
    >
      {/* 1. Money Out (Expense) */}
      <Link
        href="/transactions?type=expense"
        className="p-5 rounded-3xl bg-card shadow-soft-card border border-black/5 dark:border-white/5 flex items-center justify-between hover:border-[#315446]/40 transition-all hover:scale-[1.01] active:scale-[0.99] group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        title="Click to view and audit Money Out transactions"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <ArrowDownRight className="w-3.5 h-3.5 text-expense shrink-0" aria-hidden="true" />
            <p className="text-xs font-semibold text-muted-foreground group-hover:text-primary transition-colors">
              Money Out
            </p>
          </div>
          <p className="text-2xl font-bold tracking-tight text-foreground mt-1 tabular-nums truncate">
            {displayCurrency(totalExpense)}
          </p>
          <p className="text-[11px] text-muted-foreground mt-0.5 tabular-nums">
            {previousMonthComparison.expenseDeltaPct !== null
              ? `${previousMonthComparison.expenseDeltaPct > 0 ? '+' : ''}${previousMonthComparison.expenseDeltaPct}% vs. last month`
              : `${spendingByCategory.length} expense ${spendingByCategory.length === 1 ? 'category' : 'categories'}`}
          </p>
        </div>

        <div className="flex items-end gap-1 h-9 px-1 shrink-0" aria-hidden="true">
          {barHeights.map((pct, i) => (
            <span
              key={i}
              className={`w-1.5 rounded-full transition-all ${
                totalExpense > 0
                  ? i % 2 === 0
                    ? 'bg-[#3D6657]'
                    : 'bg-[#7A9A8B]/60'
                  : 'bg-muted'
              }`}
              style={{ height: `${pct}%` }}
            />
          ))}
        </div>
      </Link>

      {/* 2. Money In (Income) */}
      <Link
        href="/transactions?type=income"
        className="p-5 rounded-3xl bg-card shadow-soft-card border border-black/5 dark:border-white/5 flex items-center justify-between hover:border-[#315446]/40 transition-all hover:scale-[1.01] active:scale-[0.99] group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        title="Click to view all Money In transactions"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-income-surface text-income flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <ArrowUpRight className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-muted-foreground group-hover:text-primary transition-colors">
              Money In
            </p>
            <p className="text-2xl font-bold tracking-tight text-foreground mt-0.5 tabular-nums truncate">
              {displayCurrency(totalIncome)}
            </p>
            <p className="text-[11px] text-muted-foreground mt-0.5 tabular-nums">
              {previousMonthComparison.incomeDeltaPct !== null
                ? `${previousMonthComparison.incomeDeltaPct > 0 ? '+' : ''}${previousMonthComparison.incomeDeltaPct}% vs. last month`
                : periodTag}
            </p>
          </div>
        </div>
      </Link>

      {/* 3. Signature Sage Net Worth Card (All-Time) */}
      <Link
        href="/transactions"
        className="p-5 rounded-3xl bg-primary text-primary-foreground shadow-soft-card border border-primary flex items-center justify-between relative overflow-hidden hover:bg-primary-hover transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
        title="Click to review complete ledger and net worth"
      >
        <div className="min-w-0">
          <p className="text-xs font-semibold text-primary-foreground/85">Net Worth</p>
          <p className="text-2xl font-bold tracking-tight text-primary-foreground mt-1 tabular-nums truncate">
            {displayCurrency(netBalance)}
          </p>
          {totalIncome > 0 && (
            <p className="text-[11px] text-primary-foreground/80 mt-0.5 tabular-nums">
              {savingsRate}% saved {selectedMonth === 'all' ? 'overall' : 'this period'}
            </p>
          )}
        </div>
        <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
          <Wallet className="w-5 h-5 text-white" aria-hidden="true" />
        </div>
      </Link>

      {/* 4. Total Records Card */}
      <Link
        href="/transactions"
        className="p-5 rounded-3xl bg-card shadow-soft-card border border-black/5 dark:border-white/5 flex items-center justify-between hover:border-[#315446]/40 transition-all hover:scale-[1.01] active:scale-[0.99] group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        title="Click to view all recorded transactions"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center text-muted-foreground shrink-0 group-hover:bg-[#315446]/10 group-hover:text-[#315446] dark:group-hover:text-[#9DC1B1] transition-colors">
            <Receipt className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-muted-foreground group-hover:text-primary transition-colors">
              Total Records
            </p>
            <p className="text-2xl font-bold tracking-tight text-foreground mt-0.5 tabular-nums">
              {transactions.length}
            </p>
            <p className="text-[11px] text-muted-foreground mt-0.5 tabular-nums">
              {budgetGoals.length} active {budgetGoals.length === 1 ? 'budget' : 'budgets'}
            </p>
          </div>
        </div>
      </Link>
    </section>
  );
});
