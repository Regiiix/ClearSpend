'use client';

import React, { useState, useMemo, useEffect, useRef, useCallback, useDeferredValue, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useFinance } from '@/context/FinanceContext';
import { useConfirmation } from '@/context/ConfirmationContext';
import { useToast } from '@/context/ToastContext';
import { TransactionItem } from '@/components/transactions/TransactionItem';
import { TransactionFilters } from '@/components/transactions/TransactionFilters';
import { FilterOptions, Transaction } from '@/lib/types';
import {
  PlusCircle,
  Receipt,
  ArrowDownRight,
  ArrowUpRight,
  Download,
  Upload,
  Trash2,
  Tag,
  CheckSquare,
  MoreHorizontal,
} from 'lucide-react';
import { formatCurrency, formatDate, getLocalTodayISO } from '@/lib/utils';

function getDayGroupLabel(dateISO: string, todayISO: string, yesterdayISO: string): string {
  if (!dateISO) return 'Undated';
  if (dateISO === todayISO) return 'Today';
  if (dateISO === yesterdayISO) return 'Yesterday';
  return formatDate(dateISO);
}

const PAGE_SIZE = 60;

function TransactionsPageContent() {
  const searchParams = useSearchParams();
  const {
    transactions,
    accounts,
    currency,
    openAddModal,
    deleteTransaction,
    duplicateTransaction,
    bulkDeleteTransactions,
    bulkUpdateCategory,
    searchQuery,
    setSearchQuery,
    isPrivacyMode,
    exportTransactionsCSV,
    importTransactionsCSV,
    allCategories,
  } = useFinance();

  const { confirmAction } = useConfirmation();
  const { showToast } = useToast();
  const csvInputRef = useRef<HTMLInputElement>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);

  const urlType = searchParams.get('type');
  const urlSearch = searchParams.get('search') || searchParams.get('q');
  const urlCategory = searchParams.get('category');

  const [filters, setFilters] = useState<FilterOptions>(() => ({
    search: urlSearch ?? searchQuery ?? '',
    type:
      urlType === 'income' || urlType === 'expense' || urlType === 'transfer' ? urlType : 'all',
    category: urlCategory || 'all',
    accountId: 'all',
    month: 'all',
    startDate: '',
    endDate: '',
    sortBy: 'date-desc',
  }));

  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkCategory, setBulkCategory] = useState<string>('');
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);

  const deferredFilters = useDeferredValue(filters);

  useEffect(() => {
    setVisibleLimit(PAGE_SIZE);
  }, [deferredFilters]);

  // Sync URL query params
  useEffect(() => {
    if (urlSearch !== null) {
      setSearchQuery(urlSearch);
    }
    setFilters((prev) => ({
      ...prev,
      type:
        urlType === 'income' || urlType === 'expense' || urlType === 'transfer'
          ? urlType
          : urlType === 'all'
            ? 'all'
            : prev.type,
      category: urlCategory || prev.category,
      search: urlSearch !== null ? urlSearch : prev.search,
    }));
  }, [urlType, urlCategory, urlSearch, setSearchQuery]);

  // Sync if global search in top header changes
  useEffect(() => {
    if (urlSearch !== null && searchQuery === '') return;
    if (searchQuery !== filters.search) {
      setFilters((prev) => ({ ...prev, search: searchQuery }));
    }
  }, [searchQuery, filters.search, urlSearch]);

  // Close More dropdown on outside click or Escape
  useEffect(() => {
    if (!isMoreMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setIsMoreMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMoreMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [isMoreMenuOpen]);

  // Filtered and sorted transactions (deferred filters keep typing responsive on large ledgers)
  const filteredTransactions = useMemo(() => {
    const qLower = deferredFilters.search.trim().toLowerCase();
    const filtered = transactions.filter((tx) => {
      if (qLower) {
        const matchCategory = tx.category.toLowerCase().includes(qLower);
        const matchNote = tx.note?.toLowerCase().includes(qLower) || false;
        if (!matchCategory && !matchNote) return false;
      }

      if (deferredFilters.type !== 'all' && tx.type !== deferredFilters.type) {
        return false;
      }

      if (deferredFilters.category !== 'all' && tx.category !== deferredFilters.category) {
        return false;
      }

      if (deferredFilters.accountId && deferredFilters.accountId !== 'all') {
        if (tx.accountId !== deferredFilters.accountId && tx.toAccountId !== deferredFilters.accountId) {
          return false;
        }
      }

      if (deferredFilters.month && deferredFilters.month !== 'all' && !tx.date?.startsWith(deferredFilters.month)) {
        return false;
      }

      if (deferredFilters.startDate && tx.date < deferredFilters.startDate) {
        return false;
      }

      if (deferredFilters.endDate && tx.date > deferredFilters.endDate) {
        return false;
      }

      return true;
    });

    return filtered.sort((a, b) => {
      if (deferredFilters.sortBy === 'date-desc') {
        return b.date.localeCompare(a.date);
      }
      if (deferredFilters.sortBy === 'date-asc') {
        return a.date.localeCompare(b.date);
      }
      if (deferredFilters.sortBy === 'amount-desc') {
        return b.amount - a.amount;
      }
      if (deferredFilters.sortBy === 'amount-asc') {
        return a.amount - b.amount;
      }
      return 0;
    });
  }, [transactions, deferredFilters]);

  // Prune stale selections
  useEffect(() => {
    const visibleSet = new Set(filteredTransactions.map((t) => t.id));
    setSelectedIds((prev) => prev.filter((id) => visibleSet.has(id)));
  }, [filteredTransactions]);

  const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const accountNameMap = useMemo(
    () => new Map(accounts.map((a) => [a.id, a.name])),
    [accounts]
  );

  // Aggregate sums (excluding transfers) across all filtered transactions
  const { filteredIncome, filteredExpense } = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of filteredTransactions) {
      if (tx.type === 'income') income += tx.amount;
      else if (tx.type === 'expense') expense += tx.amount;
    }
    return { filteredIncome: income, filteredExpense: expense };
  }, [filteredTransactions]);

  const visibleTransactions = useMemo(
    () => filteredTransactions.slice(0, visibleLimit),
    [filteredTransactions, visibleLimit]
  );

  const isDateGrouped = deferredFilters.sortBy === 'date-desc' || deferredFilters.sortBy === 'date-asc';

  const dayGroups = useMemo(() => {
    if (!isDateGrouped) return [];
    const today = new Date();
    const todayISO = getLocalTodayISO(today);
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const yesterdayISO = getLocalTodayISO(yesterday);

    const groups: { date: string; label: string; net: number; items: Transaction[] }[] = [];
    const byDate = new Map<string, { date: string; label: string; net: number; items: Transaction[] }>();

    for (const tx of visibleTransactions) {
      const key = tx.date || 'undated';
      let grp = byDate.get(key);
      if (!grp) {
        grp = {
          date: key,
          label: getDayGroupLabel(tx.date, todayISO, yesterdayISO),
          net: 0,
          items: [],
        };
        byDate.set(key, grp);
        groups.push(grp);
      }
      grp.items.push(tx);
      if (tx.type === 'income') grp.net += tx.amount;
      else if (tx.type === 'expense') grp.net -= tx.amount;
    }

    return groups;
  }, [visibleTransactions, isDateGrouped]);

  const handleEdit = useCallback(
    (tx: Transaction) => {
      openAddModal(tx);
    },
    [openAddModal]
  );

  const handleDeleteWithConfirmation = useCallback(
    (tx: Transaction) => {
      const amountDisplay = isPrivacyMode
        ? `${currency.symbol}••••••`
        : formatCurrency(tx.amount, currency.symbol);
      confirmAction({
        title: 'Delete Transaction Record?',
        description: `Are you sure you want to remove this ${tx.type} transaction of ${amountDisplay} for ${tx.category}? You can still undo this immediately after deleting.`,
        confirmLabel: 'Delete Record',
        cancelLabel: 'Keep Record',
        isDestructive: true,
        onConfirm: () => {
          deleteTransaction(tx.id);
        },
      });
    },
    [isPrivacyMode, currency.symbol, confirmAction, deleteTransaction]
  );

  const toggleSelectMode = () => {
    setIsSelectMode((prev) => {
      if (prev) {
        setSelectedIds([]);
        setBulkCategory('');
      }
      return !prev;
    });
  };

  const toggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const allSelected =
    filteredTransactions.length > 0 && selectedIds.length === filteredTransactions.length;

  const handleToggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredTransactions.map((t) => t.id));
    }
  };

  const handleBulkDelete = () => {
    if (selectedIds.length === 0) return;
    const count = selectedIds.length;
    confirmAction({
      title: `Delete ${count} Selected Record${count > 1 ? 's' : ''}?`,
      description: `Are you sure you want to remove ${count} selected transaction${count > 1 ? 's' : ''}? You can undo this right after deleting.`,
      confirmLabel: 'Delete Selected',
      cancelLabel: 'Keep Records',
      isDestructive: true,
      onConfirm: () => {
        bulkDeleteTransactions(selectedIds);
        setSelectedIds([]);
        setIsSelectMode(false);
      },
    });
  };

  const handleBulkRecategorize = () => {
    if (selectedIds.length === 0 || !bulkCategory) return;
    bulkUpdateCategory(selectedIds, bulkCategory);
    setBulkCategory('');
    setSelectedIds([]);
    setIsSelectMode(false);
  };

  const handleExportCSV = () => {
    setIsMoreMenuOpen(false);
    try {
      const csv = exportTransactionsCSV();
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `clearspend-ledger-${getLocalTodayISO()}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast({
        title: 'CSV Exported',
        description: `Downloaded ${transactions.length} transactions as CSV.`,
        type: 'success',
      });
    } catch {
      showToast({
        title: 'Export Failed',
        description: 'Could not generate CSV file.',
        type: 'error',
      });
    }
  };

  const handleImportCSVFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      if (text) {
        importTransactionsCSV(text);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const maskOrFormat = (val: number) =>
    isPrivacyMode ? `${currency.symbol}••••••` : formatCurrency(val, currency.symbol);

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
            Activity
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Track, search, and edit every expense, income, and transfer.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={toggleSelectMode}
            aria-pressed={isSelectMode}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl border text-xs font-semibold transition-colors touch-target focus-visible:ring-2 focus-visible:ring-primary ${
              isSelectMode
                ? 'border-primary bg-primary/10 text-primary dark:text-accent-foreground'
                : 'border-border bg-card hover:bg-secondary text-foreground'
            }`}
          >
            <CheckSquare className="w-4 h-4" aria-hidden="true" />
            <span>{isSelectMode ? 'Done' : 'Select'}</span>
          </button>

          {/* Overflow Menu for Power Actions (CSV Import / Export) */}
          <div className="relative" ref={moreMenuRef}>
            <button
              type="button"
              onClick={() => setIsMoreMenuOpen((prev) => !prev)}
              aria-label="More ledger actions"
              aria-expanded={isMoreMenuOpen}
              className="p-2.5 rounded-2xl border border-border bg-card hover:bg-secondary text-foreground shadow-sm transition-colors touch-target flex items-center justify-center focus-visible:ring-2 focus-visible:ring-primary"
              title="Import & Export CSV"
            >
              <MoreHorizontal className="w-4 h-4" aria-hidden="true" />
            </button>

            {isMoreMenuOpen && (
              <div
                role="menu"
                aria-label="CSV Import and Export options"
                className="absolute right-0 top-13 w-48 p-1.5 rounded-2xl bg-card border border-border shadow-xl z-40 animate-in fade-in slide-in-from-top-2 duration-150 space-y-1"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsMoreMenuOpen(false);
                    csvInputRef.current?.click();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-foreground hover:bg-secondary text-left transition-colors touch-target"
                >
                  <Upload className="w-4 h-4 text-primary" aria-hidden="true" />
                  <span>Import CSV</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleExportCSV}
                  disabled={transactions.length === 0}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-foreground hover:bg-secondary text-left transition-colors touch-target disabled:opacity-50"
                >
                  <Download className="w-4 h-4 text-primary" aria-hidden="true" />
                  <span>Export CSV</span>
                </button>
              </div>
            )}
          </div>

          <input
            ref={csvInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleImportCSVFile}
            className="hidden"
            aria-hidden="true"
          />

          <button
            type="button"
            onClick={() => openAddModal()}
            className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-[#315446] hover:bg-[#264338] text-white font-bold text-sm shadow-md transition-all active:scale-95 touch-target focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <PlusCircle className="w-4 h-4" aria-hidden="true" />
            <span>Add Transaction</span>
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <TransactionFilters
        filters={filters}
        setFilters={setFilters}
        totalMatches={filteredTransactions.length}
      />

      {/* Bulk Action Bar (visible only in Select mode) */}
      {isSelectMode && (
        <div className="p-3.5 rounded-2xl bg-card border border-primary/40 shadow-md flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs font-bold text-foreground">
            {filteredTransactions.length > 0 && (
              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={handleToggleSelectAll}
                  className="w-4 h-4 rounded border-input accent-[#315446]"
                />
                <span>Select All</span>
              </label>
            )}
            <span className="text-muted-foreground font-medium">
              {selectedIds.length} selected
            </span>
          </div>

          {selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-muted-foreground" aria-hidden="true" />
                <select
                  aria-label="Bulk recategorize to"
                  value={bulkCategory}
                  onChange={(e) => setBulkCategory(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl bg-background border border-input text-xs text-foreground"
                >
                  <option value="">Move to category...</option>
                  {allCategories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleBulkRecategorize}
                  disabled={!bulkCategory}
                  className="px-3 py-1.5 rounded-xl bg-secondary hover:bg-secondary/80 text-foreground text-xs font-semibold disabled:opacity-50"
                >
                  Apply
                </button>
              </div>

              <button
                type="button"
                onClick={handleBulkDelete}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#B83838] hover:bg-[#9E2E2E] text-white text-xs font-bold"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Delete Selected</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Filter Summary Metrics */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-xs text-muted-foreground">
        <span className="tabular-nums">
          Showing <strong className="text-foreground">{filteredTransactions.length}</strong> of{' '}
          {transactions.length} records
        </span>

        <div className="flex items-center gap-4 tabular-nums">
          <span className="flex items-center gap-1 text-[#226E3F] dark:text-[#7DE0A2] font-semibold">
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span>+{maskOrFormat(filteredIncome)}</span>
          </span>
          <span className="flex items-center gap-1 text-[#B83838] dark:text-[#F3989B] font-semibold">
            <ArrowDownRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span>-{maskOrFormat(filteredExpense)}</span>
          </span>
        </div>
      </div>

      {/* Transactions List (Day-Grouped or Flat when Amount-Sorted) */}
      {filteredTransactions.length === 0 ? (
        <div className="p-12 text-center rounded-3xl border border-dashed border-border bg-card/50 flex flex-col items-center justify-center shadow-sm">
          <Receipt className="w-12 h-12 text-muted-foreground/40 mb-3" aria-hidden="true" />
          <h2 className="text-base font-bold text-foreground">No matching transactions found</h2>
          <p className="text-xs text-muted-foreground max-w-sm mt-1 mb-5">
            Try adjusting your search criteria, clearing active filters, or record a new transaction.
          </p>
          <button
            type="button"
            onClick={() => {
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
            }}
            className="px-4 py-2 rounded-xl bg-secondary text-secondary-foreground text-xs font-semibold hover:bg-secondary/80 touch-target"
          >
            Clear All Filters
          </button>
        </div>
      ) : isDateGrouped ? (
        <div aria-label="Filtered Transactions List" className="space-y-5">
          {dayGroups.map((group, groupIdx) => {
            const netSign = group.net > 0 ? '+' : group.net < 0 ? '-' : '';
            const netText = isPrivacyMode
              ? `${currency.symbol}••••••`
              : `${netSign}${formatCurrency(Math.abs(group.net), currency.symbol)}`;

            return (
              <section
                key={group.date}
                aria-label={group.label}
                className={groupIdx >= 2 ? 'space-y-2.5 cs-below-fold-section' : 'space-y-2.5'}
              >
                <div className="flex items-center justify-between px-1.5 text-xs">
                  <div className="flex items-center gap-2">
                    <h2 className="font-bold text-foreground">{group.label}</h2>
                    <span className="text-[11px] text-muted-foreground tabular-nums">
                      ({group.items.length})
                    </span>
                  </div>
                  <span
                    className={`font-bold tabular-nums ${
                      group.net > 0
                        ? 'text-income'
                        : group.net < 0
                          ? 'text-expense'
                          : 'text-muted-foreground'
                    }`}
                  >
                    {netText}
                  </span>
                </div>

                <div role="list" aria-label={group.label} className="space-y-2.5">
                  {group.items.map((tx) => (
                    <TransactionItem
                      key={tx.id}
                      transaction={tx}
                      onEdit={handleEdit}
                      onDelete={handleDeleteWithConfirmation}
                      onDuplicate={duplicateTransaction}
                      isSelected={selectedIdSet.has(tx.id)}
                      onToggleSelect={isSelectMode ? toggleSelect : undefined}
                      accountNameMap={accountNameMap}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div role="list" aria-label="Filtered Transactions List" className="space-y-3">
          {visibleTransactions.map((tx, idx) => (
            <TransactionItem
              key={tx.id}
              transaction={tx}
              onEdit={handleEdit}
              onDelete={handleDeleteWithConfirmation}
              onDuplicate={duplicateTransaction}
              isSelected={selectedIdSet.has(tx.id)}
              onToggleSelect={isSelectMode ? toggleSelect : undefined}
              accountNameMap={accountNameMap}
              deferRendering={idx >= 8}
            />
          ))}
        </div>
      )}

      {filteredTransactions.length > visibleLimit && (
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <button
            type="button"
            onClick={() => setVisibleLimit((prev) => prev + PAGE_SIZE)}
            className="px-4 py-2 rounded-2xl bg-card border border-border hover:bg-secondary text-xs font-bold text-foreground shadow-sm transition-colors touch-target"
          >
            Show {Math.min(PAGE_SIZE, filteredTransactions.length - visibleLimit)} more records
          </button>
          <button
            type="button"
            onClick={() => setVisibleLimit(filteredTransactions.length)}
            className="px-4 py-2 rounded-2xl bg-secondary hover:bg-secondary/80 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors touch-target"
          >
            Show all ({filteredTransactions.length})
          </button>
        </div>
      )}
    </div>
  );
}

export default function TransactionsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 animate-pulse p-2">
          <div className="h-10 w-56 bg-card rounded-2xl" />
          <div className="h-28 bg-card rounded-3xl" />
          <div className="h-64 bg-card rounded-3xl" />
        </div>
      }
    >
      <TransactionsPageContent />
    </Suspense>
  );
}
