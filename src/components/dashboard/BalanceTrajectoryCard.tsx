'use client';

import React, { useState, useEffect, memo } from 'react';
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { useFinance } from '@/context/FinanceContext';
import { useToast } from '@/context/ToastContext';
import { formatCurrency } from '@/lib/utils';

type PeriodType = 'Weekly' | 'Monthly' | 'Yearly';

const DATASETS: Record<PeriodType, { name: string; value: number }[]> = {
  Weekly: [
    { name: 'Mon', value: 48500 },
    { name: 'Tue', value: 49800 },
    { name: 'Wed', value: 48200 },
    { name: 'Thu', value: 50900 },
    { name: 'Fri', value: 53100 },
    { name: 'Sat', value: 51900 },
    { name: 'Sun', value: 52422 },
  ],
  Monthly: [
    { name: 'W1', value: 38000 },
    { name: 'W2', value: 41000 },
    { name: 'W3', value: 36000 },
    { name: 'W4', value: 48000 },
    { name: 'W5', value: 42000 },
    { name: 'W6', value: 52422 },
    { name: 'W7', value: 49000 },
    { name: 'W8', value: 54000 },
  ],
  Yearly: [
    { name: 'Jan', value: 31000 },
    { name: 'Mar', value: 37500 },
    { name: 'May', value: 42000 },
    { name: 'Jul', value: 46800 },
    { name: 'Sep', value: 49200 },
    { name: 'Nov', value: 54000 },
  ],
};

export const BalanceTrajectoryCard = memo(function BalanceTrajectoryCard() {
  const { netBalance, currency, totalIncome, totalExpense, isPrivacyMode } = useFinance();
  const { showToast } = useToast();
  const [period, setPeriod] = useState<PeriodType>('Monthly');
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const handlePeriodChange = (newPeriod: PeriodType) => {
    if (newPeriod === period) return;
    setPeriod(newPeriod);
    showToast({
      title: 'Timeframe Updated',
      description: `Viewing ${newPeriod.toLowerCase()} financial trajectory and savings momentum.`,
      type: 'info',
      duration: 2500,
    });
  };

  const savingsRate =
    totalIncome > 0
      ? Math.max(0, Math.round(((totalIncome - totalExpense) / totalIncome) * 100))
      : 43.5;

  const displayBalance = netBalance !== 0 ? netBalance : 52422;

  const currentData = DATASETS[period];

  return (
    <article className="p-6 rounded-3xl bg-card shadow-soft-card border border-black/5 dark:border-white/5 flex flex-col justify-between h-full">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <h2 className="text-base font-bold text-foreground">Balance</h2>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#E8F5EC] text-[#247040] dark:bg-[#1C3325] dark:text-[#7DE0A2]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#247040] dark:bg-[#7DE0A2]" />
            <span>On track</span>
          </span>
        </div>

        {/* Timeframe Pill Switcher with Active Feedback */}
        <div
          role="tablist"
          aria-label="Timeframe"
          className="flex items-center p-1 rounded-xl bg-secondary/70 border border-border/60 text-xs self-start sm:self-auto"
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
                    ? 'bg-[#1B2321] text-white shadow-xs dark:bg-[#315446]'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {p}
              </button>
            );
          })}
        </div>
      </div>

      {/* Metric Pills Row */}
      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 sm:gap-4 mb-4">
        {/* Saves Pill */}
        <div className="flex-1 min-w-[130px] p-3 rounded-2xl bg-secondary/50 border border-border/60 flex items-center justify-between gap-2.5 shadow-sm">
          <div>
            <span className="text-[10px] text-muted-foreground uppercase font-medium block">Saves</span>
            <span className="text-sm font-bold text-foreground">{savingsRate.toFixed(2)}%</span>
          </div>
          <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-[#E8F5EC] text-[#247040] dark:bg-[#1C3325] dark:text-[#7DE0A2]">
            +2.45%
          </span>
        </div>

        {/* Balance Pill */}
        <div className="flex-1 min-w-[130px] p-3 rounded-2xl bg-secondary/50 border border-border/60 flex items-center justify-between gap-2.5 shadow-sm">
          <div>
            <span className="text-[10px] text-muted-foreground uppercase font-medium block">Balance</span>
            <span className="text-sm font-bold text-foreground">
              {isPrivacyMode ? `${currency.symbol}••••••` : formatCurrency(displayBalance, currency.symbol, 0)}
            </span>
          </div>
          <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-[#FDECEC] text-[#C23C3C] dark:bg-[#381E22] dark:text-[#F3989B]">
            -4.75%
          </span>
        </div>
      </div>

      {/* Smooth Wavy Line / Area Chart matching design */}
      <div className="w-full h-36 pt-2">
        {isMounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={currentData} margin={{ top: 5, right: 5, left: 5, bottom: 0 }}>
              <defs>
                <linearGradient id="waveGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3D6657" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#3D6657" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="p-2 rounded-xl bg-card border border-border shadow-md text-xs font-semibold">
                        {isPrivacyMode ? `${currency.symbol}••••••` : formatCurrency(payload[0].value as number, currency.symbol)}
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
                fillOpacity={1}
                fill="url(#waveGradient)"
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          /* Instant CSS/SVG placeholder preventing layout shift or SSR thrashing */
          <div className="w-full h-full flex items-end px-2 pb-1 opacity-70 animate-pulse">
            <svg viewBox="0 0 400 100" className="w-full h-full overflow-visible" preserveAspectRatio="none">
              <path
                d="M0,70 Q50,40 100,55 T200,30 T300,50 T400,20 L400,100 L0,100 Z"
                fill="rgba(61, 102, 87, 0.12)"
              />
              <path
                d="M0,70 Q50,40 100,55 T200,30 T300,50 T400,20"
                fill="none"
                stroke="#3D6657"
                strokeWidth="2.5"
              />
            </svg>
          </div>
        )}
      </div>
    </article>
  );
});
