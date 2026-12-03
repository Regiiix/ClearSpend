'use client';

import React, { useState, useEffect, memo } from 'react';
import { useRouter } from 'next/navigation';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useFinance } from '@/context/FinanceContext';
import { useToast } from '@/context/ToastContext';
import { formatCurrency, getCategoryDetails } from '@/lib/utils';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { BarChart3, Table2, PieChart as PieIcon } from 'lucide-react';

interface SpendingTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: { color: string; name: string; amount: number; percentage: number; count: number } }>;
  formatValue: (val: number, decimals?: number) => string;
}

function SpendingTooltip({ active, payload, formatValue }: SpendingTooltipProps) {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div
        role="tooltip"
        className="p-3 bg-card/95 backdrop-blur-md border border-border/80 rounded-2xl shadow-xl text-xs font-medium animate-in fade-in-50 zoom-in-95 duration-150"
      >
        <div className="flex items-center gap-2 mb-1.5">
          <span
            className="w-3 h-3 rounded-full shrink-0 shadow-sm"
            style={{ backgroundColor: data.color }}
            aria-hidden="true"
          />
          <span className="font-extrabold text-foreground text-sm">{data.name}</span>
        </div>
        <p className="text-muted-foreground flex items-center justify-between gap-4">
          <span>Total Spent:</span>
          <span className="font-bold text-foreground text-sm tabular-nums">
            {formatValue(data.amount)}
          </span>
        </p>
        <p className="text-muted-foreground flex items-center justify-between gap-4 mt-0.5">
          <span>Share of Total:</span>
          <span className="font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
            {data.percentage}%
          </span>
        </p>
        <p className="text-[10px] text-muted-foreground/80 mt-1 pt-1 border-t border-border/50">
          {data.count} transaction{data.count > 1 ? 's' : ''} recorded
        </p>
      </div>
    );
  }
  return null;
}

