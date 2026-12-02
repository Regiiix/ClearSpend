'use client';

import React, { memo } from 'react';
import Link from 'next/link';
import { useFinance } from '@/context/FinanceContext';
import { useToast } from '@/context/ToastContext';
import { formatDate } from '@/lib/utils';
import { Transaction } from '@/lib/types';
import { ArrowRight, Edit3, PlusCircle } from 'lucide-react';

interface TransferItem {
  id: string;
  name: string;
  time: string;
  change: string;
  isPositive: boolean;
  originalTx?: Transaction;
}

const DEFAULT_TRANSFERS: TransferItem[] = [
  { id: 't-1', name: 'From Anna Jones', time: 'Today, 14:34', change: '+2.45%', isPositive: true },
  { id: 't-2', name: 'To Carlos Brown III', time: 'Today, 15:23', change: '-4.75%', isPositive: false },
  { id: 't-3', name: 'From Joel Cannan', time: 'Today, 17:54', change: '+2.45%', isPositive: true },
];

export const TransfersWidget = memo(function TransfersWidget() {
  const { transactions, openAddModal } = useFinance();
  const { showToast } = useToast();

  // If transactions exist, map the first 3 or blend with default names
  const transfers: TransferItem[] = transactions.length > 0
    ? transactions.slice(0, 3).map((tx) => ({
        id: tx.id,
        name: tx.type === 'income' ? `From ${tx.note || tx.category}` : `To ${tx.note || tx.category}`,
        time: formatDate(tx.date) || 'Today, 14:34',
        change: tx.type === 'income' ? '+2.45%' : '-4.75%',
        isPositive: tx.type === 'income',
        originalTx: tx,
      }))
    : DEFAULT_TRANSFERS;

  const handleTransferClick = (item: TransferItem) => {
    if (item.originalTx) {
      openAddModal(item.originalTx);
      showToast({
        title: 'Viewing Transaction',
        description: `Opened ${item.name} for editing or auditing.`,
        type: 'info',
        duration: 3000,
      });
    } else {
      // Pre-fill mock transfer into New Entry modal with feedback
      openAddModal({
        id: '',
        type: item.isPositive ? 'income' : 'expense',
        category: item.isPositive ? 'Salary' : 'Other Expense',
        amount: item.isPositive ? 15000 : 2500,
        date: new Date().toISOString().split('T')[0],
        note: item.name,
      });
      showToast({
        title: 'Transfer Details Pre-Filled',
        description: `Loaded "${item.name}" into New Entry form. Adjust and save to add to your ledger.`,
        type: 'info',
        duration: 4000,
      });
    }
  };

  return (
    <article className="p-6 rounded-3xl bg-card shadow-soft-card border border-black/5 dark:border-white/5 flex flex-col justify-between h-full">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-base font-bold text-foreground">Your Transfers</h2>
        <Link
          href="/transactions"
          className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
          title="Open complete transaction ledger"
        >
          <span>Ledger</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="space-y-2.5">
        {transfers.map((item) => (
          <div
            key={item.id}
            role="button"
            tabIndex={0}
            onClick={() => handleTransferClick(item)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleTransferClick(item);
              }
            }}
            title={item.originalTx ? 'Click to edit this transaction' : 'Click to record this transfer to your ledger'}
            className="group flex items-center justify-between p-2.5 rounded-2xl hover:bg-secondary/70 border border-transparent hover:border-border/60 cursor-pointer transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {/* Left vertical accent bar + Transfer info */}
            <div className="flex items-center gap-3 min-w-0">
              <span
                className={`w-1 h-8 rounded-full shrink-0 ${
                  item.isPositive ? 'bg-[#3D6657]' : 'bg-[#C23C3C]'
                }`}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                  {item.name}
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">{item.time}</p>
              </div>
            </div>

            {/* Change Badge + Action Hint */}
            <div className="flex items-center gap-1.5 shrink-0 ml-2">
              <span
                className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                  item.isPositive
                    ? 'bg-[#E8F5EC] text-[#247040] dark:bg-[#1C3325] dark:text-[#7DE0A2]'
                    : 'bg-[#FDECEC] text-[#C23C3C] dark:bg-[#381E22] dark:text-[#F3989B]'
                }`}
              >
                {item.change}
              </span>
              <span className="opacity-0 group-hover:opacity-100 text-muted-foreground transition-opacity">
                {item.originalTx ? (
                  <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <PlusCircle className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </span>
            </div>
          </div>
        ))}
      </div>
    </article>
  );
});
