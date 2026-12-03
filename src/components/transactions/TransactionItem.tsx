'use client';

import React from 'react';
import { Transaction } from '@/lib/types';
import { getCategoryDetails, formatCurrency, formatDate, cn } from '@/lib/utils';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { useFinance } from '@/context/FinanceContext';
import { Edit2, Trash2 } from 'lucide-react';

interface TransactionItemProps {
  transaction: Transaction;
  onEdit: (tx: Transaction) => void;
  onDelete: (tx: Transaction) => void;
}

export function TransactionItem({ transaction, onEdit, onDelete }: TransactionItemProps) {
  const { currency, isPrivacyMode } = useFinance();
  const cat = getCategoryDetails(transaction.category);
  const isIncome = transaction.type === 'income';

  const amountText = isPrivacyMode
    ? `${currency.symbol}••••••`
    : formatCurrency(transaction.amount, currency.symbol);

  const ariaAmountLabel = isPrivacyMode ? 'hidden amount' : amountText;

  return (
    <div
      role="listitem"
      className="flex items-center justify-between p-3.5 sm:p-4 rounded-3xl bg-card border border-black/5 dark:border-white/5 shadow-soft-card hover:border-black/10 transition-all gap-2.5 sm:gap-4"
    >
      {/* Category icon and details */}
      <div className="flex items-center gap-3 min-w-0">
        <div
          className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-sm"
          style={{ backgroundColor: `${cat.color}20` }}
        >
          <CategoryIcon name={cat.icon} color={cat.color} className="w-5 h-5" />
        </div>

        <div className="min-w-0">
          <p className="font-semibold text-xs sm:text-sm text-foreground truncate">
            {transaction.note || transaction.category}
          </p>
          <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs text-muted-foreground mt-0.5">
            <span>{formatDate(transaction.date)}</span>
            <span aria-hidden="true">&bull;</span>
            <span className="truncate">{transaction.category}</span>
          </div>
        </div>
      </div>

      {/* Amount & Actions */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <div className="text-right">
          <p
            className={cn(
              'text-sm sm:text-base font-bold tracking-tight tabular-nums',
              isIncome ? 'text-[#226E3F] dark:text-[#7DE0A2]' : 'text-[#B83838] dark:text-[#F3989B]'
            )}
          >
            {isPrivacyMode ? amountText : `${isIncome ? '+' : '-'}${amountText}`}
          </p>
          <span className="text-[9px] sm:text-[10px] uppercase font-semibold text-muted-foreground tracking-wider block">
            {isIncome ? 'Money In' : 'Money Out'}
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-0.5 sm:gap-1 border-l border-border pl-2 sm:pl-3 ml-0.5 sm:ml-1">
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
            className="p-2 rounded-xl text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 focus-visible:ring-2 focus-visible:ring-rose-500 touch-target flex items-center justify-center"
            aria-label={`Delete ${transaction.category} transaction of ${ariaAmountLabel}`}
            title="Delete Transaction"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
