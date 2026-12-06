'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Account } from '@/lib/types';
import { useFinance } from '@/context/FinanceContext';
import { formatCurrency } from '@/lib/utils';
import { Scale, X, Check, AlertCircle } from 'lucide-react';

interface ReconcileModalProps {
  isOpen: boolean;
  onClose: () => void;
  account: Account | null;
}

export function ReconcileModal({ isOpen, onClose, account }: ReconcileModalProps) {
  const { accountBalances, reconcileAccountBalance, currency, isAppLocked, isPrivacyMode } =
    useFinance();

  const [actualText, setActualText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const mouseDownOnBackdropRef = useRef(false);

  const currentBalance = account ? (accountBalances[account.id] ?? account.openingBalance) : 0;

  useEffect(() => {
    if (isOpen && account && !isAppLocked) {
      setActualText(String(Math.round(currentBalance * 100) / 100));
      setError(null);
      if (dialogRef.current && !dialogRef.current.open) {
        dialogRef.current.showModal();
      }
      setTimeout(() => inputRef.current?.focus(), 50);
    } else if (dialogRef.current?.open) {
      dialogRef.current.close();
    }
  }, [isOpen, account, currentBalance, isAppLocked]);

  if (!isOpen || !account || isAppLocked) return null;

  const parsedActual = parseFloat(actualText);
  const hasValidInput = actualText.trim() !== '' && Number.isFinite(parsedActual);
  const delta = hasValidInput ? Math.round((parsedActual - currentBalance) * 100) / 100 : 0;

  const formatSigned = (val: number) => {
    if (isPrivacyMode) return `${currency.symbol}••••••`;
    const sign = val < 0 ? '-' : '';
    return `${sign}${formatCurrency(Math.abs(val), currency.symbol)}`;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasValidInput || Math.abs(parsedActual) > 999999999) {
      setError('Enter a valid finite balance amount.');
      return;
    }
    reconcileAccountBalance(account.id, parsedActual);
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onMouseDown={(e) => {
        mouseDownOnBackdropRef.current = e.target === dialogRef.current;
      }}
      onClick={(e) => {
        if (mouseDownOnBackdropRef.current && e.target === dialogRef.current) onClose();
        mouseDownOnBackdropRef.current = false;
      }}
      aria-labelledby="reconcile-modal-title"
      className="fixed inset-0 mt-auto mb-0 sm:m-auto z-50 w-full sm:max-w-md p-0 bg-transparent rounded-t-3xl sm:rounded-3xl shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm open:flex flex-col max-h-[92vh] overflow-hidden"
    >
      <div className="w-full bg-card text-card-foreground border border-border rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        <div className="shrink-0 flex items-center justify-between px-5 py-4 border-b border-border bg-secondary/30">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-primary/10 text-primary">
              <Scale className="w-4 h-4" aria-hidden="true" />
            </span>
            <h2 id="reconcile-modal-title" className="text-base font-bold text-foreground">
              Adjust Balance — {account.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary touch-target flex items-center justify-center"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form noValidate onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 overflow-y-auto">
          <div className="p-3.5 rounded-2xl bg-secondary/40 border border-border/60 flex items-center justify-between text-xs">
            <span className="text-muted-foreground font-medium">Current ClearSpend balance</span>
            <span className="font-extrabold text-foreground tabular-nums text-sm">
              {formatSigned(currentBalance)}
            </span>
          </div>

          <div>
            <label
              htmlFor="reconcile-actual-balance"
              className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5"
            >
              Actual Balance ({currency.code})
            </label>
            <div className="flex items-center gap-2 rounded-2xl border border-input bg-background px-4 py-1.5 focus-within:ring-2 focus-within:ring-primary">
              <span className="text-lg font-black text-muted-foreground">{currency.symbol}</span>
              <input
                ref={inputRef}
                id="reconcile-actual-balance"
                type="number"
                step="0.01"
                inputMode="decimal"
                value={actualText}
                onChange={(e) => {
                  setActualText(e.target.value);
                  setError(null);
                }}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'reconcile-error' : undefined}
                className="w-full py-2 text-xl font-bold bg-transparent text-foreground focus:outline-none tabular-nums"
              />
            </div>
          </div>

          {hasValidInput && (
            <div className="p-3 rounded-2xl bg-secondary/30 border border-border/50 text-xs flex items-center justify-between">
              <span className="text-muted-foreground">Adjustment entry</span>
              {Math.abs(delta) < 0.01 ? (
                <span className="font-semibold text-muted-foreground">Matches current balance</span>
              ) : (
                <span
                  className={`font-extrabold tabular-nums ${
                    delta > 0 ? 'text-income' : 'text-expense'
                  }`}
                >
                  {delta > 0 ? '+' : '-'}
                  {formatCurrency(Math.abs(delta), currency.symbol)} (
                  {delta > 0 ? 'Other Income' : 'Other Expense'})
                </span>
              )}
            </div>
          )}

          {error && (
            <p
              id="reconcile-error"
              role="alert"
              className="text-xs text-rose-600 dark:text-rose-400 font-semibold flex items-center gap-1.5"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </p>
          )}

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-3 rounded-2xl bg-secondary hover:bg-secondary/80 text-foreground text-xs font-bold touch-target"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-3 px-5 rounded-2xl bg-[#315446] hover:bg-[#264338] text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 touch-target"
            >
              <Check className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
              <span>Apply Adjustment</span>
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
