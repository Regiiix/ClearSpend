'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Receipt, PlusCircle } from 'lucide-react';
import { useFinance } from '@/context/FinanceContext';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { getCategoryDetails, formatCurrency, formatDate, cn } from '@/lib/utils';

export function RecentTransactions() {
  const { transactions, currency, openAddModal } = useFinance();

  const recentList = [...transactions]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);

  return (
    <section
      aria-labelledby="recent-records-heading"
      className="p-6 rounded-3xl bg-card border border-border shadow-elevation flex flex-col h-full"
    >
      {/* Section Header */}
      <div className="flex items-center justify-between gap-4 mb-4 pb-3 border-b border-border">
        <div>
          <h2 id="recent-records-heading" className="text-base font-bold tracking-tight text-foreground">
            Recent Transactions
          </h2>
          <p className="text-xs text-muted-foreground">Latest financial activity</p>
        </div>

        <Link
          href="/transactions"
          className="flex items-center gap-1 text-xs font-semibold text-primary hover:text-primary-hover focus-visible:ring-2 focus-visible:ring-primary rounded px-2 py-1 touch-target"
          aria-label="View all transactions"
        >
          <span>View All</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>

      {/* Transaction List or Empty State */}
      {recentList.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-muted-foreground min-h-[220px]">
          <Receipt className="w-12 h-12 mb-3 stroke-1 text-muted-foreground/50" aria-hidden="true" />
          <p className="font-semibold text-sm text-foreground">No transactions yet</p>
          <p className="text-xs max-w-xs mt-1 mb-4">
            Add one below to start keeping your financial records up to date.
          </p>
          <button
            type="button"
            onClick={() => openAddModal()}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-bold shadow transition-transform active:scale-95 touch-target"
          >
            <PlusCircle className="w-4 h-4" aria-hidden="true" />
            <span>Add Transaction</span>
          </button>
        </div>
      ) : (
        <ul className="divide-y divide-border -mx-2" role="list">
          {recentList.map((tx) => {
            const cat = getCategoryDetails(tx.category);
            const isIncome = tx.type === 'income';

            return (
              <li
                key={tx.id}
                tabIndex={0}
                role="button"
                onClick={() => openAddModal(tx)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openAddModal(tx);
                  }
                }}
                className="flex items-center justify-between p-3 rounded-2xl hover:bg-secondary/60 cursor-pointer transition-colors focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"
                aria-label={`View or edit ${tx.category} transaction of ${formatCurrency(
                  tx.amount,
                  currency.symbol
                )}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${cat.color}20` }}
                  >
                    <CategoryIcon name={cat.icon} color={cat.color} className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">
                      {tx.note || tx.category}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(tx.date)} &bull; {tx.category}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0 pl-3">
                  <p
                    className={cn(
                      'text-sm font-bold tracking-tight',
                      isIncome ? 'text-income' : 'text-expense'
                    )}
                  >
                    {isIncome ? '+' : '-'}
                    {formatCurrency(tx.amount, currency.symbol)}
                  </p>
                  <span className="text-[10px] font-medium text-muted-foreground">
                    {isIncome ? 'Money In' : 'Money Out'}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
