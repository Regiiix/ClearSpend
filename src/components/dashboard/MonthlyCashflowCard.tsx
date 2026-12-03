'use client';

import React, { useState, useEffect, memo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useFinance } from '@/context/FinanceContext';
import { formatCurrency } from '@/lib/utils';
import { BarChart3, Table2 } from 'lucide-react';

export const MonthlyCashflowCard = memo(function MonthlyCashflowCard() {
  const { monthlyCashflowSeries, currency, isPrivacyMode } = useFinance();
  const [viewMode, setViewMode] = useState<'chart' | 'table'>('chart');
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const maskOrFormat = (val: number) =>
    isPrivacyMode ? `${currency.symbol}••••••` : formatCurrency(val, currency.symbol, 0);

  const hasActivity = monthlyCashflowSeries.some((p) => p.income > 0 || p.expense > 0);
  const latest = monthlyCashflowSeries[monthlyCashflowSeries.length - 1];
  const screenReaderSummary = latest
    ? `6-month cashflow comparison: in ${latest.label}, Money In was ${maskOrFormat(
        latest.income
      )} and Money Out was ${maskOrFormat(latest.expense)}.`
    : 'No monthly cashflow data yet.';

  return (
    <article className="p-6 rounded-3xl bg-card shadow-soft-card border border-black/5 dark:border-white/5 flex flex-col justify-between h-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-base font-bold text-foreground">Monthly Cashflow (6 Months)</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Side-by-side comparison of Money In vs. Money Out
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-3 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1.5 text-foreground">
              <span className="w-2.5 h-2.5 rounded-sm bg-income" aria-hidden="true" />
              Money In
            </span>
            <span className="inline-flex items-center gap-1.5 text-foreground">
              <span className="w-2.5 h-2.5 rounded-sm bg-expense" aria-hidden="true" />
              Money Out
            </span>
          </div>

          <div
            role="group"
            aria-label="Cashflow View Mode"
            className="flex items-center p-1 rounded-xl bg-secondary/70 border border-border/60"
          >
            <button
              type="button"
              onClick={() => setViewMode('chart')}
              aria-pressed={viewMode === 'chart'}
              aria-label="Cashflow bar chart view"
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewMode === 'chart'
                  ? 'bg-[#1B2321] text-white dark:bg-[#315446]'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-pressed={viewMode === 'table'}
              aria-label="Cashflow data table view"
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-[#1B2321] text-white dark:bg-[#315446]'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {screenReaderSummary}
      </p>

      {viewMode === 'chart' ? (
        !hasActivity ? (
          <div className="w-full h-48 flex items-center justify-center rounded-2xl bg-secondary/30 text-xs text-muted-foreground text-center px-4">
            Record income or expenses to compare monthly cashflow.
          </div>
        ) : (
        <div className="w-full h-48 pt-1">
          {isMounted ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyCashflowSeries} margin={{ top: 6, right: 6, left: 6, bottom: 0 }}>
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: 'rgb(var(--muted-foreground))' }}
                />
                <Tooltip
                  cursor={{ fill: 'rgb(var(--foreground) / 0.06)' }}
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const row = payload[0].payload;
                      return (
                        <div
                          role="tooltip"
                          className="p-3 rounded-2xl bg-card/95 backdrop-blur-md border border-border shadow-xl text-xs space-y-1"
                        >
                          <p className="font-bold text-foreground">{row.month}</p>
                          <p className="text-[#226E3F] dark:text-[#7CE0A1] font-semibold tabular-nums">
                            Money In: {maskOrFormat(row.income)}
                          </p>
                          <p className="text-[#B83838] dark:text-[#F3989B] font-semibold tabular-nums">
                            Money Out: {maskOrFormat(row.expense)}
                          </p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="income" fill="rgb(var(--income-text))" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="expense" fill="rgb(var(--expense-text))" radius={[6, 6, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="w-full h-full rounded-2xl bg-secondary/40 animate-pulse" aria-hidden="true" />
          )}
        </div>
        )
      ) : (
        <div className="w-full max-h-48 overflow-y-auto rounded-2xl border border-border/60">
          <table className="w-full text-left text-xs">
            <caption className="sr-only">Monthly Money In vs Money Out Table</caption>
            <thead>
              <tr className="border-b border-border/80 bg-secondary/50 text-[10px] uppercase tracking-wider text-muted-foreground">
                <th scope="col" className="py-2 px-3 font-bold">Month</th>
                <th scope="col" className="py-2 px-3 text-right font-bold">Money In</th>
                <th scope="col" className="py-2 px-3 text-right font-bold">Money Out</th>
                <th scope="col" className="py-2 px-3 text-right font-bold">Net</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {monthlyCashflowSeries.map((row) => (
                <tr key={row.month}>
                  <td className="py-2 px-3 font-semibold text-foreground">{row.label}</td>
                  <td className="py-2 px-3 text-right tabular-nums text-[#226E3F] dark:text-[#7CE0A1]">
                    {maskOrFormat(row.income)}
                  </td>
                  <td className="py-2 px-3 text-right tabular-nums text-[#B83838] dark:text-[#F3989B]">
                    {maskOrFormat(row.expense)}
                  </td>
                  <td className="py-2 px-3 text-right font-bold tabular-nums text-foreground">
                    {row.net < 0 && !isPrivacyMode ? '-' : ''}
                    {maskOrFormat(Math.abs(row.net))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </article>
  );
});
