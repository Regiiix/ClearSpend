'use client';

import React, { useState, memo } from 'react';
import dynamic from 'next/dynamic';
import { useFinance } from '@/context/FinanceContext';
import { useConfirmation } from '@/context/ConfirmationContext';
import { Account, AccountType } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';

const AccountModal = dynamic(
  () => import('@/components/modals/AccountModal').then((m) => m.AccountModal),
  { ssr: false }
);
const TransferModal = dynamic(
  () => import('@/components/modals/TransferModal').then((m) => m.TransferModal),
  { ssr: false }
);
const ReconcileModal = dynamic(
  () => import('@/components/modals/ReconcileModal').then((m) => m.ReconcileModal),
  { ssr: false }
);
import {
  Plus,
  ArrowLeftRight,
  Wallet,
  Landmark,
  PiggyBank,
  Smartphone,
  CreditCard,
  Edit2,
  Trash2,
  Scale,
} from 'lucide-react';

const TYPE_META: Record<AccountType, { label: string; icon: typeof Wallet }> = {
  cash: { label: 'Cash', icon: Wallet },
  bank: { label: 'Bank', icon: Landmark },
  savings: { label: 'Savings', icon: PiggyBank },
  ewallet: { label: 'E-Wallet', icon: Smartphone },
  credit: { label: 'Credit', icon: CreditCard },
};

const SCHEME_BADGE: Record<NonNullable<Account['colorScheme']>, string> = {
  sage: 'bg-[#315446]/15 text-[#315446] dark:bg-[#4C7B68]/25 dark:text-[#9DC1B1]',
  emerald: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
  dark: 'bg-secondary text-foreground',
  amber: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
};

export const AccountsWidget = memo(function AccountsWidget() {
  const { accounts, accountBalances, deleteAccount, currency, isPrivacyMode } = useFinance();
  const { confirmAction } = useConfirmation();

  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const [reconcilingAccount, setReconcilingAccount] = useState<Account | null>(null);

  const totalAcrossAccounts = accounts.reduce(
    (sum, acc) => sum + (accountBalances[acc.id] ?? acc.openingBalance),
    0
  );

  const maskOrFormat = (val: number) => {
    if (isPrivacyMode) return `${currency.symbol}••••••`;
    const sign = val < 0 ? '-' : '';
    return `${sign}${formatCurrency(Math.abs(val), currency.symbol)}`;
  };

  const handleDelete = (acc: Account) => {
    confirmAction({
      title: 'Remove Account?',
      description: `Remove "${acc.name}" from your accounts list? Existing transactions stay in your ledger.`,
      confirmLabel: 'Remove Account',
      cancelLabel: 'Keep Account',
      isDestructive: true,
      onConfirm: () => deleteAccount(acc.id),
    });
  };

  return (
    <article className="p-6 rounded-3xl bg-card shadow-soft-card border border-black/5 dark:border-white/5 flex flex-col justify-between h-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base sm:text-lg font-bold text-foreground tracking-tight">
              Your Accounts & Wallets
            </h2>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#315446]/10 text-[#315446] dark:text-[#9DC1B1] tabular-nums">
              {accounts.length}
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5 tabular-nums">
            Total across accounts: <strong className="text-foreground">{maskOrFormat(totalAcrossAccounts)}</strong>
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {accounts.length >= 2 && (
            <button
              type="button"
              onClick={() => setIsTransferOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-secondary hover:bg-secondary/80 text-foreground text-xs font-semibold transition-colors touch-target"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Transfer</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setEditingAccount(null);
              setIsAccountModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#315446] hover:bg-[#264338] text-white text-xs font-bold shadow-sm transition-all active:scale-95 touch-target"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
            <span>Add Account</span>
          </button>
        </div>
      </div>

      {accounts.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 rounded-2xl border border-dashed border-border text-center">
          <Wallet className="w-8 h-8 text-muted-foreground/40 mb-2" aria-hidden="true" />
          <p className="text-xs font-semibold text-foreground">No accounts configured</p>
          <p className="text-[11px] text-muted-foreground mt-0.5 mb-3">
            Add your cash wallet, bank account, or e-wallet to track live balances.
          </p>
          <button
            type="button"
            onClick={() => {
              setEditingAccount(null);
              setIsAccountModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#315446] hover:bg-[#264338] text-white text-xs font-bold shadow-sm transition-all active:scale-95 touch-target"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
            <span>Add Your First Account</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
          {accounts.map((acc) => {
            const meta = TYPE_META[acc.type] || TYPE_META.cash;
            const Icon = meta.icon;
            const balance = accountBalances[acc.id] ?? acc.openingBalance;
            const badgeCls = SCHEME_BADGE[acc.colorScheme || 'sage'];

            return (
              <div
                key={acc.id}
                className="p-4 rounded-2xl bg-secondary/40 border border-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${badgeCls}`}>
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-foreground truncate">{acc.name}</p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {meta.label}
                      {acc.last4 ? (isPrivacyMode ? ' • ••••' : ` • •••• ${acc.last4}`) : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-1 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-border/40">
                  <span
                    className={`text-sm font-extrabold tabular-nums mr-1 ${
                      balance < 0 ? 'text-expense' : 'text-foreground'
                    }`}
                  >
                    {maskOrFormat(balance)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setReconcilingAccount(acc)}
                    className="p-2 rounded-lg text-muted-foreground hover:text-primary hover:bg-secondary touch-target flex items-center justify-center"
                    aria-label={`Adjust balance for ${acc.name}`}
                    title="Adjust actual balance"
                  >
                    <Scale className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAccount(acc);
                      setIsAccountModalOpen(true);
                    }}
                    className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary touch-target flex items-center justify-center"
                    aria-label={`Edit ${acc.name}`}
                    title="Edit account"
                  >
                    <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(acc)}
                    className="p-2 rounded-lg text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 touch-target flex items-center justify-center"
                    aria-label={`Delete ${acc.name}`}
                    title="Remove account"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {isAccountModalOpen ? (
        <AccountModal
          isOpen={isAccountModalOpen}
          onClose={() => setIsAccountModalOpen(false)}
          editingAccount={editingAccount}
        />
      ) : null}
      {isTransferOpen ? (
        <TransferModal
          isOpen={isTransferOpen}
          onClose={() => setIsTransferOpen(false)}
        />
      ) : null}
      {reconcilingAccount ? (
        <ReconcileModal
          isOpen={true}
          onClose={() => setReconcilingAccount(null)}
          account={reconcilingAccount}
        />
      ) : null}
    </article>
  );
});
