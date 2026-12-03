'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useFinance } from '@/context/FinanceContext';
import { useToast } from '@/context/ToastContext';
import { getLocalTodayISO, isValidCalendarDate } from '@/lib/utils';
import { ArrowLeftRight, X, Check, AlertCircle } from 'lucide-react';

interface TransferModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function TransferModal({ isOpen, onClose }: TransferModalProps) {
  const { accounts, addTransfer, currency, isAppLocked } = useFinance();
  const { showToast } = useToast();

  const [fromId, setFromId] = useState('');
  const [toId, setToId] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(() => getLocalTodayISO());
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const amountRef = useRef<HTMLInputElement>(null);
  const mouseDownOnBackdropRef = useRef(false);

  useEffect(() => {
    if (isOpen && !isAppLocked) {
      setFromId(accounts[0]?.id || '');
      setToId(accounts[1]?.id || accounts[0]?.id || '');
      setAmount('');
      setDate(getLocalTodayISO());
      setNote('');
      setError(null);
      if (dialogRef.current && !dialogRef.current.open) {
        dialogRef.current.showModal();
      }
      setTimeout(() => amountRef.current?.focus(), 50);
    } else if (dialogRef.current?.open) {
      dialogRef.current.close();
    }
  }, [isOpen, isAppLocked, accounts]);

  if (!isOpen || isAppLocked) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (!fromId || !toId || fromId === toId) {
      setError('Select two different accounts to transfer between.');
      showToast({
        title: 'Invalid Transfer',
        description: 'Source and destination accounts must differ.',
        type: 'error',
      });
      return;
    }
    if (!Number.isFinite(num) || num <= 0 || num > 999999999) {
      setError('Enter a transfer amount greater than zero.');
      return;
    }
    if (!isValidCalendarDate(date)) {
      setError('Please enter a valid date.');
      return;
    }

    addTransfer({
      fromAccountId: fromId,
      toAccountId: toId,
      amount: num,
      date,
      note,
    });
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
      aria-labelledby="transfer-modal-title"
      className="fixed inset-0 mt-auto mb-0 sm:m-auto z-50 w-full sm:max-w-md p-0 bg-transparent rounded-t-3xl sm:rounded-3xl shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm open:flex flex-col max-h-[92vh] overflow-hidden"
    >
      <div className="w-full bg-card text-card-foreground border border-border rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        <div className="shrink-0 flex items-center justify-between px-5 py-4 border-b border-border bg-secondary/30">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-primary/10 text-primary">
              <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
            </span>
            <h2 id="transfer-modal-title" className="text-base font-bold text-foreground">
              Transfer Between Accounts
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="transfer-from" className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                From Account
              </label>
              <select
                id="transfer-from"
                value={fromId}
                onChange={(e) => {
                  setFromId(e.target.value);
                  setError(null);
                }}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-background border border-input text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary touch-target"
              >
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="transfer-to" className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                To Account
              </label>
              <select
                id="transfer-to"
                value={toId}
                onChange={(e) => {
                  setToId(e.target.value);
                  setError(null);
                }}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-background border border-input text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary touch-target"
              >
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="transfer-amount" className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
              Amount ({currency.code})
            </label>
            <div className="flex items-center gap-2 rounded-2xl border border-input bg-background px-4 py-1.5 focus-within:ring-2 focus-within:ring-primary">
              <span className="text-2xl font-black text-muted-foreground">{currency.symbol}</span>
              <input
                ref={amountRef}
                id="transfer-amount"
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                value={amount}
                onChange={(e) => {
                  const raw = e.target.value;
                  if (raw !== '' && !/^\d*\.?\d*$/.test(raw)) return;
                  setAmount(raw);
                  setError(null);
                }}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'transfer-error' : undefined}
                className="w-full py-2 text-2xl font-black bg-transparent text-foreground focus:outline-none tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="transfer-date" className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                Date
              </label>
              <input
                id="transfer-date"
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setError(null);
                }}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-background border border-input text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary touch-target"
              />
            </div>
            <div>
              <label htmlFor="transfer-note" className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                Note (Optional)
              </label>
              <input
                id="transfer-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Monthly savings move"
                className="w-full px-3.5 py-2.5 rounded-2xl bg-background border border-input text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary touch-target"
              />
            </div>
          </div>

          {error && (
            <p id="transfer-error" role="alert" className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400 font-semibold">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </p>
          )}

          <button
            type="submit"
            className="w-full py-3.5 px-5 rounded-2xl bg-[#315446] hover:bg-[#264338] text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 touch-target"
          >
            <Check className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
            <span>Record Transfer</span>
          </button>
        </form>
      </div>
    </dialog>
  );
}
