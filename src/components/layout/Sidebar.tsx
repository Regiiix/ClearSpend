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
  Sun,
  Moon,
} from 'lucide-react';
import { useFinance } from '@/context/FinanceContext';
import { useTheme } from '@/context/ThemeContext';
import { cn } from '@/lib/utils';

const NAV_LINKS = [
  { name: 'Dashboard', label: 'Dashboard', href: '/', icon: LayoutGrid },
  { name: 'Transactions', label: 'Ledger', href: '/transactions', icon: Receipt },
  { name: 'Budget Goals', label: 'Budget', href: '/budget', icon: PieChart },
  { name: 'Savings Goals', label: 'Savings', href: '/savings', icon: PiggyBank },
  { name: 'Settings', label: 'Settings', href: '/settings', icon: Settings },
];

export const Sidebar = memo(function Sidebar() {
  const pathname = usePathname();
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const { userProfile, openAddModal } = useFinance();
  const { theme, toggleTheme } = useTheme();

  // Reset pending selection once route transition completes
  useEffect(() => {
    setPendingHref(null);
  }, [pathname]);

  const initials =
    userProfile.name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'CS';

  return (
    <aside
      className="hidden md:flex flex-col items-center justify-between w-20 my-4 ml-4 py-4 px-2 rounded-3xl bg-card shadow-dock border border-black/5 dark:border-white/5 shrink-0 sticky top-4 h-[calc(100vh-2rem)] z-30 select-none"
      aria-label="Capsule Navigation Dock"
    >
      {/* Top Group: Primary Navigation */}
      <div className="flex flex-col items-center gap-2 w-full">
        {NAV_LINKS.map((item) => {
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
                'w-full py-2.5 px-1 rounded-2xl flex flex-col items-center justify-center transition-all duration-150 focus-visible:ring-2 focus-visible:ring-primary active:scale-95 cursor-pointer',
                isActive
                  ? 'bg-[#1B2321] dark:bg-primary text-white shadow-md'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary/80'
              )}
              title={item.name}
              aria-label={item.name}
            >
              <Icon className="w-4 h-4 stroke-[2]" aria-hidden="true" />
              <span className="text-[10px] font-bold tracking-tight mt-1 leading-none text-center">
                {item.label}
              </span>
            </Link>
          );
        })}

        {/* Quick Add Transaction Action Button with Explanatory Text */}
        <button
          type="button"
          onClick={() => openAddModal()}
          className="w-full py-2.5 px-1 rounded-2xl bg-[#315446] hover:bg-[#264338] text-white flex flex-col items-center justify-center shadow-md active:scale-95 transition-all mt-1 focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
          title="Add New Transaction"
          aria-label="Add New Transaction"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
          <span className="text-[10px] font-bold tracking-tight mt-1 leading-none text-center">
            New Entry
          </span>
        </button>
      </div>

      {/* Bottom Group: Theme Switcher & User Profile Avatar with Text */}
      <div className="flex flex-col items-center gap-2.5 w-full pt-3 border-t border-border/50">
        {/* Dedicated Theme Toggle Button with Explanatory Text */}
        <button
          type="button"
          onClick={toggleTheme}
          className="w-full py-2 px-1 rounded-2xl flex flex-col items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
          title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
          aria-label={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
        >
          {theme === 'light' ? (
            <Sun className="w-4 h-4 text-amber-500" aria-hidden="true" />
          ) : (
            <Moon className="w-4 h-4 text-sky-400" aria-hidden="true" />
          )}
          <span className="text-[10px] font-bold tracking-tight mt-1 leading-none text-center">
            {theme === 'light' ? 'Dark' : 'Light'}
          </span>
        </button>

        {/* User Profile Avatar Link with Explanatory Text */}
        <Link
          href="/settings"
          prefetch={true}
          onClick={() => setPendingHref('/settings')}
          className="w-full py-2 px-1 rounded-2xl flex flex-col items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
          title={`Profile: ${userProfile.name}`}
          aria-label={`User Profile: ${userProfile.name}`}
        >
          <div className="w-6 h-6 rounded-full bg-[#315446] text-white flex items-center justify-center text-[10px] font-bold ring-2 ring-[#315446]/20 shadow-sm">
            {initials}
          </div>
          <span className="text-[10px] font-bold tracking-tight mt-1 leading-none text-center truncate max-w-[56px]">
            Profile
          </span>
        </Link>
      </div>
    </aside>
  );
});
