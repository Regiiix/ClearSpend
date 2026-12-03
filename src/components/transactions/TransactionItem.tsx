'use client';

import React, { memo } from 'react';
import { Transaction } from '@/lib/types';
import { getCategoryDetails, formatCurrency, formatDate, cn } from '@/lib/utils';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { useFinance } from '@/context/FinanceContext';
import { Edit2, Trash2, Copy } from 'lucide-react';

interface TransactionItemProps {
  transaction: Transaction;
  onEdit: (tx: Transaction) => void;
  onDelete: (tx: Transaction) => void;
  onDuplicate?: (tx: Transaction) => void;
  isSelected?: boolean;
  onToggleSelect?: (id: string) => void;
  accountNameMap?: ReadonlyMap<string, string>;
  deferRendering?: boolean;
}

export const TransactionItem = memo(function TransactionItem({
  transaction,
  onEdit,
  onDelete,
  onDuplicate,
  isSelected = false,
  onToggleSelect,
  accountNameMap,
  deferRendering = false,
}: TransactionItemProps) {
  const { currency, isPrivacyMode, customCategories, accounts } = useFinance();
  const isIncome = transaction.type === 'income';
  const isTransfer = transaction.type === 'transfer';

  const cat = isTransfer
    ? { id: 'transfer', name: 'Account Transfer', type: 'both' as const, icon: 'ArrowLeftRight', color: '#4A6D7C' }
    : getCategoryDetails(transaction.category, customCategories);

  const accountName = transaction.accountId
    ? accountNameMap
      ? accountNameMap.get(transaction.accountId)
      : accounts.find((a) => a.id === transaction.accountId)?.name
    : undefined;
  const toAccountName = transaction.toAccountId
    ? accountNameMap
      ? accountNameMap.get(transaction.toAccountId)
      : accounts.find((a) => a.id === transaction.toAccountId)?.name
    : undefined;

  const amountText = isPrivacyMode
    ? `${currency.symbol}••••••`
    : formatCurrency(transaction.amount, currency.symbol);

  const ariaAmountLabel = isPrivacyMode ? 'hidden amount' : amountText;

  return (
    <div
      role="listitem"
      className={cn(
        'flex flex-col sm:flex-row sm:items-center justify-between p-3.5 sm:p-4 rounded-3xl bg-card border shadow-soft-card hover:border-black/10 transition-all gap-2.5 sm:gap-4',
        isSelected ? 'border-primary ring-1 ring-primary/30' : 'border-black/5 dark:border-white/5',
        deferRendering && 'cs-deferred-row'
      )}
    >
      {/* Top / Main Info Row: Checkbox + Icon + Title/Meta + Mobile Amount */}
      <div className="flex items-center justify-between gap-2.5 min-w-0 flex-1">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
          {onToggleSelect && (
            <label className="touch-target flex items-center justify-center -ml-1.5 cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={isSelected}
                onChange={() => onToggleSelect(transaction.id)}
                aria-label={`Select ${transaction.note || transaction.category}`}
                className="w-4 h-4 rounded border-input accent-[#315446] cursor-pointer"
              />
            </label>
          )}

          <div
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-sm"
            style={{ backgroundColor: `${cat.color}20` }}
          >
            <CategoryIcon name={cat.icon} color={cat.color} className="w-5 h-5" />
          </div>

          <div className="min-w-0 flex-1">
            <p className="font-semibold text-sm text-foreground truncate">
              {transaction.note || transaction.category}
            </p>
            <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground mt-0.5 flex-wrap">
              <span>{formatDate(transaction.date)}</span>
              <span aria-hidden="true">&bull;</span>
              <span className="truncate">{transaction.category}</span>
              {isTransfer && (transaction.accountId || transaction.toAccountId) ? (
                <>
                  <span aria-hidden="true">&bull;</span>
                  <span className="truncate">
                    {accountName || 'Removed Account'} → {toAccountName || 'Removed Account'}
                  </span>
                </>
              ) : accountName ? (
                <>
                  <span aria-hidden="true">&bull;</span>
                  <span className="truncate">{accountName}</span>
                </>
              ) : null}
            </div>
          </div>
        </div>

        {/* Amount (visible alongside title on all viewports) */}
        <div className="text-right shrink-0">
          <p
            className={cn(
              'text-sm sm:text-base font-bold tracking-tight tabular-nums',
              isTransfer
                ? 'text-foreground'
                : isIncome
                  ? 'text-[#226E3F] dark:text-[#7DE0A2]'
                  : 'text-[#B83838] dark:text-[#F3989B]'
            )}
          >
            {isPrivacyMode
              ? amountText
              : `${isTransfer ? '' : isIncome ? '+' : '-'}${amountText}`}
          </p>
          <span className="text-[9px] sm:text-[10px] uppercase font-semibold text-muted-foreground tracking-wider block">
            {isTransfer ? 'Transfer' : isIncome ? 'Money In' : 'Money Out'}
          </span>
        </div>
      </div>

      {/* Action Buttons: Clean bottom-right bar on mobile, inline right border on sm+ */}
      <div className="flex items-center justify-end gap-1 pt-2 sm:pt-0 border-t sm:border-t-0 sm:border-l border-border/60 sm:pl-3 shrink-0">
        {onDuplicate && !isTransfer && (
          <button
            type="button"
            onClick={() => onDuplicate(transaction)}
            className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary focus-visible:ring-2 focus-visible:ring-primary touch-target flex items-center justify-center"
            aria-label={`Duplicate ${transaction.category} transaction`}
            title="Duplicate for today"
          >
            <Copy className="w-4 h-4" aria-hidden="true" />
          </button>
        )}

        <button
          type="button"
          onClick={() => onEdit(transaction)}
          className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary focus-visible:ring-2 focus-visible:ring-primary touch-target flex items-center justify-center"
          aria-label={`Edit ${transaction.category} transaction of ${ariaAmountLabel}`}
          title="Edit Transaction"
        >
          <Edit2 className="w-4 h-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => onDelete(transaction)}
          className="p-2 rounded-xl text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 focus-visible:ring-2 focus-visible:ring-rose-500 touch-target flex items-center justify-center"
          aria-label={`Delete ${transaction.category} transaction of ${ariaAmountLabel}`}
          title="Delete Transaction"
        >
          <Trash2 className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
});
