'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { useFinance } from '@/context/FinanceContext';
import { useConfirmation } from '@/context/ConfirmationContext';
import { MetricCardsRow } from '@/components/dashboard/MetricCardsRow';
import { EarningsGaugeCard } from '@/components/dashboard/EarningsGaugeCard';
import { AccountsWidget } from '@/components/dashboard/AccountsWidget';
import { TransfersWidget } from '@/components/dashboard/TransfersWidget';
import { SavingsGoalsWidget } from '@/components/dashboard/SavingsGoalsWidget';
import { InsightsCard } from '@/components/dashboard/InsightsCard';
import { formatCurrency } from '@/lib/utils';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Download,
  Repeat,
  Plus,
  ArrowLeftRight,
  ArrowUpRight,
  ArrowDownRight,
  Zap,
  X,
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
    openAddModal,
    accounts,
    selectedMonth,
    setSelectedMonth,
    availableMonths,
    isDemoMode,
    clearAllData,
    dueRecurringRules,
    upcomingRecurringRules,
    logAllDueRecurring,
    quickTemplates,
    runQuickTemplate,
    deleteQuickTemplate,
    currency,
    isPrivacyMode,
    lastBackupAt,
    transactions,
  } = useFinance();
  const { confirmAction } = useConfirmation();

  const showBackupReminder = useMemo(() => {
    if (isDemoMode || transactions.length === 0) return false;
    if (!lastBackupAt) return true;
    const ageDays = (Date.now() - new Date(lastBackupAt).getTime()) / (1000 * 60 * 60 * 24);
    return ageDays >= 14;
  }, [isDemoMode, transactions.length, lastBackupAt]);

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

  // Period options sorted oldest -> newest for intuitive < / > navigation
  const orderedMonths = useMemo(() => [...availableMonths].reverse(), [availableMonths]);
  const periodIdx = orderedMonths.indexOf(selectedMonth);
  const canStepPrev = selectedMonth === 'all' ? orderedMonths.length > 0 : periodIdx > 0;
  const canStepNext =
    selectedMonth !== 'all' && periodIdx >= 0 && periodIdx < orderedMonths.length - 1;

  const handleStepPrev = () => {
    if (selectedMonth === 'all' && orderedMonths.length > 0) {
      setSelectedMonth(orderedMonths[orderedMonths.length - 1]);
    } else if (periodIdx > 0) {
      setSelectedMonth(orderedMonths[periodIdx - 1]);
    }
  };

  const handleStepNext = () => {
    if (periodIdx >= 0 && periodIdx < orderedMonths.length - 1) {
      setSelectedMonth(orderedMonths[periodIdx + 1]);
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6 animate-in fade-in duration-300">
      {/* Top Bar: Month Switcher + Single Contextual Action Pill */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 bg-card border border-border rounded-2xl p-1 shadow-sm">
          <button
            type="button"
            onClick={handleStepPrev}
            disabled={!canStepPrev}
            className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary disabled:opacity-35 transition-colors touch-target flex items-center justify-center"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>

          <div className="flex items-center gap-1.5 px-1">
            <Calendar className="w-3.5 h-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
            <label htmlFor="dashboard-month-select" className="sr-only">
              Select month
            </label>
            <select
              id="dashboard-month-select"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-transparent text-xs font-bold text-foreground focus:outline-none py-1 pr-1 cursor-pointer"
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
            onClick={handleStepNext}
            disabled={!canStepNext}
            className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary disabled:opacity-35 transition-colors touch-target flex items-center justify-center"
            aria-label="Next month"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Single Contextual Status Pill (avoids stacked multi-banner clutter) */}
        <div className="flex items-center gap-2 flex-wrap">
          {dueRecurringRules.length > 0 ? (
            <div className="inline-flex items-center gap-2 pl-3 pr-1.5 py-1 rounded-full bg-card border border-primary/30 shadow-sm text-xs">
              <Repeat className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
              <span className="font-semibold text-foreground">
                {dueRecurringRules.length} due item{dueRecurringRules.length > 1 ? 's' : ''}
              </span>
              <Link
                href="/budget"
                className="px-2 py-1 rounded-full text-[11px] font-semibold text-muted-foreground hover:text-foreground hover:bg-secondary"
              >
                Review
              </Link>
              <button
                type="button"
                onClick={logAllDueRecurring}
                className="px-2.5 py-1 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[11px] font-bold transition-colors"
              >
                Log All
              </button>
            </div>
          ) : isDemoMode ? (
            <div className="inline-flex items-center gap-2 pl-3 pr-1.5 py-1 rounded-full bg-[#E8EFEA] dark:bg-[#25332C] border border-primary/25 text-xs">
              <Sparkles className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
              <span className="font-semibold text-foreground">Demo Mode</span>
              <button
                type="button"
                onClick={handleExitDemoMode}
                className="px-2.5 py-1 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[11px] font-bold transition-colors"
              >
                Start Fresh
              </button>
            </div>
          ) : upcomingRecurringRules.length > 0 ? (
            <Link
              href="/budget"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-card border border-border text-foreground text-xs font-semibold hover:bg-secondary transition-colors shadow-sm"
            >
              <Repeat className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
              <span>{upcomingRecurringRules.length} upcoming in 7d</span>
            </Link>
          ) : showBackupReminder ? (
            <Link
              href="/settings"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-semibold hover:bg-amber-100/70 dark:hover:bg-amber-900/60 transition-colors"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{lastBackupAt ? 'Backup overdue (14+ days)' : 'Export local backup'}</span>
            </Link>
          ) : null}
        </div>
      </div>

      {/* Hero Quick Actions Bar (Direct 1-Click Entry) */}
      <section aria-label="Quick actions" className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => openAddModal('expense')}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-primary hover:bg-primary-hover text-primary-foreground text-xs sm:text-sm font-bold shadow-sm transition-all active:scale-95 touch-target"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
          <ArrowDownRight className="w-3.5 h-3.5 opacity-80" aria-hidden="true" />
          <span>Expense</span>
        </button>

        <button
          type="button"
          onClick={() => openAddModal('income')}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-income-surface text-income hover:opacity-90 border border-emerald-500/20 text-xs sm:text-sm font-bold shadow-sm transition-all active:scale-95 touch-target"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Income</span>
        </button>

        <button
          type="button"
          onClick={() => openAddModal('transfer')}
          disabled={accounts.length < 2}
          title={accounts.length < 2 ? 'Add at least two accounts to record a transfer' : 'Move money between your accounts'}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-card hover:bg-secondary border border-border text-foreground text-xs sm:text-sm font-bold shadow-sm transition-all active:scale-95 touch-target disabled:opacity-50"
        >
          <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
          <span>Transfer</span>
        </button>
      </section>

      {/* Pinned 1-Tap Quick Templates (shown only when user has pinned templates) */}
      {quickTemplates.length > 0 && (
        <section aria-label="Quick Templates" className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground mr-1">
            <Zap className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
            <span>Quick Templates</span>
          </span>
          {quickTemplates.map((tpl) => {
            const amtDisplay = isPrivacyMode
              ? `${currency.symbol}•••`
              : formatCurrency(tpl.amount, currency.symbol, 0);
            return (
              <div
                key={tpl.id}
                className="inline-flex items-center rounded-full bg-card border border-border shadow-sm pl-3 pr-1 py-1 gap-1"
              >
                <button
                  type="button"
                  onClick={() => runQuickTemplate(tpl.id)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground hover:text-primary transition-colors py-1"
                  title={`Log ${tpl.label} (${amtDisplay})`}
                >
                  <Zap className="w-3 h-3 text-primary shrink-0" aria-hidden="true" />
                  <span>{tpl.label}</span>
                  <span className="text-muted-foreground font-semibold tabular-nums">
                    · {amtDisplay}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => deleteQuickTemplate(tpl.id)}
                  aria-label={`Remove template ${tpl.label}`}
                  className="p-1.5 rounded-full text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                >
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </section>
      )}

      {/* Key Metrics */}
      <MetricCardsRow />

      {/* Immediate Money Picture: Accounts & Recent Activity */}
      <section
        aria-label="Accounts and Recent Activity"
        className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5"
      >
        <div className="lg:col-span-2">
          <AccountsWidget />
        </div>
        <div className="lg:col-span-1">
          <TransfersWidget />
        </div>
      </section>

      {/* Unified Insights + Budget & Savings Snapshot */}
      <section
        aria-label="Insights, Budget, and Savings"
        className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5 items-start cs-below-fold-section"
      >
        <div className="lg:col-span-2">
          <InsightsCard />
        </div>
        <div className="lg:col-span-1 space-y-4 sm:space-y-5">
          <EarningsGaugeCard />
          <SavingsGoalsWidget />
        </div>
      </section>
    </div>
  );
}
