'use client';

import React, { useState, memo } from 'react';
import { SpendingChart } from './SpendingChart';
import { MonthlyCashflowCard } from './MonthlyCashflowCard';
import { BalanceTrajectoryCard } from './BalanceTrajectoryCard';
import { PieChart, BarChart3, LineChart } from 'lucide-react';

type InsightTab = 'spending' | 'cashflow' | 'trajectory';

const TABS: { id: InsightTab; label: string; icon: typeof PieChart }[] = [
  { id: 'spending', label: 'Spending', icon: PieChart },
  { id: 'cashflow', label: 'Cashflow', icon: BarChart3 },
  { id: 'trajectory', label: 'Balance Trend', icon: LineChart },
];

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
