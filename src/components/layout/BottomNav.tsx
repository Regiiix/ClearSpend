'use client';

import React, { useState, useEffect, memo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutGrid,
  Receipt,
  PieChart,
  PiggyBank,
  Settings,
  Plus,
} from 'lucide-react';
import { useFinance } from '@/context/FinanceContext';
import { cn } from '@/lib/utils';

export const BottomNav = memo(function BottomNav() {
  const pathname = usePathname();
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const { openAddModal } = useFinance();

  useEffect(() => {
    setPendingHref(null);
  }, [pathname]);

  const NAV_ITEMS = [
    { name: 'Dashboard', href: '/', icon: LayoutGrid },
    { name: 'Ledger', href: '/transactions', icon: Receipt },
    { name: 'Budget', href: '/budget', icon: PieChart },
    { name: 'Savings', href: '/savings', icon: PiggyBank },
    { name: 'Settings', href: '/settings', icon: Settings },
  ];

  return (
    <div className="fixed bottom-3 left-0 right-0 z-40 md:hidden flex items-center justify-center px-3 pointer-events-none pb-[env(safe-area-inset-bottom,0px)] select-none">
      <nav
        aria-label="Mobile Floating Dock"
        className="pointer-events-auto flex items-center justify-between gap-1 bg-card/95 backdrop-blur-md border border-black/5 dark:border-white/10 shadow-dock rounded-full px-2.5 py-1.5 max-w-md w-full"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href || pendingHref === item.href;
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={true}
              onClick={() => setPendingHref(item.href)}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'flex-1 flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl transition-all touch-target active:scale-95 cursor-pointer',
                isActive
                  ? 'bg-[#1B2321] dark:bg-primary text-white shadow-md scale-105'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span className="text-[10px] font-bold tracking-tight mt-0.5 leading-none">
                {item.name}
              </span>
            </Link>
          );
        })}

        {/* Floating Add CTA with Text */}
        <button
          type="button"
          onClick={() => openAddModal()}
          className="flex-1 flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl bg-[#315446] hover:bg-[#264338] text-white shadow-md active:scale-95 transition-transform touch-target cursor-pointer"
          aria-label="Add new transaction"
          title="Add New Transaction"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
          <span className="text-[10px] font-bold tracking-tight mt-0.5 leading-none">
            Add
          </span>
        </button>
      </nav>
    </div>
  );
});
