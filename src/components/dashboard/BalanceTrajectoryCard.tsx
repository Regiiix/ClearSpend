'use client';

import React, { useState, useEffect, useMemo, memo } from 'react';
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from 'recharts';
import { useFinance } from '@/context/FinanceContext';
import { useToast } from '@/context/ToastContext';
import { formatCurrency, getLocalTodayISO } from '@/lib/utils';
import { Transaction } from '@/lib/types';
import { LineChart, Table2 } from 'lucide-react';

type PeriodType = 'Weekly' | 'Monthly' | 'Yearly';

interface TrajectoryPoint {
  name: string;
  value: number;
  netChange: number;
}

function getTxDelta(tx: Transaction): number {
  if (tx.type === 'income') return tx.amount;
  if (tx.type === 'expense') return -tx.amount;
  return 0; // Transfers move money between own accounts and don't alter net worth
}

function buildTrajectorySeries(
  transactions: Transaction[],
  period: PeriodType,
  openingBalanceTotal: number
): TrajectoryPoint[] {
  if (transactions.length === 0 && openingBalanceTotal === 0) {
    return [];
  }

  const today = new Date();

  if (period === 'Weekly') {
    const days: TrajectoryPoint[] = [];
    const dayFormatter = new Intl.DateTimeFormat('en-US', { weekday: 'short' });
    const startWindow = new Date(today);
    startWindow.setDate(today.getDate() - 6);
    const startISO = getLocalTodayISO(startWindow);

    let running = openingBalanceTotal;
    const dayNetByISO = new Map<string, number>();

    for (const tx of transactions) {
      const delta = getTxDelta(tx);
      if (tx.date < startISO) {
        running += delta;
      } else {
        dayNetByISO.set(tx.date, (dayNetByISO.get(tx.date) || 0) + delta);
      }
    }

    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const iso = getLocalTodayISO(d);
      const dayNet = dayNetByISO.get(iso) || 0;
      running += dayNet;
      days.push({ name: dayFormatter.format(d), value: running, netChange: dayNet });
    }
    return days;
  }

  if (period === 'Monthly') {
    const year = today.getFullYear();
    const month = today.getMonth();
    const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;

    let running = openingBalanceTotal;
    const buckets = [
      { name: 'Days 1–7', min: 1, max: 7, net: 0 },
      { name: 'Days 8–14', min: 8, max: 14, net: 0 },
      { name: 'Days 15–21', min: 15, max: 21, net: 0 },
      { name: 'Days 22–31', min: 22, max: 31, net: 0 },
    ];

    for (const tx of transactions) {
      const delta = getTxDelta(tx);
      if (tx.date < `${monthPrefix}-01`) {
        running += delta;
      } else if (tx.date.startsWith(monthPrefix)) {
        const dayNum = Number(tx.date.slice(8, 10));
        const bucket = buckets.find((b) => dayNum >= b.min && dayNum <= b.max);
        if (bucket) bucket.net += delta;
      }
    }

    return buckets.map((b) => {
      running += b.net;
      return { name: b.name, value: running, netChange: b.net };
    });
  }

  // Yearly: aggregate by month across current year
  const currentYear = String(today.getFullYear());
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  let running = openingBalanceTotal;
  const monthNets = new Array(12).fill(0);

  for (const tx of transactions) {
    const delta = getTxDelta(tx);
    if (tx.date < `${currentYear}-01-01`) {
      running += delta;
    } else if (tx.date.startsWith(currentYear)) {
      const mIdx = Number(tx.date.slice(5, 7)) - 1;
      if (mIdx >= 0 && mIdx < 12) monthNets[mIdx] += delta;
    }
  }

  const maxMonth = today.getMonth();
  return monthNames.slice(0, maxMonth + 1).map((label, idx) => {
    const net = monthNets[idx];
    running += net;
    return { name: label, value: running, netChange: net };
  });
}

