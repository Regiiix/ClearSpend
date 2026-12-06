'use client';

import React, { useState, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { useFinance } from '@/context/FinanceContext';
import { useConfirmation } from '@/context/ConfirmationContext';
import { BudgetProgressBar } from '@/components/budget/BudgetProgressBar';
import { BudgetGoal, RecurringRule } from '@/lib/types';
import { formatCurrency, formatDate, getLocalTodayISO } from '@/lib/utils';

const BudgetModal = dynamic(
  () => import('@/components/budget/BudgetModal').then((m) => m.BudgetModal),
  { ssr: false }
);
const RecurringModal = dynamic(
  () => import('@/components/budget/RecurringModal').then((m) => m.RecurringModal),
  { ssr: false }
);
import {
  PlusCircle,
  Target,
  ShieldCheck,
  AlertTriangle,
  Repeat,
  Play,
  Pause,
  Edit2,
  Trash2,
} from 'lucide-react';

function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  if (!y || !m) return ym;
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

function toMonthlyEquivalent(amount: number, frequency: RecurringRule['frequency']): number {
  if (frequency === 'weekly') return amount * 4.33;
  if (frequency === 'biweekly') return amount * 2.17;
  if (frequency === 'quarterly') return amount / 3;
  if (frequency === 'yearly') return amount / 12;
  return amount;
}

function daysBetweenISO(fromISO: string, toISO: string): number {
  const [fy, fm, fd] = fromISO.split('-').map(Number);
  const [ty, tm, td] = toISO.split('-').map(Number);
  if (!fy || !fm || !fd || !ty || !tm || !td) return 0;
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((toUtc - fromUtc) / (1000 * 60 * 60 * 24));
}

export default function BudgetPage() {
  const {
    budgetGoals,
    deleteBudgetGoal,
    recurringRules,
    updateRecurringRule,
    deleteRecurringRule,
    logRecurringRule,
    dueRecurringRules,
    logAllDueRecurring,
    currency,
    isPrivacyMode,
    selectedMonth,
    setSelectedMonth,
    availableMonths,
  } = useFinance();
  const { confirmAction } = useConfirmation();

  const [activeTab, setActiveTab] = useState<'limits' | 'recurring'>('limits');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<BudgetGoal | null>(null);
  const [isRecurringOpen, setIsRecurringOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<RecurringRule | null>(null);

  const handleOpenAdd = () => {
    setEditingGoal(null);
    setIsModalOpen(true);
  };

  const handleEdit = useCallback((goal: BudgetGoal) => {
    setEditingGoal(goal);
    setIsModalOpen(true);
  }, []);

  const handleDeleteWithConfirmation = useCallback(
    (goal: BudgetGoal) => {
      const capDisplay = isPrivacyMode
        ? `${currency.symbol}••••••`
        : formatCurrency(goal.limitAmount, currency.symbol);
      confirmAction({
        title: 'Remove Budget Target?',
        description: `Are you sure you want to delete the spending cap of ${capDisplay} for ${goal.category}?`,
        confirmLabel: 'Remove Target',
        cancelLabel: 'Keep Target',
        isDestructive: true,
        onConfirm: () => {
          deleteBudgetGoal(goal.id);
        },
      });
    },
    [isPrivacyMode, currency.symbol, confirmAction, deleteBudgetGoal]
  );

  const handleDeleteRule = (rule: RecurringRule) => {
    confirmAction({
      title: 'Remove Scheduled Item?',
      description: `Stop tracking "${rule.title}" in recurring bills & income?`,
      confirmLabel: 'Remove Item',
      cancelLabel: 'Keep Item',
      isDestructive: true,
      onConfirm: () => deleteRecurringRule(rule.id),
    });
  };

  const totalBudgeted = budgetGoals.reduce((sum, b) => sum + b.limitAmount, 0);
  const totalSpentInBudgets = budgetGoals.reduce((sum, b) => sum + b.currentSpent, 0);
  const totalRemaining = totalBudgeted - totalSpentInBudgets;
  const overallPercentage =
    totalBudgeted > 0 ? Math.round((totalSpentInBudgets / totalBudgeted) * 100) : 0;

  const overBudgetCount = budgetGoals.filter((b) => b.currentSpent > b.limitAmount).length;
  const nearLimitCount = budgetGoals.filter(
    (b) =>
      b.limitAmount > 0 &&
      b.currentSpent <= b.limitAmount &&
      b.currentSpent / b.limitAmount >= 0.75
  ).length;

  const monthlyFixedBills = recurringRules
    .filter((r) => r.active && r.type === 'expense')
    .reduce((sum, r) => sum + toMonthlyEquivalent(r.amount, r.frequency), 0);

  const monthlyScheduledIncome = recurringRules
    .filter((r) => r.active && r.type === 'income')
    .reduce((sum, r) => sum + toMonthlyEquivalent(r.amount, r.frequency), 0);

  const maskOrFormat = (val: number) =>
    isPrivacyMode ? `${currency.symbol}••••••` : formatCurrency(val, currency.symbol);

  const now = new Date();
  const todayISO = getLocalTodayISO(now);
  const next7Date = new Date(now);
  next7Date.setDate(now.getDate() + 7);
  const next7DaysISO = getLocalTodayISO(next7Date);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
            Monthly Limits &amp; Bills
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Track category spending caps and recurring salary or regular bills.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {activeTab === 'limits' && (
            <div>
              <label htmlFor="budget-month-select" className="sr-only">
                Select budget period
              </label>
              <select
                id="budget-month-select"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="px-3.5 py-2.5 bg-card border border-border rounded-2xl text-xs font-semibold text-foreground focus-visible:ring-2 focus-visible:ring-primary focus:outline-none touch-target shadow-sm"
              >
                {availableMonths.map((ym) => (
                  <option key={ym} value={ym}>
                    {formatMonthLabel(ym)}
                  </option>
                ))}
                <option value="all">All Time</option>
              </select>
            </div>
          )}

          {activeTab === 'limits' ? (
            <button
              type="button"
              onClick={handleOpenAdd}
              className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-[#315446] hover:bg-[#264338] text-white font-bold text-sm shadow-md transition-all active:scale-95 touch-target focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              <PlusCircle className="w-4 h-4" aria-hidden="true" />
              <span>Set Budget Target</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setEditingRule(null);
                setIsRecurringOpen(true);
              }}
              className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-[#315446] hover:bg-[#264338] text-white font-bold text-sm shadow-md transition-all active:scale-95 touch-target focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              <PlusCircle className="w-4 h-4" aria-hidden="true" />
              <span>Add Recurring Item</span>
            </button>
          )}
        </div>
      </div>

      {/* Section Tab Switcher */}
      <div
        role="tablist"
        aria-label="Budget sections"
        className="inline-flex items-center p-1 rounded-2xl bg-card border border-border shadow-soft-card gap-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'limits'}
          onClick={() => setActiveTab('limits')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer touch-target ${
            activeTab === 'limits'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground hover:bg-secondary/60'
          }`}
        >
          <Target className="w-4 h-4" aria-hidden="true" />
          <span>Monthly Limits</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-black/10 dark:bg-white/10 tabular-nums">
            {budgetGoals.length}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'recurring'}
          onClick={() => setActiveTab('recurring')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer touch-target ${
            activeTab === 'recurring'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground hover:bg-secondary/60'
          }`}
        >
          <Repeat className="w-4 h-4" aria-hidden="true" />
          <span>Recurring Bills</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-black/10 dark:bg-white/10 tabular-nums">
            {recurringRules.length}
          </span>
          {dueRecurringRules.length > 0 && (
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-400 text-amber-950 tabular-nums">
              {dueRecurringRules.length} due
            </span>
          )}
        </button>
      </div>

      {activeTab === 'limits' ? (
        <div role="tabpanel" aria-label="Monthly Limits" className="space-y-6">
          {/* Aggregate Overview Card */}
          <div className="p-6 sm:p-7 rounded-3xl bg-card shadow-soft-card border border-black/5 dark:border-white/5 grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Total Budgeted Cap
              </p>
              <p className="text-3xl font-black text-foreground mt-1 tabular-nums">
                {maskOrFormat(totalBudgeted)}
              </p>
              <p className="text-xs text-muted-foreground mt-1 tabular-nums">
                Across {budgetGoals.length} {budgetGoals.length === 1 ? 'category' : 'categories'}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Total Spent
              </p>
              <p className="text-3xl font-black text-[#B83838] dark:text-[#F3989B] mt-1 tabular-nums">
                {maskOrFormat(totalSpentInBudgets)}
              </p>
              <p className="text-xs text-muted-foreground mt-1 tabular-nums">
                {overallPercentage}% of total budgeted funds
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Budget Health
              </p>
              <div className="flex items-center gap-2 mt-2">
                {overBudgetCount > 0 ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#FDECEC] text-[#C23C3C] dark:bg-[#381E22] dark:text-[#F3989B] border border-rose-200 dark:border-rose-800">
                    <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{overBudgetCount} Over Budget</span>
                  </span>
                ) : nearLimitCount > 0 ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                    <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{nearLimitCount} Nearing Limit</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#E8F5EC] text-[#247040] dark:bg-[#1C3325] dark:text-[#7DE0A2] border border-emerald-200 dark:border-emerald-800">
                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>All Budgets On Track</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-2 tabular-nums">
                {totalRemaining < 0 ? 'Over cap by: ' : 'Left to spend: '}
                <strong className="text-foreground">
                  {maskOrFormat(Math.abs(totalRemaining))}
                </strong>
              </p>
            </div>
          </div>

          {/* Category Progress Bars List */}
          <section aria-labelledby="budget-categories-heading" className="space-y-4">
            <h2 id="budget-categories-heading" className="text-lg font-bold text-foreground">
              Category Limits
            </h2>

            {budgetGoals.length === 0 ? (
              <div className="p-12 text-center rounded-3xl border border-dashed border-border bg-card/50 flex flex-col items-center justify-center shadow-sm">
                <Target className="w-12 h-12 text-muted-foreground/40 mb-3" aria-hidden="true" />
                <h3 className="text-base font-bold text-foreground">No budget targets set</h3>
                <p className="text-xs text-muted-foreground max-w-sm mt-1 mb-5">
                  Create monthly spending caps for your frequent categories to monitor overspending.
                </p>
                <button
                  type="button"
                  onClick={handleOpenAdd}
                  className="px-4 py-2.5 rounded-xl bg-[#315446] text-white text-xs font-bold shadow touch-target"
                >
                  Add First Budget Cap
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {budgetGoals.map((goal) => (
                  <BudgetProgressBar
                    key={goal.id}
                    goal={goal}
                    onEdit={handleEdit}
                    onDelete={handleDeleteWithConfirmation}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      ) : (
        <div role="tabpanel" aria-label="Recurring Bills" className="space-y-6">
          {/* Summary Strip */}
          <div className="p-6 rounded-3xl bg-card shadow-soft-card border border-black/5 dark:border-white/5 grid grid-cols-1 sm:grid-cols-3 gap-5 items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Monthly Fixed Bills
              </p>
              <p className="text-2xl sm:text-3xl font-black text-[#B83838] dark:text-[#F3989B] mt-1 tabular-nums">
                {maskOrFormat(monthlyFixedBills)}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">Estimated active monthly outflow</p>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Scheduled Income
              </p>
              <p className="text-2xl sm:text-3xl font-black text-[#226E3F] dark:text-[#7CE0A1] mt-1 tabular-nums">
                {maskOrFormat(monthlyScheduledIncome)}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">Estimated active monthly inflow</p>
            </div>

            <div className="flex sm:flex-col sm:items-end justify-between gap-2">
              <div className="sm:text-right">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Due Now
                </p>
                <p className="text-2xl font-black text-foreground tabular-nums">
                  {dueRecurringRules.length}
                </p>
              </div>
              {dueRecurringRules.length > 0 && (
                <button
                  type="button"
                  onClick={logAllDueRecurring}
                  className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-bold touch-target shadow-sm"
                >
                  Log All Due ({dueRecurringRules.length})
                </button>
              )}
            </div>
          </div>

          {recurringRules.length === 0 ? (
            <div className="p-12 text-center rounded-3xl border border-dashed border-border bg-card/50 flex flex-col items-center justify-center shadow-sm">
              <Repeat className="w-10 h-10 text-muted-foreground/40 mb-3" aria-hidden="true" />
              <h2 className="text-base font-bold text-foreground">No recurring bills or income yet</h2>
              <p className="text-xs text-muted-foreground max-w-sm mt-1 mb-4">
                Schedule regular paychecks, rent, or subscriptions to log them in one tap when due.
              </p>
              <button
                type="button"
                onClick={() => {
                  setEditingRule(null);
                  setIsRecurringOpen(true);
                }}
                className="px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold touch-target"
              >
                Add Recurring Item
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {recurringRules.map((rule) => {
                const isDue = rule.active && rule.nextDueDate <= todayISO;
                const isUpcomingSoon =
                  rule.active && rule.nextDueDate > todayISO && rule.nextDueDate <= next7DaysISO;
                const daysUntil = isUpcomingSoon ? daysBetweenISO(todayISO, rule.nextDueDate) : 0;
                const isIncome = rule.type === 'income';

                return (
                  <article
                    key={rule.id}
                    className={`p-5 rounded-3xl bg-card border shadow-soft-card flex flex-col gap-3.5 transition-opacity ${
                      rule.active
                        ? 'border-black/5 dark:border-white/5'
                        : 'border-border/60 opacity-75'
                    }`}
                  >
                    {/* Top Row: Title + Badges (left) & Amount (right) */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm sm:text-base font-bold text-foreground truncate">
                            {rule.title}
                          </h3>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-secondary text-muted-foreground capitalize shrink-0">
                            {rule.frequency}
                          </span>
                          {!rule.active ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-secondary text-muted-foreground shrink-0">
                              Paused
                            </span>
                          ) : isDue ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 shrink-0">
                              Due Now
                            </span>
                          ) : isUpcomingSoon ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E8EFEA] text-[#315446] dark:bg-[#25332C] dark:text-[#9DC1B1] shrink-0">
                              {daysUntil === 1 ? 'Due Tomorrow' : `Upcoming (in ${daysUntil}d)`}
                            </span>
                          ) : null}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1 truncate">
                          {rule.category} • Next due {formatDate(rule.nextDueDate)}
                        </p>
                      </div>

                      <span
                        className={`text-sm sm:text-base font-extrabold tabular-nums shrink-0 ${
                          isIncome
                            ? 'text-[#226E3F] dark:text-[#7CE0A2]'
                            : 'text-[#B83838] dark:text-[#F3989B]'
                        }`}
                      >
                        {isIncome ? '+' : '-'}
                        {maskOrFormat(rule.amount)}
                      </span>
                    </div>

                    {/* Bottom Row: Pause/Resume + Mark Paid + Edit + Delete */}
                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-border/60 flex-wrap">
                      <button
                        type="button"
                        onClick={() => updateRecurringRule(rule.id, { active: !rule.active })}
                        aria-label={rule.active ? `Pause ${rule.title}` : `Resume ${rule.title}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-secondary hover:bg-secondary/80 text-foreground text-xs font-semibold transition-colors touch-target"
                      >
                        {rule.active ? (
                          <>
                            <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Pause</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Resume</span>
                          </>
                        )}
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => logRecurringRule(rule.id)}
                          disabled={!rule.active}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#315446] hover:bg-[#264338] text-white text-xs font-bold touch-target disabled:opacity-45"
                          aria-label={`Log ${rule.title} now`}
                          title="Log transaction and advance due date"
                        >
                          <Play className="w-3 h-3" aria-hidden="true" />
                          <span>Log Now</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setEditingRule(rule);
                            setIsRecurringOpen(true);
                          }}
                          className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary touch-target flex items-center justify-center"
                          aria-label={`Edit ${rule.title}`}
                        >
                          <Edit2 className="w-4 h-4" aria-hidden="true" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteRule(rule)}
                          className="p-2 rounded-xl text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 touch-target flex items-center justify-center"
                          aria-label={`Delete ${rule.title}`}
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      {isModalOpen ? (
        <BudgetModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          editingGoal={editingGoal}
        />
      ) : null}
      {isRecurringOpen ? (
        <RecurringModal
          isOpen={isRecurringOpen}
          onClose={() => setIsRecurringOpen(false)}
          editingRule={editingRule}
        />
      ) : null}
    </div>
  );
}
