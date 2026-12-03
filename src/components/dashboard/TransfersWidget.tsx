'use client';

import React, { memo, useMemo } from 'react';
import Link from 'next/link';
import { useFinance } from '@/context/FinanceContext';
import { useToast } from '@/context/ToastContext';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Transaction } from '@/lib/types';
import { ArrowRight, Edit3, PlusCircle, Receipt } from 'lucide-react';

export const TransfersWidget = memo(function TransfersWidget() {
  const { transactions, openAddModal, currency, isPrivacyMode } = useFinance();
  const { showToast } = useToast();

  // Single O(N) pass maintaining a 4-item descending date buffer instead of sorting all transactions
  const recentTransactions = useMemo(() => {
    const top: Transaction[] = [];
    for (const tx of transactions) {
      if (top.length < 4) {
        top.push(tx);
        top.sort((a, b) => b.date.localeCompare(a.date));
      } else if (tx.date.localeCompare(top[3].date) > 0) {
        top[3] = tx;
        top.sort((a, b) => b.date.localeCompare(a.date));
      }
    }
    return top;
  }, [transactions]);

  return (
    <article className="p-6 rounded-3xl bg-card shadow-soft-card border border-black/5 dark:border-white/5 flex flex-col justify-between h-full">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-base font-bold text-foreground">Recent Activity</h2>
        <Link
          href="/transactions"
          className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
          title="Open complete transaction ledger"
        >
          <span>Ledger</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>

      {recentTransactions.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-6 text-center">
          <Receipt className="w-8 h-8 text-muted-foreground/40 mb-2" aria-hidden="true" />
          <p className="text-xs font-semibold text-foreground">No records yet</p>
          <p className="text-[11px] text-muted-foreground mt-0.5 mb-3">
            Add your first income or expense to track activity here.
          </p>
          <button
            type="button"
            onClick={() => openAddModal()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-bold shadow-sm transition-all active:scale-95 touch-target"
          >
            <PlusCircle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Record Entry</span>
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {recentTransactions.map((tx) => {
            const isPositive = tx.type === 'income';
            const isTransfer = tx.type === 'transfer';
            const label = isTransfer
              ? `Transfer: ${tx.note || tx.category}`
              : isPositive
                ? `From ${tx.note || tx.category}`
                : `To ${tx.note || tx.category}`;
            const formattedAmount = isPrivacyMode
              ? `${currency.symbol}••••••`
              : `${isTransfer ? '' : isPositive ? '+' : '-'}${formatCurrency(tx.amount, currency.symbol)}`;

            return (
              <button
                key={tx.id}
                type="button"
                onClick={() => {
                  openAddModal(tx);
                  showToast({
                    title: 'Viewing Transaction',
                    description: `Opened ${label} for editing or auditing.`,
                    type: 'info',
                    duration: 3000,
                  });
                }}
                title="Click to edit this transaction"
                className="w-full text-left group flex items-center justify-between p-2.5 rounded-2xl hover:bg-secondary/70 border border-transparent hover:border-border/60 cursor-pointer transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary touch-target"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-1 h-8 rounded-full shrink-0 ${
                      isTransfer
                        ? 'bg-slate-400'
                        : isPositive
                          ? 'bg-[#3D6657]'
                          : 'bg-[#C23C3C]'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                      {label}
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-0.5 truncate">
                      {formatDate(tx.date)} • {tx.category}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 ml-2">
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold tabular-nums ${
                      isTransfer
                        ? 'bg-secondary text-foreground'
                        : isPositive
                          ? 'bg-[#E8F5EC] text-[#247040] dark:bg-[#1C3325] dark:text-[#7DE0A2]'
                          : 'bg-[#FDECEC] text-[#C23C3C] dark:bg-[#381E22] dark:text-[#F3989B]'
                    }`}
                  >
                    {formattedAmount}
                  </span>
                  <span className="opacity-0 group-hover:opacity-100 text-muted-foreground transition-opacity">
                    <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </article>
  );
});
