'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useFinance } from '@/context/FinanceContext';
import { useConfirmation } from '@/context/ConfirmationContext';
import { formatCurrency } from '@/lib/utils';
import { MetricCardsRow } from '@/components/dashboard/MetricCardsRow';
import { BalanceTrajectoryCard } from '@/components/dashboard/BalanceTrajectoryCard';
import { EarningsGaugeCard } from '@/components/dashboard/EarningsGaugeCard';
import { ProfileCard } from '@/components/dashboard/ProfileCard';
import { AccountsWidget } from '@/components/dashboard/AccountsWidget';
import { TransfersWidget } from '@/components/dashboard/TransfersWidget';
import { SecurityCard } from '@/components/dashboard/SecurityCard';
import { MonthlyCashflowCard } from '@/components/dashboard/MonthlyCashflowCard';
import { SavingsGoalsWidget } from '@/components/dashboard/SavingsGoalsWidget';
import { SpendingChart } from '@/components/dashboard/SpendingChart';
import {
  ChevronDown,
  ChevronUp,
  PieChart as PieIcon,
  CheckCircle2,
  X,
  Calendar,
  Sparkles,
  Download,
  Repeat,
} from 'lucide-react';

function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  if (!y || !m) return ym;
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

export default function DashboardPage() {
  const {
    lastAddedTx,
    clearLastAddedTx,
    currency,
    isPrivacyMode,
    selectedMonth,
    setSelectedMonth,
    availableMonths,
    isDemoMode,
    clearAllData,
    dueRecurringRules,
    logAllDueRecurring,
    lastBackupAt,
    transactions,
  } = useFinance();
  const { confirmAction } = useConfirmation();
  const [showCategoryBreakdown, setShowCategoryBreakdown] = useState(true);

  const showBackupReminder = (() => {
    if (isDemoMode || transactions.length === 0) return false;
    if (!lastBackupAt) return true;
    const ageDays = (Date.now() - new Date(lastBackupAt).getTime()) / (1000 * 60 * 60 * 24);
    return ageDays >= 14;
  })();

  const handleExitDemoMode = () => {
    confirmAction({
      title: 'Clear Demo Data & Start Fresh?',
      description:
        'This removes the sample transactions, budgets, and goals so you can start tracking your real finances.',
      confirmLabel: 'Start Fresh',
      cancelLabel: 'Keep Exploring',
      isDestructive: true,
      onConfirm: () => clearAllData(),
    });
  };

  return (
    <div className="space-y-5 sm:space-y-6 animate-in fade-in duration-300">
      {/* Period Selector & Local Backup / Demo Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
            <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reporting Period:</span>
          </span>
          <label htmlFor="dashboard-month-select" className="sr-only">
            Select dashboard reporting month
          </label>
          <select
            id="dashboard-month-select"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-card border border-border text-xs font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-primary shadow-sm"
          >
            {availableMonths.map((ym) => (
              <option key={ym} value={ym}>
                {formatMonthLabel(ym)}
              </option>
            ))}
            <option value="all">All Time</option>
          </select>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {showBackupReminder && (
            <Link
              href="/settings"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-semibold hover:bg-amber-100/70 transition-colors"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{lastBackupAt ? 'Backup overdue (14+ days)' : 'Export a local backup'}</span>
            </Link>
          )}
        </div>
      </div>

      {/* Demo Mode Banner */}
      {isDemoMode && (
        <div className="p-3.5 sm:p-4 rounded-2xl bg-[#E8EFEA] dark:bg-[#25332C] border border-[#315446]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-foreground">
            <Sparkles className="w-4 h-4 text-[#315446] dark:text-[#9DC1B1] shrink-0" aria-hidden="true" />
            <span>
              <strong>Demo Mode Active:</strong> You are viewing sample financial records stored in this browser.
            </span>
          </div>
          <button
            type="button"
            onClick={handleExitDemoMode}
            className="px-3.5 py-1.5 rounded-xl bg-[#315446] hover:bg-[#264338] text-white font-bold text-xs shrink-0 self-start sm:self-auto"
          >
            Clear Demo &amp; Start Fresh
          </button>
        </div>
      )}

      {/* Due Recurring Transactions Banner */}
      {dueRecurringRules.length > 0 && (
        <div className="p-3.5 sm:p-4 rounded-2xl bg-card border border-primary/30 shadow-soft-card flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Repeat className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <p className="font-bold text-foreground">
                {dueRecurringRules.length} scheduled recurring item{dueRecurringRules.length > 1 ? 's are' : ' is'} due
              </p>
              <p className="text-muted-foreground">
                {dueRecurringRules.map((r) => r.title).join(', ')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/budget"
              className="px-3 py-1.5 rounded-xl bg-secondary text-foreground font-semibold hover:bg-secondary/80"
            >
              Review
            </Link>
            <button
              type="button"
              onClick={logAllDueRecurring}
              className="px-3.5 py-1.5 rounded-xl bg-[#315446] hover:bg-[#264338] text-white font-bold"
            >
              Log All Due
            </button>
          </div>
        </div>
      )}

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
                Recorded{' '}
                <strong className="font-bold underline tabular-nums">
                  {isPrivacyMode
                    ? `${currency.symbol}••••••`
                    : formatCurrency(lastAddedTx.amount, currency.symbol)}
                </strong>{' '}
                under {lastAddedTx.category} (
                {lastAddedTx.type === 'income'
                  ? 'Money In'
                  : lastAddedTx.type === 'transfer'
                    ? 'Transfer'
                    : 'Money Out'}
                {lastAddedTx.note ? ` • "${lastAddedTx.note}"` : ''}).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={clearLastAddedTx}
            className="p-2 rounded-xl text-emerald-800 hover:text-emerald-950 dark:text-emerald-300 dark:hover:text-emerald-100 hover:bg-emerald-100 dark:hover:bg-emerald-900 transition-colors touch-target flex items-center justify-center"
            aria-label="Dismiss transaction notification"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* ROW 1: 4 Top Stat Cards */}
      <MetricCardsRow />

      {/* ROW 2: Balance Trajectory (2 cols) + Monthly Budget Gauge + Profile */}
      <section
        aria-label="Balance and Budget Analytics"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5"
      >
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

      {/* ROW 3: 6-Month Cashflow Comparison (2 cols) + Savings Goals (2 cols) */}
      <section
        aria-label="Cashflow and Savings Goals"
        className="grid grid-cols-1 lg:grid-cols-4 gap-4 sm:gap-5"
      >
        <div className="lg:col-span-2">
          <MonthlyCashflowCard />
        </div>
        <div className="lg:col-span-2">
          <SavingsGoalsWidget />
        </div>
      </section>

      {/* ROW 4: Accounts & Wallets (2 cols) + Recent Activity + Security */}
      <section
        aria-label="Accounts, Recent Activity, and Security"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5"
      >
        <div className="md:col-span-2 lg:col-span-2">
          <AccountsWidget />
        </div>
        <div className="md:col-span-1 lg:col-span-1">
          <TransfersWidget />
        </div>
        <div className="md:col-span-1 lg:col-span-1">
          <SecurityCard />
        </div>
      </section>

      {/* Accessible Category Spending & Data Table Toggle */}
      <div className="pt-2">
        <button
          type="button"
          onClick={() => setShowCategoryBreakdown(!showCategoryBreakdown)}
          className="w-full flex items-center justify-between p-4 rounded-3xl bg-card shadow-soft-card border border-black/5 dark:border-white/5 text-xs font-bold text-foreground hover:bg-secondary/40 transition-colors touch-target"
          aria-expanded={showCategoryBreakdown}
        >
          <div className="flex items-center gap-2">
            <span className="p-1 rounded-lg bg-[#315446]/10 text-[#315446] dark:text-[#7A9A8B]">
              <PieIcon className="w-4 h-4" aria-hidden="true" />
            </span>
            <span>Category Spending Breakdown &amp; Accessible Data Table View</span>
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
