'use client';

import React, { useState } from 'react';
import { useFinance } from '@/context/FinanceContext';
import { formatCurrency } from '@/lib/utils';
import { MetricCardsRow } from '@/components/dashboard/MetricCardsRow';
import { BalanceTrajectoryCard } from '@/components/dashboard/BalanceTrajectoryCard';
import { EarningsGaugeCard } from '@/components/dashboard/EarningsGaugeCard';
import { ProfileCard } from '@/components/dashboard/ProfileCard';
import { WalletCardsWidget } from '@/components/dashboard/WalletCardsWidget';
import { TransfersWidget } from '@/components/dashboard/TransfersWidget';
import { SecurityCard } from '@/components/dashboard/SecurityCard';
import { SpendingChart } from '@/components/dashboard/SpendingChart';
import { ChevronDown, ChevronUp, PieChart as PieIcon, CheckCircle2, X } from 'lucide-react';

export default function DashboardPage() {
  const { lastAddedTx, clearLastAddedTx, currency, isPrivacyMode } = useFinance();
  const [showCategoryBreakdown, setShowCategoryBreakdown] = useState(true);

  return (
    <div className="space-y-5 sm:space-y-6 animate-in fade-in duration-300">
      {/* High-Visibility Success Notification Banner for Newly Recorded Transaction */}
      {lastAddedTx && (
        <div
          role="status"
          aria-live="polite"
          className="p-4 sm:p-5 rounded-3xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 text-emerald-950 dark:text-emerald-100 flex items-start justify-between gap-4 shadow-sm animate-in fade-in slide-in-from-top-2 duration-200"
        >
          <div className="flex items-start gap-3.5">
            <div className="w-9 h-9 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
              <CheckCircle2 className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
            </div>
            <div>
              <p className="font-extrabold text-sm sm:text-base text-emerald-950 dark:text-emerald-100">
                New Transaction Recorded Successfully!
              </p>
              <p className="text-xs sm:text-sm text-emerald-800 dark:text-emerald-300 mt-1">
                Recorded <strong className="font-bold underline tabular-nums">{isPrivacyMode ? `${currency.symbol}••••••` : formatCurrency(lastAddedTx.amount, currency.symbol)}</strong> under {lastAddedTx.category} ({lastAddedTx.type === 'income' ? 'Money In' : 'Money Out'}{lastAddedTx.note ? ` • "${lastAddedTx.note}"` : ''}).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={clearLastAddedTx}
            className="p-1.5 rounded-xl text-emerald-800 hover:text-emerald-950 dark:text-emerald-300 dark:hover:text-emerald-100 hover:bg-emerald-100 dark:hover:bg-emerald-900 transition-colors"
            aria-label="Dismiss transaction notification"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* ROW 1: 4 Top Stat Cards matching reference image */}
      <MetricCardsRow />

      {/* ROW 2: Main Balance Area Chart (2 cols) + Earnings 80% Gauge + User Profile */}
      <section aria-label="Balance and Earnings Analytics" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <div className="md:col-span-2 lg:col-span-2">
          <BalanceTrajectoryCard />
        </div>
        <div className="md:col-span-1 lg:col-span-1">
          <EarningsGaugeCard />
        </div>
        <div className="md:col-span-1 lg:col-span-1">
          <ProfileCard />
        </div>
      </section>

      {/* ROW 3: Available Credit Card in Wallet (2 cols) + Your Transfers + Security */}
      <section aria-label="Wallet and Transfers" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <div className="md:col-span-2 lg:col-span-2">
          <WalletCardsWidget />
        </div>
        <div className="md:col-span-1 lg:col-span-1">
          <TransfersWidget />
        </div>
        <div className="md:col-span-1 lg:col-span-1">
          <SecurityCard />
        </div>
      </section>

      {/* Accessible Category Spending & Data Table Toggle (WCAG 2.1 AA Compliance preserved) */}
      <div className="pt-2">
        <button
          type="button"
          onClick={() => setShowCategoryBreakdown(!showCategoryBreakdown)}
          className="w-full flex items-center justify-between p-4 rounded-3xl bg-card shadow-soft-card border border-black/5 dark:border-white/5 text-xs font-bold text-foreground hover:bg-secondary/40 transition-colors"
          aria-expanded={showCategoryBreakdown}
        >
          <div className="flex items-center gap-2">
            <span className="p-1 rounded-lg bg-[#315446]/10 text-[#315446] dark:text-[#7A9A8B]">
              <PieIcon className="w-4 h-4" aria-hidden="true" />
            </span>
            <span>Category Spending Breakdown & Accessible Data Table View</span>
          </div>
          {showCategoryBreakdown ? (
            <ChevronUp className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
          )}
        </button>

        {showCategoryBreakdown && (
          <div className="mt-4 animate-in fade-in slide-in-from-top-2 duration-200">
            <SpendingChart />
          </div>
        )}
      </div>
    </div>
  );
}
