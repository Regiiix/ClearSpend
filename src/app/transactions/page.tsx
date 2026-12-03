'use client';

import React, { useState, useMemo, useEffect, useRef, Suspense } from 'react';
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
  CheckCircle2,
  X,
  Download,
  Upload,
  Trash2,
  Tag,
} from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

function TransactionsPageContent() {
  const searchParams = useSearchParams();
  const {
    transactions,
    currency,
    openAddModal,
    deleteTransaction,
    duplicateTransaction,
    bulkDeleteTransactions,
    bulkUpdateCategory,
    searchQuery,
    lastAddedTx,
    clearLastAddedTx,
    isPrivacyMode,
    exportTransactionsCSV,
    importTransactionsCSV,
    allCategories,
  } = useFinance();

  const { confirmAction } = useConfirmation();
  const { showToast } = useToast();
  const csvInputRef = useRef<HTMLInputElement>(null);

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

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkCategory, setBulkCategory] = useState<string>('');

  // Sync URL query params
  useEffect(() => {
    setFilters((prev) => ({
      ...prev,
      type:
        urlType === 'income' || urlType === 'expense' || urlType === 'transfer'
          ? urlType
          : prev.type,
      category: urlCategory || prev.category,
      search: urlSearch !== null ? urlSearch : prev.search,
    }));
  }, [urlType, urlCategory, urlSearch]);

  // Sync if global search in top header changes
  useEffect(() => {
    if (searchQuery !== filters.search) {
      setFilters((prev) => ({ ...prev, search: searchQuery }));
    }
  }, [searchQuery]);

  // Filtered and sorted transactions
  const filteredTransactions = useMemo(() => {
    return transactions
      .filter((tx) => {
        if (filters.search.trim()) {
          const q = filters.search.toLowerCase();
          const matchCategory = tx.category.toLowerCase().includes(q);
          const matchNote = tx.note?.toLowerCase().includes(q) || false;
          if (!matchCategory && !matchNote) return false;
        }

        if (filters.type !== 'all' && tx.type !== filters.type) {
          return false;
        }

        if (filters.category !== 'all' && tx.category !== filters.category) {
          return false;
        }

        if (filters.accountId && filters.accountId !== 'all') {
          if (tx.accountId !== filters.accountId && tx.toAccountId !== filters.accountId) {
            return false;
          }
        }

        if (filters.month && filters.month !== 'all' && !tx.date?.startsWith(filters.month)) {
          return false;
        }

        if (filters.startDate && tx.date < filters.startDate) {
          return false;
        }

        if (filters.endDate && tx.date > filters.endDate) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (filters.sortBy === 'date-desc') {
          return new Date(b.date).getTime() - new Date(a.date).getTime();
        }
        if (filters.sortBy === 'date-asc') {
          return new Date(a.date).getTime() - new Date(b.date).getTime();
        }
        if (filters.sortBy === 'amount-desc') {
          return b.amount - a.amount;
        }
        if (filters.sortBy === 'amount-asc') {
          return a.amount - b.amount;
        }
        return 0;
      });
  }, [transactions, filters]);

  // Prune stale selections
  useEffect(() => {
    const visibleSet = new Set(filteredTransactions.map((t) => t.id));
    setSelectedIds((prev) => prev.filter((id) => visibleSet.has(id)));
  }, [filteredTransactions]);

  // Aggregate sums (excluding transfers)
  const { filteredIncome, filteredExpense } = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of filteredTransactions) {
      if (tx.type === 'income') income += tx.amount;
      else if (tx.type === 'expense') expense += tx.amount;
    }
    return { filteredIncome: income, filteredExpense: expense };
  }, [filteredTransactions]);

  const handleEdit = (tx: Transaction) => {
    openAddModal(tx);
  };

  const handleDeleteWithConfirmation = (tx: Transaction) => {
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
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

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
    bulkDeleteTransactions(selectedIds);
    setSelectedIds([]);
  };

  const handleBulkRecategorize = () => {
    if (selectedIds.length === 0 || !bulkCategory) return;
    bulkUpdateCategory(selectedIds, bulkCategory);
    setBulkCategory('');
    setSelectedIds([]);
  };

  const handleExportCSV = () => {
    try {
      const csv = exportTransactionsCSV();
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `clearspend-ledger-${new Date().toISOString().split('T')[0]}.csv`;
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
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
            Transaction Records
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Search, filter, bulk edit, import CSVs, and audit all financial activity.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => csvInputRef.current?.click()}
            className="flex items-center justify-center gap-2 px-3.5 py-3 rounded-2xl border border-border bg-card hover:bg-secondary text-foreground font-semibold text-xs shadow-sm transition-colors touch-target focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>Import CSV</span>
          </button>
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
            onClick={handleExportCSV}
            disabled={transactions.length === 0}
            className="flex items-center justify-center gap-2 px-3.5 py-3 rounded-2xl border border-border bg-card hover:bg-secondary text-foreground font-semibold text-xs shadow-sm transition-colors touch-target focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() => openAddModal()}
            className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#315446] hover:bg-[#264338] text-white font-bold text-sm shadow-md transition-all active:scale-95 touch-target focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <PlusCircle className="w-5 h-5" aria-hidden="true" />
            <span>Add Transaction</span>
          </button>
        </div>
      </div>

      {/* High-Visibility Success Notification Banner */}
      {lastAddedTx && (
        <div
          role="status"
          aria-live="polite"
          className="p-4 sm:p-5 rounded-3xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 text-emerald-950 dark:text-emerald-100 flex items-start justify-between gap-4 shadow-sm animate-in fade-in slide-in-from-top-2 duration-200"
        >
          <div className="flex items-start gap-3.5">
            <div className="w-9 h-9 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
              <CheckCircle2 className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
            </div>
            <div>
              <p className="font-extrabold text-sm sm:text-base text-emerald-950 dark:text-emerald-100">
                New Transaction Recorded Successfully!
              </p>
              <p className="text-xs sm:text-sm text-emerald-800 dark:text-emerald-300 mt-1">
                Added <strong className="font-bold underline tabular-nums">{maskOrFormat(lastAddedTx.amount)}</strong> ({lastAddedTx.category}) as{' '}
                {lastAddedTx.type === 'income' ? 'Money In' : lastAddedTx.type === 'transfer' ? 'Transfer' : 'Money Out'}
                {lastAddedTx.note ? ` • "${lastAddedTx.note}"` : ''} on {lastAddedTx.date}.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={clearLastAddedTx}
            className="p-2 rounded-xl text-emerald-800 hover:text-emerald-950 dark:text-emerald-300 dark:hover:text-emerald-100 hover:bg-emerald-100 dark:hover:bg-emerald-900 transition-colors touch-target flex items-center justify-center"
            aria-label="Dismiss transaction success notification"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Filter Toolbar */}
      <TransactionFilters
        filters={filters}
        setFilters={setFilters}
        totalMatches={filteredTransactions.length}
      />

      {/* Bulk Action Bar when items selected */}
      {selectedIds.length > 0 && (
        <div className="p-3.5 rounded-2xl bg-card border border-primary/40 shadow-md flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs font-bold text-foreground">
            <span>{selectedIds.length} selected</span>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="text-muted-foreground hover:text-foreground underline font-medium"
            >
              Clear
            </button>
          </div>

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
        </div>
      )}

      {/* Filter Summary Metrics */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-xs text-muted-foreground">
        <div className="flex items-center gap-3">
          {filteredTransactions.length > 0 && (
            <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={handleToggleSelectAll}
                className="w-4 h-4 rounded border-input accent-[#315446]"
              />
              <span className="font-semibold text-foreground">Select All</span>
            </label>
          )}
          <span className="tabular-nums">
            Showing <strong className="text-foreground">{filteredTransactions.length}</strong> of{' '}
            {transactions.length} total records
          </span>
        </div>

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

      {/* Transactions List */}
      {filteredTransactions.length === 0 ? (
        <div className="p-12 text-center rounded-3xl border border-dashed border-border bg-card/50 flex flex-col items-center justify-center shadow-sm">
          <Receipt className="w-12 h-12 text-muted-foreground/40 mb-3" aria-hidden="true" />
          <h2 className="text-base font-bold text-foreground">No matching transactions found</h2>
          <p className="text-xs text-muted-foreground max-w-sm mt-1 mb-5">
            Try adjusting your search criteria, clearing active filters, or record a new transaction.
          </p>
          <button
            type="button"
            onClick={() =>
              setFilters({
                search: '',
                type: 'all',
                category: 'all',
                accountId: 'all',
                month: 'all',
                startDate: '',
                endDate: '',
                sortBy: 'date-desc',
              })
            }
            className="px-4 py-2 rounded-xl bg-secondary text-secondary-foreground text-xs font-semibold hover:bg-secondary/80 touch-target"
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        <div
          role="list"
          aria-label="Filtered Transactions List"
          className="space-y-3"
        >
          {filteredTransactions.map((tx) => (
            <TransactionItem
              key={tx.id}
              transaction={tx}
              onEdit={handleEdit}
              onDelete={handleDeleteWithConfirmation}
              onDuplicate={duplicateTransaction}
              isSelected={selectedIds.includes(tx.id)}
              onToggleSelect={toggleSelect}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function TransactionsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 animate-pulse">
          <div className="h-10 w-64 rounded-2xl bg-card" />
          <div className="h-28 rounded-2xl bg-card" />
          <div className="h-20 rounded-3xl bg-card" />
        </div>
      }
    >
      <TransactionsPageContent />
    </Suspense>
  );
}