export const SpendingChart = memo(function SpendingChart() {
  const router = useRouter();
  const { spendingByCategory, currency, totalExpense, isPrivacyMode, customCategories } = useFinance();
  const { showToast } = useToast();
  const [viewMode, setViewMode] = useState<'chart' | 'table'>('chart');
  const [isMounted, setIsMounted] = useState(false);
  const [activeCategoryIndex, setActiveCategoryIndex] = useState<number | null>(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const handleCategoryClick = (categoryName: string) => {
    showToast({
      title: 'Category Filter Applied',
      description: `Viewing "${categoryName}" expenses in ledger.`,
      type: 'info',
      duration: 3000,
    });
    router.push(`/transactions?category=${encodeURIComponent(categoryName)}&type=expense`);
  };

  const hasData = spendingByCategory.length > 0 && totalExpense > 0;

  const maskOrFormat = (val: number, decimals = 2) =>
    isPrivacyMode ? `${currency.symbol}••••••` : formatCurrency(val, currency.symbol, decimals);

  // Screen reader trend summary
  const topCategory = spendingByCategory[0];
  const screenReaderSummary = hasData
    ? `Spending breakdown summary: Total expenses are ${maskOrFormat(
        totalExpense
      )}. Highest spending is in ${topCategory.name} at ${maskOrFormat(
        topCategory.amount
      )} (${topCategory.percentage}% of total expenses).`
    : 'No expenses recorded for this period.';

  return (
    <section
      aria-labelledby="spending-breakdown-heading"
      className="p-6 sm:p-7 rounded-3xl bg-card shadow-soft-card border border-black/5 dark:border-white/5 flex flex-col h-full"
    >
      {/* Header with Title and Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-border/50">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 id="spending-breakdown-heading" className="text-base sm:text-lg font-bold tracking-tight text-foreground">
              Spending by Category
            </h2>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#E8F5EC] text-[#247040] dark:bg-[#1C3325] dark:text-[#7DE0A2]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#247040] dark:bg-[#7DE0A2]" aria-hidden="true" />
              <span>Money Out</span>
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Visual distribution of your expenses across all tracked categories
          </p>
        </div>

        {/* View Switcher Controls (Chart vs Data Table) */}
        <div className="flex items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label="Visualization View Mode"
            className="flex items-center p-1 bg-secondary/70 border border-border/60 rounded-2xl text-xs"
          >
            <button
              type="button"
              onClick={() => setViewMode('chart')}
              aria-pressed={viewMode === 'chart'}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer touch-target ${
                viewMode === 'chart'
                  ? 'bg-[#1B2321] text-white shadow-md dark:bg-[#315446]'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <PieIcon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Chart</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-pressed={viewMode === 'table'}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer touch-target ${
                viewMode === 'table'
                  ? 'bg-[#1B2321] text-white shadow-md dark:bg-[#315446]'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Table</span>
            </button>
          </div>
        </div>
      </div>

      {/* Screen Reader accessible summary */}
      <p className="sr-only" aria-live="polite">
        {screenReaderSummary}
      </p>

      {/* Content Area */}
      {!hasData ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-muted-foreground min-h-[240px]">
          <div className="w-14 h-14 rounded-2xl bg-secondary flex items-center justify-center text-muted-foreground/60 mb-3">
            <BarChart3 className="w-7 h-7 stroke-1.5" aria-hidden="true" />
          </div>
          <p className="font-bold text-sm text-foreground">No expenses recorded yet</p>
          <p className="text-xs max-w-xs mt-1 text-muted-foreground">
            Add a new expense transaction to see your spending distribution and category share.
          </p>
        </div>
      ) : viewMode === 'chart' ? (
        /* Visual Recharts Donut + Side Breakdown */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left Column: Donut Chart with Center Callout Metric */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center relative min-h-[240px]">
            <div className="w-full max-w-[260px] h-[240px] mx-auto relative flex items-center justify-center">
              {isMounted ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={spendingByCategory}
                      dataKey="amount"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={68}
                      outerRadius={102}
                      paddingAngle={3}
                      cornerRadius={6}
                      isAnimationActive={false}
                      onClick={(data) => {
                        if (data?.name) handleCategoryClick(String(data.name));
                      }}
                      onMouseEnter={(_, index) => setActiveCategoryIndex(index)}
                      onMouseLeave={() => setActiveCategoryIndex(null)}
                    >
                      {spendingByCategory.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={entry.color}
                          stroke="rgb(var(--card))"
                          strokeWidth={2}
                          className="transition-opacity duration-150 cursor-pointer"
                          onClick={() => handleCategoryClick(entry.name)}
                          style={{
                            opacity:
                              activeCategoryIndex === null || activeCategoryIndex === index
                                ? 1
                                : 0.45,
                          }}
                        />
                      ))}
                    </Pie>
                    <Tooltip content={<SpendingTooltip formatValue={maskOrFormat} />} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="w-48 h-48 rounded-full border-12 border-[#3D6657]/30 border-t-[#3D6657] animate-spin" />
              )}

              {/* Floating Center Badge inside Donut Hole */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none px-4">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                  Total Spent
                </span>
                <span className="text-lg sm:text-xl font-extrabold text-foreground tracking-tight mt-0.5 tabular-nums max-w-[130px] truncate">
                  {maskOrFormat(totalExpense, 0)}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-100/90 dark:bg-emerald-950/90 px-2.5 py-0.5 rounded-full mt-1 shadow-sm tabular-nums">
                  {spendingByCategory.length} {spendingByCategory.length === 1 ? 'Category' : 'Categories'}
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: Semantic Button Cards for Each Category */}
          <div className="lg:col-span-7 flex flex-col gap-2.5 w-full">
            {spendingByCategory.map((item, idx) => {
              const catDef = getCategoryDetails(item.name, customCategories);
              const isHovered = activeCategoryIndex === idx;

              return (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => handleCategoryClick(item.name)}
                  onMouseEnter={() => setActiveCategoryIndex(idx)}
                  onMouseLeave={() => setActiveCategoryIndex(null)}
                  title={`Click to view all ${item.name} transactions in ledger`}
                  className={`w-full text-left p-3 rounded-2xl border transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    isHovered
                      ? 'bg-secondary border-[#315446]/40 dark:border-[#7A9A8B]/40 shadow-sm scale-[1.01]'
                      : 'bg-secondary/40 hover:bg-secondary/70 border-border/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-7 h-7 rounded-xl flex items-center justify-center shrink-0 shadow-sm"
                        style={{ backgroundColor: `${item.color}25` }}
                      >
                        <CategoryIcon
                          name={catDef?.icon || 'CircleEllipsis'}
                          color={item.color}
                          className="w-4 h-4"
                        />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-foreground truncate">
                          {item.name}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          {item.count} transaction{item.count > 1 ? 's' : ''} • click to view
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="flex items-center justify-end gap-2">
                        <span className="text-xs font-extrabold text-foreground tabular-nums">
                          {maskOrFormat(item.amount)}
                        </span>
                        <span
                          className="text-[10px] font-bold px-2 py-0.5 rounded-lg text-white shrink-0 shadow-sm tabular-nums"
                          style={{ backgroundColor: item.color }}
                        >
                          {item.percentage}%
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Horizontal Progress Bar */}
                  <div className="w-full h-1.5 bg-background/80 dark:bg-card rounded-full overflow-hidden mt-2.5">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(item.percentage, 100)}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        /* Accessible Data Table View (WCAG 2.1 AA Compliant) */
        <div className="flex-1 overflow-x-auto rounded-2xl border border-border/60">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Spending by Category Data Table</caption>
            <thead>
              <tr className="border-b border-border/80 bg-secondary/50 text-[11px] uppercase tracking-wider text-muted-foreground">
                <th scope="col" className="py-3 px-4 font-bold">Category</th>
                <th scope="col" className="py-3 px-3 text-right font-bold">Transactions</th>
                <th scope="col" className="py-3 px-4 text-right font-bold">Total Amount</th>
                <th scope="col" className="py-3 px-4 text-right font-bold">Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {spendingByCategory.map((row) => {
                const catDef = getCategoryDetails(row.name, customCategories);
                return (
                  <tr
                    key={row.name}
                    className="hover:bg-secondary/60 transition-colors"
                  >
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => handleCategoryClick(row.name)}
                        className="flex items-center gap-2.5 font-semibold text-foreground hover:text-primary text-left w-full focus-visible:outline-none focus-visible:underline"
                        title={`View ${row.name} records in ledger`}
                      >
                        <span
                          className="w-7 h-7 rounded-xl flex items-center justify-center shrink-0 shadow-sm"
                          style={{ backgroundColor: `${row.color}25` }}
                        >
                          <CategoryIcon
                            name={catDef?.icon || 'CircleEllipsis'}
                            color={row.color}
                            className="w-4 h-4"
                          />
                        </span>
                        <span>{row.name}</span>
                      </button>
                    </td>
                    <td className="py-3 px-3 text-right text-xs text-muted-foreground font-medium tabular-nums">
                      {row.count} record{row.count > 1 ? 's' : ''}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-foreground tabular-nums">
                      {maskOrFormat(row.amount)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span
                        className="inline-block px-2.5 py-0.5 rounded-lg text-[11px] font-bold text-white shadow-sm tabular-nums"
                        style={{ backgroundColor: row.color }}
                      >
                        {row.percentage}%
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
});
