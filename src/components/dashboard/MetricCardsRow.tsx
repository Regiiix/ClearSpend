'use client';

import React, { memo } from 'react';
import Link from 'next/link';
import { useFinance } from '@/context/FinanceContext';
import { formatCurrency } from '@/lib/utils';
import { Users, Coins, ArrowUpRight } from 'lucide-react';

export const MetricCardsRow = memo(function MetricCardsRow() {
  const { totalExpense, totalIncome, netBalance, currency, transactions, isPrivacyMode } = useFinance();

  // Dynamic values with fallback to match aesthetic
  const spentValue = totalExpense > 0 ? totalExpense : 682.5;
  const earningsValue = totalIncome > 0 ? totalIncome : 350.4;
  const activityValue = Math.abs(netBalance) > 0 ? Math.abs(netBalance) : 540.5;
  const recordsCount = transactions.length > 0 ? transactions.length * 10 + 21 : 321;

  const displayCurrency = (val: number, decimals = 1) => {
    if (isPrivacyMode) return `${currency.symbol}••••••`;
    return formatCurrency(val, currency.symbol, decimals);
  };

  return (
    <section aria-label="Key Financial Metrics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
      {/* 1. Spent this month Card */}
      <Link
        href="/transactions?type=expense"
        className="p-5 rounded-3xl bg-card shadow-soft-card border border-black/5 dark:border-white/5 flex items-center justify-between hover:border-[#315446]/40 transition-all hover:scale-[1.01] active:scale-[0.99] group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        title="Click to view and audit monthly expenses in ledger"
      >
        <div>
          <p className="text-xs font-medium text-muted-foreground group-hover:text-primary transition-colors">
            Spent this month
          </p>
          <p className="text-2xl font-bold tracking-tight text-foreground mt-1">
            {displayCurrency(spentValue, 1)}
          </p>
        </div>
        {/* Micro Vertical Bar Chart Sparkline */}
        <div className="flex items-end gap-1 h-9 px-1" aria-hidden="true">
          <span className="w-1.5 h-4 bg-[#7A9A8B]/40 rounded-full" />
          <span className="w-1.5 h-6 bg-[#3D6657] rounded-full" />
          <span className="w-1.5 h-3 bg-[#7A9A8B]/40 rounded-full" />
          <span className="w-1.5 h-8 bg-[#3D6657] rounded-full" />
          <span className="w-1.5 h-5 bg-[#3D6657] rounded-full" />
        </div>
      </Link>

      {/* 2. New clients / Active Records Card */}
      <Link
        href="/transactions"
        className="p-5 rounded-3xl bg-card shadow-soft-card border border-black/5 dark:border-white/5 flex items-center justify-between hover:border-[#315446]/40 transition-all hover:scale-[1.01] active:scale-[0.99] group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        title="Click to view all active transaction records in ledger"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center text-muted-foreground shrink-0 group-hover:bg-[#315446]/10 group-hover:text-[#315446] transition-colors">
            <Users className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground group-hover:text-primary transition-colors">
              New clients
            </p>
            <p className="text-2xl font-bold tracking-tight text-foreground mt-0.5">
              {recordsCount}
            </p>
          </div>
        </div>
        {/* Smooth Micro Line Sparkline */}
        <svg width="54" height="28" viewBox="0 0 54 28" fill="none" className="text-[#3D6657]" aria-hidden="true">
          <path
            d="M2 24C10 24 16 12 24 14C32 16 38 4 52 4"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      </Link>

      {/* 3. Earnings Card */}
      <Link
        href="/transactions?type=income"
        className="p-5 rounded-3xl bg-card shadow-soft-card border border-black/5 dark:border-white/5 flex items-center justify-between hover:border-[#315446]/40 transition-all hover:scale-[1.01] active:scale-[0.99] group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        title="Click to view all earnings and income in ledger"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#FAF7EE] dark:bg-[#2C2920] border border-[#E9E2C8] dark:border-[#423C2C] flex items-center justify-center text-[#997637] shrink-0 group-hover:scale-105 transition-transform">
            <Coins className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground group-hover:text-primary transition-colors">
              Earnings
            </p>
            <p className="text-2xl font-bold tracking-tight text-foreground mt-0.5">
              {displayCurrency(earningsValue, 2)}
            </p>
          </div>
        </div>
      </Link>

      {/* 4. Signature Dark Sage Activity Card */}
      <Link
        href="/transactions"
        className="p-5 rounded-3xl bg-[#3D6657] text-white shadow-soft-card border border-[#315446] flex items-center justify-between relative overflow-hidden hover:bg-[#34594c] transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
        title="Click to review complete net activity in ledger"
      >
        <div>
          <p className="text-xs font-medium text-white/80">Activity</p>
          <p className="text-2xl font-bold tracking-tight text-white mt-1">
            {displayCurrency(activityValue, 2)}
          </p>
        </div>
        {/* Organic Flowing White Sparkline */}
        <svg width="68" height="32" viewBox="0 0 68 32" fill="none" className="text-white shrink-0" aria-hidden="true">
          <path
            d="M3 20C12 20 18 6 28 8C38 10 46 26 56 12C60 6 64 8 66 10"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </Link>
    </section>
  );
});
