'use client';

import React, { useState, useEffect, startTransition } from 'react';
import { Search, X, SlidersHorizontal, RotateCcw } from 'lucide-react';
import { FilterOptions, SortOrder } from '@/lib/types';
import { useFinance } from '@/context/FinanceContext';

interface TransactionFiltersProps {
  filters: FilterOptions;
  setFilters: React.Dispatch<React.SetStateAction<FilterOptions>>;
  totalMatches: number;
}

function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  if (!y || !m) return ym;
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
  });
}

export function TransactionFilters({ filters, setFilters }: TransactionFiltersProps) {
  const { availableMonths, setSearchQuery, allCategories, accounts } = useFinance();

  const advancedCount = [
    filters.category !== 'all',
    Boolean(filters.accountId && filters.accountId !== 'all'),
    Boolean(filters.month && filters.month !== 'all'),
    Boolean(filters.startDate),
    Boolean(filters.endDate),
    filters.sortBy !== 'date-desc',
  ].filter(Boolean).length;

  const [showAdvanced, setShowAdvanced] = useState(
    () =>
      filters.category !== 'all' ||
      Boolean(filters.accountId && filters.accountId !== 'all') ||
      Boolean(filters.month && filters.month !== 'all') ||
      Boolean(filters.startDate) ||
      Boolean(filters.endDate)
  );

  // Auto-open if external navigation (e.g. SpendingChart click) sets category/account/month
  useEffect(() => {
    if (
      filters.category !== 'all' ||
      (filters.accountId && filters.accountId !== 'all') ||
      (filters.month && filters.month !== 'all')
    ) {
      setShowAdvanced(true);
    }
  }, [filters.category, filters.accountId, filters.month]);

  const handleTypeChange = (type: FilterOptions['type']) => {
    setFilters((prev) => ({ ...prev, type }));
  };

  const hasAnyFilter = filters.search !== '' || filters.type !== 'all' || advancedCount > 0;

  const clearFilters = () => {
    setSearchQuery('');
    setFilters({
      search: '',
      type: 'all',
      category: 'all',
      accountId: 'all',
      month: 'all',
      startDate: '',
      endDate: '',
      sortBy: 'date-desc',
    });
  };

  const missingCategory =
    filters.category !== 'all' &&
    filters.category !== 'Account Transfer' &&
    !allCategories.some((c) => c.name === filters.category);

  const missingAccount =
    filters.accountId &&
    filters.accountId !== 'all' &&
    !accounts.some((a) => a.id === filters.accountId);

  return (
    <div className="p-4 sm:p-5 rounded-3xl bg-card border border-border shadow-soft-card space-y-3.5">
      {/* Row 1: Search + Quick Type Pills + Filters Toggle */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1 min-w-0">
          <Search
            className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            placeholder="Search notes, categories..."
            value={filters.search}
            onChange={(e) => {
              const val = e.target.value;
              setFilters((prev) => ({ ...prev, search: val }));
              startTransition(() => {
                setSearchQuery(val);
              });
            }}
            className="w-full pl-10 pr-11 py-2.5 bg-background border border-input rounded-2xl text-sm placeholder:text-muted-foreground/60 text-foreground focus-visible:ring-2 focus-visible:ring-primary focus:outline-none touch-target"
            aria-label="Search transactions"
          />
          {filters.search && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setFilters((prev) => ({ ...prev, search: '' }));
              }}
              className="absolute right-1 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground touch-target flex items-center justify-center rounded-xl"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Quick Type Segmented Control */}
          <div
            role="radiogroup"
            aria-label="Filter by transaction type"
            className="flex items-center p-1 bg-secondary rounded-2xl text-xs flex-1 sm:flex-initial"
          >
            <button
              type="button"
              role="radio"
              aria-checked={filters.type === 'all'}
              onClick={() => handleTypeChange('all')}
              className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-xl font-semibold transition-all touch-target text-center ${
                filters.type === 'all'
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              All
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={filters.type === 'income'}
              onClick={() => handleTypeChange('income')}
              className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-xl font-semibold transition-all touch-target text-center whitespace-nowrap ${
                filters.type === 'income'
                  ? 'bg-card text-income font-bold shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Money In
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={filters.type === 'expense'}
              onClick={() => handleTypeChange('expense')}
              className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-xl font-semibold transition-all touch-target text-center whitespace-nowrap ${
                filters.type === 'expense'
                  ? 'bg-card text-expense font-bold shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Money Out
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={filters.type === 'transfer'}
              onClick={() => handleTypeChange('transfer')}
              className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-xl font-semibold transition-all touch-target text-center ${
                filters.type === 'transfer'
                  ? 'bg-card text-foreground font-bold shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Transfers
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            aria-expanded={showAdvanced}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl border text-xs font-semibold transition-colors touch-target ${
              showAdvanced || advancedCount > 0
                ? 'border-primary/40 bg-primary/10 text-primary dark:text-accent-foreground'
                : 'border-border bg-background hover:bg-secondary text-foreground'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Filters{advancedCount > 0 ? ` (${advancedCount})` : ''}</span>
          </button>

          {hasAnyFilter && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-2xl text-xs font-semibold text-primary hover:bg-secondary touch-target"
              aria-label="Reset filters"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Collapsible Advanced Filters Panel */}
      {showAdvanced && (
        <div className="pt-3 border-t border-border/70 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 animate-in fade-in slide-in-from-top-2 duration-150">
          <div>
            <label htmlFor="month-filter-select" className="block text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">
              Month
            </label>
            <select
              id="month-filter-select"
              value={filters.month || 'all'}
              onChange={(e) => setFilters((prev) => ({ ...prev, month: e.target.value }))}
              className="w-full px-3 py-2 bg-background border border-input rounded-xl text-xs font-semibold text-foreground focus-visible:ring-2 focus-visible:ring-primary focus:outline-none touch-target"
            >
              <option value="all">All Time</option>
              {availableMonths.map((ym) => (
                <option key={ym} value={ym}>
                  {formatMonthLabel(ym)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="category-filter" className="block text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">
              Category
            </label>
            <select
              id="category-filter"
              value={filters.category}
              onChange={(e) => setFilters((prev) => ({ ...prev, category: e.target.value }))}
              className="w-full px-3 py-2 bg-background border border-input rounded-xl text-xs font-medium text-foreground focus-visible:ring-2 focus-visible:ring-primary focus:outline-none touch-target"
            >
              <option value="all">All Categories</option>
              {missingCategory && (
                <option value={filters.category}>{filters.category} (Deleted)</option>
              )}
              {allCategories.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
              <option value="Account Transfer">Account Transfer</option>
            </select>
          </div>

          {accounts.length > 0 && (
            <div>
              <label htmlFor="account-filter" className="block text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                Account
              </label>
              <select
                id="account-filter"
                value={filters.accountId || 'all'}
                onChange={(e) => setFilters((prev) => ({ ...prev, accountId: e.target.value }))}
                className="w-full px-3 py-2 bg-background border border-input rounded-xl text-xs font-medium text-foreground focus-visible:ring-2 focus-visible:ring-primary focus:outline-none touch-target"
              >
                <option value="all">All Accounts</option>
                {missingAccount && (
                  <option value={filters.accountId}>Removed Account</option>
                )}
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label htmlFor="sort-select" className="block text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">
              Sort Order
            </label>
            <select
              id="sort-select"
              value={filters.sortBy}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, sortBy: e.target.value as SortOrder }))
              }
              className="w-full px-3 py-2 bg-background border border-input rounded-xl text-xs font-semibold text-foreground focus-visible:ring-2 focus-visible:ring-primary focus:outline-none touch-target"
            >
              <option value="date-desc">Date (Newest first)</option>
              <option value="date-asc">Date (Oldest first)</option>
              <option value="amount-desc">Amount (Highest first)</option>
              <option value="amount-asc">Amount (Lowest first)</option>
            </select>
          </div>

          <div>
            <label htmlFor="filter-start-date" className="block text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">
              From Date
            </label>
            <input
              id="filter-start-date"
              type="date"
              max={filters.endDate || undefined}
              value={filters.startDate || ''}
              onChange={(e) => setFilters((prev) => ({ ...prev, startDate: e.target.value }))}
              className="w-full px-3 py-2 bg-background border border-input rounded-xl text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary touch-target"
            />
          </div>

          <div>
            <label htmlFor="filter-end-date" className="block text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">
              To Date
            </label>
            <input
              id="filter-end-date"
              type="date"
              min={filters.startDate || undefined}
              value={filters.endDate || ''}
              onChange={(e) => setFilters((prev) => ({ ...prev, endDate: e.target.value }))}
              className="w-full px-3 py-2 bg-background border border-input rounded-xl text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary touch-target"
            />
          </div>
        </div>
      )}
    </div>
  );
}
