'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Account, AccountType } from '@/lib/types';
import { useFinance } from '@/context/FinanceContext';
import { useToast } from '@/context/ToastContext';
import { X, Check, Wallet, AlertCircle } from 'lucide-react';

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingAccount: Account | null;
}

const ACCOUNT_TYPES: { value: AccountType; label: string }[] = [
  { value: 'cash', label: 'Cash' },
  { value: 'bank', label: 'Bank / Checking' },
  { value: 'savings', label: 'Savings Account' },
  { value: 'ewallet', label: 'E-Wallet (GCash / PayPal)' },
  { value: 'credit', label: 'Credit Card' },
];

const SCHEMES: { id: NonNullable<Account['colorScheme']>; label: string; swatch: string }[] = [
  { id: 'sage', label: 'Sage', swatch: 'bg-[#315446]' },
  { id: 'emerald', label: 'Emerald', swatch: 'bg-[#247040]' },
  { id: 'dark', label: 'Charcoal', swatch: 'bg-[#1B2321] ring-1 ring-border' },
  { id: 'amber', label: 'Amber', swatch: 'bg-[#997637]' },
];

export function AccountModal({ isOpen, onClose, editingAccount }: AccountModalProps) {
  const { addAccount, updateAccount, currency, isAppLocked } = useFinance();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [type, setType] = useState<AccountType>('bank');
  const [openingBalance, setOpeningBalance] = useState('0');
  const [last4, setLast4] = useState('');
  const [colorScheme, setColorScheme] = useState<NonNullable<Account['colorScheme']>>('sage');
  const [error, setError] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const mouseDownOnBackdropRef = useRef(false);

  useEffect(() => {
    if (isOpen && !isAppLocked) {
      if (editingAccount) {
        setName(editingAccount.name);
        setType(editingAccount.type);
        setOpeningBalance(String(editingAccount.openingBalance));
        setLast4(editingAccount.last4 || '');
        setColorScheme(editingAccount.colorScheme || 'sage');
      } else {
        setName('');
        setType('bank');
        setOpeningBalance('0');
        setLast4('');
        setColorScheme('sage');
      }
      setError(null);
      if (dialogRef.current && !dialogRef.current.open) {
        dialogRef.current.showModal();
      }
      setTimeout(() => nameRef.current?.focus(), 50);
    } else if (dialogRef.current?.open) {
      dialogRef.current.close();
    }
  }, [isOpen, isAppLocked, editingAccount]);

  if (!isOpen || isAppLocked) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (cleanName.length < 2) {
      setError('Account name must be at least 2 characters.');
      showToast({ title: 'Validation Error', description: 'Enter a valid account name.', type: 'error' });
      return;
    }

    const parsedBal = parseFloat(openingBalance);
    if (!Number.isFinite(parsedBal) || Math.abs(parsedBal) > 999999999) {
      setError('Please enter a valid finite opening balance number.');
      return;
    }

    const cleanLast4 = last4.replace(/\D/g, '').slice(0, 4);
    if (cleanLast4 && cleanLast4.length !== 4) {
      setError('Last 4 digits must be either empty or exactly 4 numbers.');
      return;
    }

    const payload: Omit<Account, 'id'> = {
      name: cleanName,
      type,
      openingBalance: parsedBal,
      last4: cleanLast4 || undefined,
      colorScheme,
    };

    if (editingAccount) {
      updateAccount(editingAccount.id, payload);
    } else {
      addAccount(payload);
    }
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
      aria-labelledby="account-modal-title"
      className="fixed inset-0 mt-auto mb-0 sm:m-auto z-50 w-full sm:max-w-md p-0 bg-transparent rounded-t-3xl sm:rounded-3xl shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm open:flex flex-col max-h-[92vh] overflow-hidden"
    >
      <div className="w-full bg-card text-card-foreground border border-border rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        <div className="shrink-0 flex items-center justify-between px-5 py-4 border-b border-border bg-secondary/30">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-primary/10 text-primary">
              <Wallet className="w-4 h-4" aria-hidden="true" />
            </span>
            <h2 id="account-modal-title" className="text-base font-bold text-foreground">
              {editingAccount ? 'Edit Account' : 'Add Account'}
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
          <div>
            <label htmlFor="acc-name" className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
              Account Name
            </label>
            <input
              ref={nameRef}
              id="acc-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError(null);
              }}
              placeholder="e.g. Main Bank, GCash, Cash Wallet"
              maxLength={40}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'acc-error' : undefined}
              className="w-full px-4 py-2.5 rounded-2xl bg-background border border-input text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary touch-target"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="acc-type" className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                Account Type
              </label>
              <select
                id="acc-type"
                value={type}
                onChange={(e) => setType(e.target.value as AccountType)}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-background border border-input text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary touch-target"
              >
                {ACCOUNT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="acc-last4" className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                Last 4 Digits (Optional)
              </label>
              <input
                id="acc-last4"
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={last4}
                onChange={(e) => {
                  setLast4(e.target.value.replace(/\D/g, '').slice(0, 4));
                  setError(null);
                }}
                placeholder="e.g. 4821"
                className="w-full px-4 py-2.5 rounded-2xl bg-background border border-input text-sm font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-primary touch-target"
              />
            </div>
          </div>

          <div>
            <label htmlFor="acc-opening-balance" className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
              Opening Balance ({currency.code})
            </label>
            <div className="flex items-center gap-2 rounded-2xl border border-input bg-background px-4 py-1.5 focus-within:ring-2 focus-within:ring-primary">
              <span className="text-lg font-black text-muted-foreground">{currency.symbol}</span>
              <input
                id="acc-opening-balance"
                type="number"
                step="0.01"
                inputMode="decimal"
                value={openingBalance}
                onChange={(e) => {
                  setOpeningBalance(e.target.value);
                  setError(null);
                }}
                className="w-full py-2 text-xl font-bold bg-transparent text-foreground focus:outline-none tabular-nums"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
              Color Badge
            </span>
            <div role="radiogroup" aria-label="Account badge color" className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {SCHEMES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  role="radio"
                  aria-checked={colorScheme === s.id}
                  onClick={() => setColorScheme(s.id)}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl border text-[11px] font-semibold touch-target ${
                    colorScheme === s.id
                      ? 'border-primary bg-primary/10 text-foreground'
                      : 'border-border bg-card text-muted-foreground hover:bg-secondary'
                  }`}
                >
                  <span className={`w-3 h-3 rounded-full shrink-0 ${s.swatch}`} aria-hidden="true" />
                  <span>{s.label}</span>
                </button>
              ))}
            </div>
          </div>

          {error && (
            <p id="acc-error" role="alert" className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400 font-semibold">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-secondary touch-target"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#315446] hover:bg-[#264338] text-white text-xs font-bold shadow-md flex items-center gap-1.5 touch-target"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>{editingAccount ? 'Save Changes' : 'Save Account'}</span>
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
