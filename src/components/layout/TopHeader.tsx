'use client';

import React, { useState, useRef, useEffect, useMemo, memo, startTransition } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { useFinance } from '@/context/FinanceContext';
import { useToast } from '@/context/ToastContext';
import { useTheme } from '@/context/ThemeContext';
import {
  Search,
  Bell,
  Plus,
  Sun,
  Moon,
  CheckCircle2,
  AlertTriangle,
  X,
  Sparkles,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  Eye,
  EyeOff,
  ShoppingBasket,
  Briefcase,
  Utensils,
  Zap,
  Car,
  Home,
  Laptop,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';

interface SuggestedSearch {
  label: string;
  category: 'Expense' | 'Income';
  icon: LucideIcon;
  color: string;
}

const SUGGESTED_SEARCHES: SuggestedSearch[] = [
  { label: 'Groceries', category: 'Expense', icon: ShoppingBasket, color: '#3D6657' },
  { label: 'Salary', category: 'Income', icon: Briefcase, color: '#247040' },
  { label: 'Dining Out', category: 'Expense', icon: Utensils, color: '#C45A38' },
  { label: 'Utilities & Bills', category: 'Expense', icon: Zap, color: '#C88A2E' },
  { label: 'Transportation', category: 'Expense', icon: Car, color: '#3D7068' },
  { label: 'Housing & Rent', category: 'Expense', icon: Home, color: '#264638' },
  { label: 'Freelance & Side Gig', category: 'Income', icon: Laptop, color: '#3A7563' },
  { label: 'Investments', category: 'Income', icon: TrendingUp, color: '#4E8752' },
];

export const TopHeader = memo(function TopHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const {
    userProfile,
    searchQuery,
    setSearchQuery,
    openAddModal,
    budgetGoals,
    transactions,
    isPrivacyMode,
    togglePrivacyMode,
  } = useFinance();
  const { showToast } = useToast();
  const { theme, toggleTheme } = useTheme();

  const [localSearch, setLocalSearch] = useState(searchQuery);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const notificationRef = useRef<HTMLDivElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Sync local search input when global searchQuery changes externally
  useEffect(() => {
    setLocalSearch(searchQuery);
  }, [searchQuery]);

  const firstName = userProfile.name ? userProfile.name.split(' ')[0] : 'there';

  // Find alert budgets for notifications (guard limitAmount > 0)
  const alertBudgets = useMemo(
    () => budgetGoals.filter((b) => b.limitAmount > 0 && b.currentSpent / b.limitAmount >= 0.75),
    [budgetGoals]
  );

  // Recent unique transaction notes or categories
  const recentItems = useMemo(() => {
    const list: string[] = [];
    for (const tx of transactions) {
      const candidate = tx.note || tx.category;
      if (candidate && !list.includes(candidate)) {
        list.push(candidate);
      }
      if (list.length >= 4) break;
    }
    return list;
  }, [transactions]);

  // Filter suggestions based on typed input
  const filteredSuggestions = useMemo(() => {
    if (!localSearch.trim()) return SUGGESTED_SEARCHES;
    const q = localSearch.toLowerCase();
    return SUGGESTED_SEARCHES.filter((s) => s.label.toLowerCase().includes(q));
  }, [localSearch]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!localSearch.trim()) {
      showToast({
        title: 'Search Query Empty',
        description: 'Type a keyword or click one of the suggested category chips below.',
        type: 'info',
        duration: 3000,
      });
      return;
    }
    setSearchQuery(localSearch);
    setIsSearchFocused(false);
    showToast({
      title: 'Searching Records',
      description: `Filtering ledger for "${localSearch}".`,
      type: 'info',
      duration: 2500,
    });
    if (pathname !== '/transactions') {
      router.push('/transactions');
    }
  };

  const handleSelectSuggestion = (value: string) => {
    setLocalSearch(value);
    setSearchQuery(value);
    setIsSearchFocused(false);
    showToast({
      title: 'Filter Applied',
      description: `Searching records for "${value}".`,
      type: 'info',
      duration: 2500,
    });
    if (pathname !== '/transactions') {
      router.push('/transactions');
    }
  };

  const handleFlowFilter = (type: 'income' | 'expense') => {
    setLocalSearch('');
    setSearchQuery('');
    setIsSearchFocused(false);
    showToast({
      title: 'Flow Filter Applied',
      description: `Showing ${type === 'income' ? 'Money In (Income)' : 'Money Out (Expense)'} records.`,
      type: 'info',
      duration: 2500,
    });
    router.push(`/transactions?type=${type}`);
  };

  const handleClearSearch = () => {
    setLocalSearch('');
    setSearchQuery('');
  };

  // Close dropdowns on outside click or escape key (only attach listeners when open)
  useEffect(() => {
    if (!isNotificationsOpen && !isSearchFocused) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setIsNotificationsOpen(false);
      }
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setIsSearchFocused(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsNotificationsOpen(false);
        setIsSearchFocused(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isNotificationsOpen, isSearchFocused]);

  const GreetingHeading = pathname === '/' ? 'h1' : 'p';

  return (
    <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 sm:mb-8 pt-2 relative z-20">
      {/* Left: Brand Sunburst + Dynamic Greeting */}
      <div className="flex items-center gap-3.5 sm:gap-4">
        <div className="p-1 rounded-2xl shrink-0 text-[#315446] dark:text-[#7A9A8B]">
          <BrandLogo size={42} />
        </div>
        <div>
          <GreetingHeading className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
            Hello, {firstName}!
          </GreetingHeading>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            {userProfile.greetingSubtitle || 'Track your spending, budgets, and cash flow at a glance'}
          </p>
        </div>
      </div>

      {/* Right: Floating Pill Search Bar + Actions */}
      <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-2.5 w-full md:w-auto">
        {/* Floating Pill Search Bar with Interactive Auto-Suggestions */}
        <div className="relative flex-1 min-w-0 sm:flex-initial sm:w-64 md:w-80" ref={searchContainerRef}>
          <form
            onSubmit={handleSearchSubmit}
            className="relative flex items-center bg-card shadow-soft-card rounded-full pl-3.5 sm:pl-4 pr-1 py-1 border border-black/5 dark:border-white/5 focus-within:ring-2 focus-within:ring-primary w-full"
          >
            <input
              id="global-search-input"
              role="combobox"
              type="search"
              placeholder="Search e.g. Groceries... (/)"
              value={localSearch}
              onFocus={() => setIsSearchFocused(true)}
              onChange={(e) => {
                const val = e.target.value;
                setLocalSearch(val);
                startTransition(() => {
                  setSearchQuery(val);
                });
              }}
              className="w-full min-w-0 text-xs sm:text-sm bg-transparent text-foreground placeholder:text-muted-foreground/60 focus:outline-none pr-1"
              aria-label="Search records and activity"
              aria-expanded={isSearchFocused}
              aria-controls="global-search-flyout"
              aria-autocomplete="list"
            />
            {localSearch && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="w-8 h-8 rounded-full text-muted-foreground hover:text-foreground flex items-center justify-center shrink-0 transition-colors focus-visible:ring-2 focus-visible:ring-primary"
                aria-label="Clear search query"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
            <button
              type="submit"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#1B2321] dark:bg-primary text-white flex items-center justify-center shrink-0 hover:bg-[#2C3532] dark:hover:bg-primary-hover transition-colors focus-visible:ring-2 focus-visible:ring-primary"
              aria-label="Submit search"
            >
              <Search className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
            </button>
          </form>

          {/* Interactive Suggestions Flyout Panel */}
          {isSearchFocused && (
            <div
              id="global-search-flyout"
              role="region"
              aria-label="Search suggestions"
              className="fixed top-28 left-4 right-4 sm:absolute sm:top-14 sm:left-0 sm:right-0 p-3.5 rounded-3xl bg-card border border-border shadow-2xl z-50 animate-in fade-in slide-in-from-top-2 duration-150 space-y-3 max-h-80 overflow-y-auto"
            >
              {/* Category Suggestions */}
              <div>
                <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-2 px-1">
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#315446] dark:text-[#7A9A8B]" aria-hidden="true" />
                    <span>{localSearch.trim() ? 'Matching Suggestions' : 'Suggested Categories'}</span>
                  </span>
                  <span className="text-[10px] lowercase font-normal">click to search</span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {filteredSuggestions.map((item) => {
                    const IconComp = item.icon;
                    return (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => handleSelectSuggestion(item.label)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-secondary/60 hover:bg-secondary text-xs font-semibold text-foreground transition-all active:scale-95"
                      >
                        <span
                          className="w-4 h-4 rounded-md flex items-center justify-center shrink-0"
                          style={{ color: item.color }}
                          aria-hidden="true"
                        >
                          <IconComp className="w-3.5 h-3.5 stroke-[2.2]" />
                        </span>
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                  {filteredSuggestions.length === 0 && (
                    <p className="text-xs text-muted-foreground px-1 py-1">
                      No matching categories. Press Enter to search all notes for &ldquo;{localSearch}&rdquo;.
                    </p>
                  )}
                </div>
              </div>

              {/* Quick Flow Filters */}
              <div className="pt-2 border-t border-border/60">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5 px-1">
                  Quick Flow Filters
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleFlowFilter('income')}
                    className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-[#226E3F] dark:text-[#7DE0A2] border border-emerald-200 dark:border-emerald-800 text-xs font-bold hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors touch-target"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Money In (Income)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleFlowFilter('expense')}
                    className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-[#B83838] dark:text-[#F3989B] border border-rose-200 dark:border-rose-800 text-xs font-bold hover:bg-rose-100 dark:hover:bg-rose-900/50 transition-colors touch-target"
                  >
                    <ArrowDownRight className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Money Out (Expense)</span>
                  </button>
                </div>
              </div>

              {/* Recent Records / History if available */}
              {recentItems.length > 0 && !localSearch.trim() && (
                <div className="pt-2 border-t border-border/60">
                  <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5 px-1">
                    <Clock className="w-3 h-3" aria-hidden="true" />
                    <span>Recent Activity</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {recentItems.map((note) => (
                      <button
                        key={note}
                        type="button"
                        onClick={() => handleSelectSuggestion(note)}
                        className="px-2.5 py-1 rounded-lg bg-card border border-border/80 hover:border-foreground/30 text-[11px] font-medium text-foreground transition-colors truncate max-w-[200px]"
                      >
                        {note}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Quick Add Transaction Pill Button (Mobile only — Desktop uses Sidebar dock) */}
        <button
          type="button"
          onClick={() => openAddModal()}
          className="md:hidden w-11 h-11 rounded-full bg-[#315446] text-white shadow-soft-card flex items-center justify-center hover:bg-[#264338] transition-all hover:scale-105 touch-target focus-visible:ring-2 focus-visible:ring-primary"
          aria-label="Add transaction"
          title="Add New Transaction (N)"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
        </button>

        {/* Bell Notification Button with Functional Flyout */}
        <div className="relative" ref={notificationRef}>
          <button
            type="button"
            onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
            className="relative w-11 h-11 rounded-full bg-card shadow-soft-card border border-black/5 dark:border-white/5 flex items-center justify-center text-muted-foreground hover:text-foreground transition-all hover:scale-105 touch-target focus-visible:ring-2 focus-visible:ring-primary"
            aria-label="View notifications"
            title="Budget Notifications"
            aria-expanded={isNotificationsOpen}
          >
            <Bell className="w-4 h-4" aria-hidden="true" />
            {alertBudgets.length > 0 && (
              <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-card" />
            )}
          </button>

          {/* Notifications Popover */}
          {isNotificationsOpen && (
            <div
              role="dialog"
              aria-label="Notifications"
              className="fixed top-28 left-4 right-4 sm:absolute sm:top-14 sm:left-auto sm:right-0 sm:w-80 max-w-sm mx-auto sm:mx-0 p-4 rounded-3xl bg-card border border-border shadow-2xl z-50 animate-in fade-in slide-in-from-top-2 duration-150"
            >
              <div className="flex items-center justify-between pb-2 mb-3 border-b border-border">
                <span className="text-xs font-bold text-foreground">Notifications</span>
                <button
                  type="button"
                  onClick={() => setIsNotificationsOpen(false)}
                  className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary touch-target flex items-center justify-center"
                  aria-label="Close notifications"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="space-y-2.5 max-h-60 overflow-y-auto">
                {alertBudgets.length > 0 ? (
                  alertBudgets.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        setIsNotificationsOpen(false);
                        router.push('/budget');
                      }}
                      className="w-full text-left p-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 flex items-start gap-2.5 text-xs hover:bg-amber-100/70 dark:hover:bg-amber-950/70 transition-colors"
                    >
                      <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <p className="font-bold text-amber-900 dark:text-amber-200">{b.category} Alert</p>
                        <p className="text-amber-800 dark:text-amber-300/80 mt-0.5">
                          Reached {Math.round((b.currentSpent / b.limitAmount) * 100)}% of monthly limit.
                        </p>
                      </div>
                    </button>
                  ))
                ) : (
                  <div className="p-3 text-center text-xs text-muted-foreground">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 mx-auto mb-1.5" aria-hidden="true" />
                    All budget limits and financial records are on track.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Privacy Shield Quick Toggle */}
        <button
          type="button"
          onClick={togglePrivacyMode}
          className={`w-11 h-11 rounded-full bg-card shadow-soft-card border border-black/5 dark:border-white/5 flex items-center justify-center transition-all hover:scale-105 touch-target focus-visible:ring-2 focus-visible:ring-primary ${
            isPrivacyMode ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground hover:text-foreground'
          }`}
          aria-label={isPrivacyMode ? 'Deactivate Privacy Shield' : 'Activate Privacy Shield (mask balances)'}
          title={isPrivacyMode ? 'Privacy Shield Active (Press P to unmask)' : 'Privacy Shield Off (Press P to mask)'}
        >
          {isPrivacyMode ? (
            <EyeOff className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
          ) : (
            <Eye className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
          )}
        </button>

        {/* Dedicated Theme Toggle Button (Mobile only — Desktop uses Sidebar dock) */}
        <button
          type="button"
          onClick={toggleTheme}
          className="md:hidden w-11 h-11 rounded-full bg-card shadow-soft-card border border-black/5 dark:border-white/5 flex items-center justify-center text-muted-foreground hover:text-foreground transition-all hover:scale-105 touch-target focus-visible:ring-2 focus-visible:ring-primary"
          aria-label={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} theme`}
          title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} theme`}
        >
          {theme === 'light' ? (
            <Moon className="w-4 h-4 text-slate-600" aria-hidden="true" />
          ) : (
            <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" />
          )}
        </button>
      </div>
    </header>
  );
});
