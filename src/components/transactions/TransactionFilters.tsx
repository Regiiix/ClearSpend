'use client';

import React from 'react';
import { Search, X } from 'lucide-react';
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

  const handleTypeChange = (type: FilterOptions['type']) => {
    setFilters((prev) => ({ ...prev, type }));
  };

  const hasActiveFilters =
    filters.search !== '' ||
    filters.type !== 'all' ||
    filters.category !== 'all' ||
    (filters.accountId && filters.accountId !== 'all') ||
    (filters.month && filters.month !== 'all') ||
    Boolean(filters.startDate) ||
    Boolean(filters.endDate);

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

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-card border border-border shadow-sm space-y-4">
      {/* Top Row: Search, Period, and Sort */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            type="search"
            placeholder="Search e.g. Groceries, Salary, Rent, Dining Out..."
            value={filters.search}
            onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
            className="w-full pl-10 pr-12 py-2.5 bg-background border border-input rounded-xl text-sm placeholder:text-muted-foreground/60 text-foreground focus-visible:ring-2 focus-visible:ring-primary focus:outline-none touch-target"
            aria-label="Search transactions"
          />
          {filters.search && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setFilters((prev) => ({ ...prev, search: '' }));
              }}
              className="absolute right-1 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground touch-target flex items-center justify-center rounded-lg"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="month-filter-select" className="sr-only">
            Filter by month
          </label>
          <select
            id="month-filter-select"
            value={filters.month || 'all'}
            onChange={(e) => setFilters((prev) => ({ ...prev, month: e.target.value }))}
            className="w-full sm:w-36 px-3 py-2.5 bg-background border border-input rounded-xl text-xs font-semibold text-foreground focus-visible:ring-2 focus-visible:ring-primary focus:outline-none touch-target"
          >
            <option value="all">All Time</option>
            {availableMonths.map((ym) => (
              <option key={ym} value={ym}>
                {formatMonthLabel(ym)}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="sort-select" className="sr-only">
            Sort transactions
          </label>
          <select
            id="sort-select"
            value={filters.sortBy}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, sortBy: e.target.value as SortOrder }))
            }
            className="w-full sm:w-44 pl-3 pr-8 py-2.5 bg-background border border-input rounded-xl text-xs font-semibold text-foreground focus-visible:ring-2 focus-visible:ring-primary focus:outline-none touch-target"
          >
            <option value="date-desc">Date (Newest first)</option>
            <option value="date-asc">Date (Oldest first)</option>
            <option value="amount-desc">Amount (Highest first)</option>
            <option value="amount-asc">Amount (Lowest first)</option>
          </select>
        </div>
      </div>

      {/* Middle Row: Flow Segmented Filter & Category/Account Filters */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 pt-2 border-t border-border">
        <div
          role="radiogroup"
          aria-label="Filter by transaction type"
          className="flex items-center justify-between sm:justify-start p-1 bg-secondary rounded-xl text-xs w-full lg:w-auto"
        >
          <button
            type="button"
            role="radio"
            aria-checked={filters.type === 'all'}
            onClick={() => handleTypeChange('all')}
            className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg font-semibold transition-all touch-target text-center ${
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
            className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg font-semibold transition-all touch-target text-center ${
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
            className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg font-semibold transition-all touch-target text-center ${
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
            className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg font-semibold transition-all touch-target text-center ${
              filters.type === 'transfer'
                ? 'bg-card text-foreground font-bold shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Transfers
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto justify-between sm:justify-end">
          <div className="flex items-center gap-1.5">
            <label htmlFor="category-filter" className="text-xs text-muted-foreground font-medium shrink-0">
              Category:
            </label>
            <select
              id="category-filter"
              value={filters.category}
              onChange={(e) => setFilters((prev) => ({ ...prev, category: e.target.value }))}
              className="px-3 py-2 bg-background border border-input rounded-xl text-xs font-medium text-foreground focus-visible:ring-2 focus-visible:ring-primary focus:outline-none touch-target"
            >
              <option value="all">All Categories</option>
              {allCategories.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {accounts.length > 0 && (
            <div className="flex items-center gap-1.5">
              <label htmlFor="account-filter" className="text-xs text-muted-foreground font-medium shrink-0">
                Account:
              </label>
              <select
                id="account-filter"
                value={filters.accountId || 'all'}
                onChange={(e) => setFilters((prev) => ({ ...prev, accountId: e.target.value }))}
                className="px-3 py-2 bg-background border border-input rounded-xl text-xs font-medium text-foreground focus-visible:ring-2 focus-visible:ring-primary focus:outline-none touch-target"
              >
                <option value="all">All Accounts</option>
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Custom Date Range */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/60">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label htmlFor="filter-start-date" className="text-muted-foreground font-medium">
            From:
          </label>
          <input
            id="filter-start-date"
            type="date"
            value={filters.startDate || ''}
            onChange={(e) => setFilters((prev) => ({ ...prev, startDate: e.target.value }))}
            className="px-2.5 py-1.5 bg-background border border-input rounded-xl text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          />
          <label htmlFor="filter-end-date" className="text-muted-foreground font-medium ml-1">
            To:
          </label>
          <input
            id="filter-end-date"
            type="date"
            value={filters.endDate || ''}
            onChange={(e) => setFilters((prev) => ({ ...prev, endDate: e.target.value }))}
            className="px-2.5 py-1.5 bg-background border border-input rounded-xl text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="text-xs font-semibold text-primary hover:underline px-3 py-2 touch-target"
          >
            Reset Filters
          </button>
        )}
      </div>
    </div>
  );
}