export const BalanceTrajectoryCard = memo(function BalanceTrajectoryCard() {
  const { transactions, accounts, netBalance, currency, totalIncome, totalExpense, isPrivacyMode } = useFinance();
  const { showToast } = useToast();
  const [period, setPeriod] = useState<PeriodType>('Monthly');
  const [viewMode, setViewMode] = useState<'chart' | 'table'>('chart');
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const handlePeriodChange = (newPeriod: PeriodType) => {
    if (newPeriod === period) return;
    setPeriod(newPeriod);
    showToast({
      title: 'Timeframe Updated',
      description: `Viewing ${newPeriod.toLowerCase()} net balance trajectory.`,
      type: 'info',
      duration: 2500,
    });
  };

  const savingsRate =
    totalIncome > 0
      ? Math.max(0, Math.round(((totalIncome - totalExpense) / totalIncome) * 100))
      : 0;

  const openingBalanceTotal = useMemo(
    () => accounts.reduce((sum, a) => sum + a.openingBalance, 0),
    [accounts]
  );

  const currentData = useMemo(
    () => buildTrajectorySeries(transactions, period, openingBalanceTotal),
    [transactions, period, openingBalanceTotal]
  );

  const maskOrFormat = (val: number, decimals = 0) => {
    if (isPrivacyMode) return `${currency.symbol}••••••`;
    const sign = val < 0 ? '-' : '';
    return `${sign}${formatCurrency(Math.abs(val), currency.symbol, decimals)}`;
  };

  const statusIsPositive = netBalance >= 0;

  const screenReaderSummary =
    currentData.length > 0
      ? `${period} balance trajectory: current net balance is ${maskOrFormat(
          netBalance,
          2
        )}, savings rate is ${savingsRate}%. Latest period checkpoint (${
          currentData[currentData.length - 1].name
        }) sits at ${maskOrFormat(currentData[currentData.length - 1].value, 0)}.`
      : 'No transactions recorded yet to chart a balance trajectory.';

  return (
    <article className="p-6 rounded-3xl bg-card shadow-soft-card border border-black/5 dark:border-white/5 flex flex-col justify-between h-full">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <h2 className="text-base font-bold text-foreground">Balance Trajectory</h2>
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
              statusIsPositive
                ? 'bg-[#E8F5EC] text-[#247040] dark:bg-[#1C3325] dark:text-[#7DE0A2]'
                : 'bg-[#FDECEC] text-[#C23C3C] dark:bg-[#381E22] dark:text-[#F3989B]'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                statusIsPositive
                  ? 'bg-[#247040] dark:bg-[#7DE0A2]'
                  : 'bg-[#C23C3C] dark:bg-[#F3989B]'
              }`}
              aria-hidden="true"
            />
            <span>{statusIsPositive ? 'Positive' : 'Deficit'}</span>
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Timeframe Pill Switcher */}
          <div
            role="tablist"
            aria-label="Timeframe"
            className="flex items-center p-1 rounded-xl bg-secondary/70 border border-border/60 text-xs"
          >
            {(['Weekly', 'Monthly', 'Yearly'] as PeriodType[]).map((p) => {
              const isActive = period === p;
              return (
                <button
                  key={p}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handlePeriodChange(p)}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#1B2321] text-white shadow-sm dark:bg-[#315446]'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {p}
                </button>
              );
            })}
          </div>

          {/* Chart vs Data Table Toggle */}
          <div
            role="group"
            aria-label="Trajectory View Mode"
            className="flex items-center p-1 rounded-xl bg-secondary/70 border border-border/60 text-xs"
          >
            <button
              type="button"
              onClick={() => setViewMode('chart')}
              aria-pressed={viewMode === 'chart'}
              aria-label="Trajectory chart view"
              className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                viewMode === 'chart'
                  ? 'bg-[#1B2321] text-white shadow-sm dark:bg-[#315446]'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <LineChart className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-pressed={viewMode === 'table'}
              aria-label="Trajectory data table view"
              className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-[#1B2321] text-white shadow-sm dark:bg-[#315446]'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Screen Reader live summary */}
      <p className="sr-only" aria-live="polite">
        {screenReaderSummary}
      </p>

      {/* Metric Pills Row */}
      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 sm:gap-4 mb-4">
        <div className="flex-1 min-w-[130px] p-3 rounded-2xl bg-secondary/50 border border-border/60 flex items-center justify-between gap-2.5 shadow-sm">
          <div>
            <span className="text-[10px] text-muted-foreground uppercase font-medium block">Savings Rate</span>
            <span className="text-sm font-bold text-foreground tabular-nums">{savingsRate}%</span>
          </div>
          <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-[#E8F5EC] text-[#247040] dark:bg-[#1C3325] dark:text-[#7DE0A2]">
            {totalIncome > 0 ? 'Active' : 'No Income'}
          </span>
        </div>

        <div className="flex-1 min-w-[130px] p-3 rounded-2xl bg-secondary/50 border border-border/60 flex items-center justify-between gap-2.5 shadow-sm">
          <div>
            <span className="text-[10px] text-muted-foreground uppercase font-medium block">Net Balance</span>
            <span className="text-sm font-bold text-foreground tabular-nums">
              {maskOrFormat(netBalance, 0)}
            </span>
          </div>
          <span
            className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums ${
              statusIsPositive
                ? 'bg-[#E8F5EC] text-[#247040] dark:bg-[#1C3325] dark:text-[#7DE0A2]'
                : 'bg-[#FDECEC] text-[#C23C3C] dark:bg-[#381E22] dark:text-[#F3989B]'
            }`}
          >
            {transactions.length} tx
          </span>
        </div>
      </div>

      {/* Chart or Accessible Table */}
      {currentData.length === 0 ? (
        <div className="w-full h-36 flex items-center justify-center rounded-2xl bg-secondary/30 text-xs text-muted-foreground text-center px-4">
          Record transactions to visualize your net balance trajectory over time.
        </div>
      ) : viewMode === 'chart' ? (
        <div className="w-full h-36 pt-2">
          {isMounted ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={currentData} margin={{ top: 5, right: 8, left: 8, bottom: 0 }}>
                <defs>
                  <linearGradient id="waveGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3D6657" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#3D6657" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: 'rgb(var(--muted-foreground))' }}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const pt = payload[0].payload as TrajectoryPoint;
                      return (
                        <div
                          role="tooltip"
                          className="p-2.5 rounded-xl bg-card/95 backdrop-blur-md border border-border shadow-lg text-xs font-semibold"
                        >
                          <p className="text-[10px] text-muted-foreground uppercase">{pt.name}</p>
                          <p className="font-bold text-foreground tabular-nums mt-0.5">
                            {maskOrFormat(pt.value, 2)}
                          </p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="#3D6657"
                  strokeWidth={2.5}
                  fill="url(#waveGradient)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="w-full h-full rounded-2xl bg-secondary/40 animate-pulse" aria-hidden="true" />
          )}
        </div>
      ) : (
        <div className="w-full max-h-36 overflow-y-auto rounded-2xl border border-border/60">
          <table className="w-full text-left text-xs">
            <caption className="sr-only">{period} Balance Trajectory Table</caption>
            <thead>
              <tr className="border-b border-border/80 bg-secondary/50 text-[10px] uppercase tracking-wider text-muted-foreground">
                <th scope="col" className="py-2 px-3 font-bold">Period</th>
                <th scope="col" className="py-2 px-3 text-right font-bold">Period Net</th>
                <th scope="col" className="py-2 px-3 text-right font-bold">Running Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {currentData.map((row) => (
                <tr key={row.name}>
                  <td className="py-2 px-3 font-semibold text-foreground">{row.name}</td>
                  <td className="py-2 px-3 text-right tabular-nums text-muted-foreground">
                    {maskOrFormat(row.netChange, 0)}
                  </td>
                  <td className="py-2 px-3 text-right font-bold tabular-nums text-foreground">
                    {maskOrFormat(row.value, 0)}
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
