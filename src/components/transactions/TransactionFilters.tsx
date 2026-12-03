'use client';

import React from 'react';
import { Search, X } from 'lucide-react';
import { CATEGORIES } from '@/lib/constants';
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
  const { availableMonths, setSearchQuery } = useFinance();

  const handleTypeChange = (type: 'all' | 'income' | 'expense') => {
    setFilters((prev) => ({ ...prev, type }));
  };

  const hasActiveFilters =
    filters.search !== '' ||
    filters.type !== 'all' ||
    filters.category !== 'all' ||
    (filters.month && filters.month !== 'all');

  const clearFilters = () => {
    setSearchQuery('');
    setFilters({
      search: '',
      type: 'all',
      category: 'all',
      month: 'all',
      sortBy: 'date-desc',
    });
  };

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-card border border-border shadow-sm space-y-4">
      {/* Top Row: Search, Period, and Sort */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Search Input */}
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

        {/* Month / Period Filter */}
        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="month-filter-select" className="sr-only">
            Filter by month
          </label>
          <select
            id="month-filter-select"
            value={filters.month || 'all'}
            onChange={(e) => setFilters((prev) => ({ ...prev, month: e.target.value }))}
            className="w-full sm:w-40 px-3 py-2.5 bg-background border border-input rounded-xl text-xs font-semibold text-foreground focus-visible:ring-2 focus-visible:ring-primary focus:outline-none touch-target"
          >
            <option value="all">All Time</option>
            {availableMonths.map((ym) => (
              <option key={ym} value={ym}>
                {formatMonthLabel(ym)}
              </option>
            ))}
          </select>
        </div>

        {/* Sort Dropdown */}
        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="sort-select" className="sr-only">
            Sort transactions
          </label>
          <div className="relative w-full sm:w-auto">
            <select
              id="sort-select"
              value={filters.sortBy}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, sortBy: e.target.value as SortOrder }))
              }
              className="w-full sm:w-48 pl-3 pr-8 py-2.5 bg-background border border-input rounded-xl text-xs font-semibold text-foreground focus-visible:ring-2 focus-visible:ring-primary focus:outline-none touch-target"
            >
              <option value="date-desc">Date (Newest first)</option>
              <option value="date-asc">Date (Oldest first)</option>
              <option value="amount-desc">Amount (Highest first)</option>
              <option value="amount-asc">Amount (Lowest first)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Bottom Row: Segmented Flow Filter & Category Filter */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2 border-t border-border">
        {/* Segmented Flow (All / In / Out) */}
        <div
          role="radiogroup"
          aria-label="Filter by transaction type"
          className="flex items-center justify-between sm:justify-start p-1 bg-secondary rounded-xl text-xs w-full sm:w-auto"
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
        </div>

        {/* Category selector */}
        <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto">
          <label htmlFor="category-filter" className="text-xs text-muted-foreground font-medium shrink-0">
            Category:
          </label>
          <select
            id="category-filter"
            value={filters.category}
            onChange={(e) => setFilters((prev) => ({ ...prev, category: e.target.value }))}
            className="flex-1 sm:flex-initial px-3 py-2 bg-background border border-input rounded-xl text-xs font-medium text-foreground focus-visible:ring-2 focus-visible:ring-primary focus:outline-none touch-target"
          >
            <option value="all">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat.id} value={cat.name}>
                {cat.name}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-semibold text-primary hover:underline px-3 py-2 touch-target"
            >
              Reset
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
