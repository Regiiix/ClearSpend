'use client';

import React, { memo } from 'react';
import Link from 'next/link';
import { useFinance } from '@/context/FinanceContext';
import { Settings2 } from 'lucide-react';

export const ProfileCard = memo(function ProfileCard() {
  const { userProfile, transactions, budgetGoals, totalIncome, totalExpense } = useFinance();

  const initials =
    userProfile.name
      .split(' ')
      .filter(Boolean)
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'CS';

  const savingsRate =
    totalIncome > 0
      ? Math.max(0, Math.round(((totalIncome - totalExpense) / totalIncome) * 100))
      : 0;

  return (
    <article className="p-6 rounded-3xl bg-card shadow-soft-card border border-black/5 dark:border-white/5 flex flex-col items-center justify-between text-center h-full group hover:border-[#315446]/30 transition-all">
      <Link
        href="/settings"
        className="flex flex-col items-center w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-2xl p-1"
        title={`View and edit ${userProfile.name}'s profile settings`}
      >
        {/* User Avatar with outer Sage ring */}
        <div className="relative mb-3">
          <div className="w-20 h-20 rounded-full bg-[#E8EFEA] dark:bg-[#25332C] p-1.5 shadow-sm group-hover:scale-105 transition-transform duration-200">
            <div className="w-full h-full rounded-full bg-[#3D6657] text-white flex items-center justify-center text-xl font-extrabold shadow-inner overflow-hidden">
              {userProfile.avatarUrl ? (
                <img
                  src={userProfile.avatarUrl}
                  alt={userProfile.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="select-none tracking-wider">{initials}</span>
              )}
            </div>
          </div>
        </div>

        {/* User Identity */}
        <h2 className="text-base font-bold text-foreground tracking-tight group-hover:text-primary transition-colors">
          {userProfile.name}
        </h2>
        <p className="text-xs text-muted-foreground mt-0.5 truncate max-w-full">
          {userProfile.email || 'Local offline ledger'}
        </p>

        <span className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#315446] dark:text-[#7A9A8B] hover:underline">
          <Settings2 className="w-3 h-3" aria-hidden="true" />
          <span>Manage Profile</span>
        </span>
      </Link>

      {/* 3-Column Live ClearSpend Stats Footer */}
      <div className="grid grid-cols-3 gap-2 w-full pt-4 mt-4 border-t border-border">
        <div>
          <span className="text-[10px] text-muted-foreground uppercase font-medium block">Records</span>
          <span className="text-base font-bold text-foreground tabular-nums">{transactions.length}</span>
        </div>
        <div>
          <span className="text-[10px] text-muted-foreground uppercase font-medium block">Budgets</span>
          <span className="text-base font-bold text-foreground tabular-nums">{budgetGoals.length}</span>
        </div>
        <div>
          <span className="text-[10px] text-muted-foreground uppercase font-medium block">Saved</span>
          <span className="text-base font-bold text-foreground tabular-nums">{savingsRate}%</span>
        </div>
      </div>
    </article>
  );
});
