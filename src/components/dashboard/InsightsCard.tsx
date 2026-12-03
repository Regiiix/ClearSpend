'use client';

import React, { useState, memo } from 'react';
import dynamic from 'next/dynamic';
import { PieChart, BarChart3, LineChart } from 'lucide-react';

function InsightChartSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="p-6 sm:p-7 rounded-3xl bg-card shadow-soft-card border border-black/5 dark:border-white/5 min-h-[340px] flex flex-col justify-between animate-pulse"
    >
      <div className="space-y-2 pb-4 border-b border-border/50">
        <div className="h-5 w-44 rounded-lg bg-secondary" />
        <div className="h-3 w-64 rounded-lg bg-secondary/70" />
      </div>
      <div className="flex-1 my-4 rounded-2xl bg-secondary/40" />
    </div>
  );
}

const SpendingChart = dynamic(
  () => import('./SpendingChart').then((m) => m.SpendingChart),
  { ssr: false, loading: () => <InsightChartSkeleton /> }
);
const MonthlyCashflowCard = dynamic(
  () => import('./MonthlyCashflowCard').then((m) => m.MonthlyCashflowCard),
  { ssr: false, loading: () => <InsightChartSkeleton /> }
);
const BalanceTrajectoryCard = dynamic(
  () => import('./BalanceTrajectoryCard').then((m) => m.BalanceTrajectoryCard),
  { ssr: false, loading: () => <InsightChartSkeleton /> }
);

type InsightTab = 'spending' | 'cashflow' | 'trajectory';

const TABS: { id: InsightTab; label: string; icon: typeof PieChart }[] = [
  { id: 'spending', label: 'Spending', icon: PieChart },
  { id: 'cashflow', label: 'Cashflow', icon: BarChart3 },
  { id: 'trajectory', label: 'Balance Trend', icon: LineChart },
];

function preloadInsightTab(tab: InsightTab) {
  if (tab === 'spending') void import('./SpendingChart');
  else if (tab === 'cashflow') void import('./MonthlyCashflowCard');
  else void import('./BalanceTrajectoryCard');
}

export const InsightsCard = memo(function InsightsCard() {
  const [activeTab, setActiveTab] = useState<InsightTab>('spending');

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h2 className="text-sm font-bold text-muted-foreground uppercase tracking-wider px-1">
          Insights
        </h2>
        <div
          role="tablist"
          aria-label="Financial insights views"
          className="inline-flex items-center p-1 rounded-2xl bg-card border border-border shadow-soft-card gap-1"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveTab(tab.id)}
                onMouseEnter={() => preloadInsightTab(tab.id)}
                onFocus={() => preloadInsightTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer touch-target ${
                  isSelected
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground hover:bg-secondary/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div role="tabpanel" aria-label={TABS.find((t) => t.id === activeTab)?.label}>
        {activeTab === 'spending' && <SpendingChart />}
        {activeTab === 'cashflow' && <MonthlyCashflowCard />}
        {activeTab === 'trajectory' && <BalanceTrajectoryCard />}
      </div>
    </div>
  );
});
