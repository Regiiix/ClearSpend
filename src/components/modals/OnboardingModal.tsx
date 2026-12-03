'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useFinance } from '@/context/FinanceContext';
import { CURRENCIES } from '@/lib/constants';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Sparkles, Check, ArrowRight, ShieldCheck } from 'lucide-react';

export function OnboardingModal() {
  const { isInitialized, hasCompletedOnboarding, completeOnboarding, currency } = useFinance();

  const [name, setName] = useState('');
  const [selectedCurrencyCode, setSelectedCurrencyCode] = useState(currency.code || 'PHP');
  const [mode, setMode] = useState<'fresh' | 'demo'>('fresh');

  const dialogRef = useRef<HTMLDialogElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  const shouldOpen = isInitialized && !hasCompletedOnboarding;

  useEffect(() => {
    if (shouldOpen) {
      if (dialogRef.current && !dialogRef.current.open) {
        dialogRef.current.showModal();
      }
      setTimeout(() => nameInputRef.current?.focus(), 60);
    } else if (dialogRef.current?.open) {
      dialogRef.current.close();
    }
  }, [shouldOpen]);

  if (!shouldOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const chosenCurrency =
      CURRENCIES.find((c) => c.code === selectedCurrencyCode) || CURRENCIES[0];
    completeOnboarding({
      name: name.trim() || 'ClearSpend User',
      currency: chosenCurrency,
      mode,
    });
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
      }}
      aria-labelledby="onboarding-title"
      className="fixed inset-0 mt-auto mb-0 sm:m-auto z-[120] w-full sm:max-w-lg p-0 bg-transparent rounded-t-3xl sm:rounded-3xl shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-md open:flex flex-col max-h-[94vh] overflow-hidden"
    >
      <div className="w-full bg-card text-card-foreground border border-border rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-y-auto p-6 sm:p-7 space-y-5">
        <div className="flex items-center gap-3.5">
          <div className="p-1.5 rounded-2xl bg-[#E8EFEA] dark:bg-[#25332C] text-[#315446] dark:text-[#9DC1B1]">
            <BrandLogo size={38} />
          </div>
          <div>
            <h2 id="onboarding-title" className="text-lg sm:text-xl font-black tracking-tight text-foreground">
              Welcome to ClearSpend
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Your private, local-only personal finance ledger. Everything stays on this device.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Display Name */}
          <div>
            <label
              htmlFor="onboarding-name"
              className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5"
            >
              Your Name (Optional)
            </label>
            <input
              ref={nameInputRef}
              id="onboarding-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Sam Taylor"
              maxLength={40}
              className="w-full px-4 py-3 rounded-2xl bg-background border border-input text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary touch-target"
            />
          </div>

          {/* Currency */}
          <div>
            <label
              htmlFor="onboarding-currency"
              className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5"
            >
              Preferred Currency
            </label>
            <select
              id="onboarding-currency"
              value={selectedCurrencyCode}
              onChange={(e) => setSelectedCurrencyCode(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl bg-background border border-input text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary touch-target"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.symbol} — {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Starting Mode */}
          <div>
            <span className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              How would you like to start?
            </span>
            <div role="radiogroup" aria-label="Starting setup mode" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                role="radio"
                aria-checked={mode === 'fresh'}
                onClick={() => setMode('fresh')}
                className={`p-4 rounded-2xl border text-left transition-all touch-target ${
                  mode === 'fresh'
                    ? 'border-[#315446] bg-[#315446]/10 text-foreground shadow-sm'
                    : 'border-border bg-card hover:bg-secondary/60 text-muted-foreground'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-foreground">Start Fresh</span>
                  {mode === 'fresh' && <Check className="w-4 h-4 text-[#315446] dark:text-[#9DC1B1]" aria-hidden="true" />}
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">
                  Empty ledger with a Cash Wallet ready for your own real records.
                </p>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={mode === 'demo'}
                onClick={() => setMode('demo')}
                className={`p-4 rounded-2xl border text-left transition-all touch-target ${
                  mode === 'demo'
                    ? 'border-[#315446] bg-[#315446]/10 text-foreground shadow-sm'
                    : 'border-border bg-card hover:bg-secondary/60 text-muted-foreground'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-foreground flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-[#315446] dark:text-[#9DC1B1]" aria-hidden="true" />
                    Demo Data
                  </span>
                  {mode === 'demo' && <Check className="w-4 h-4 text-[#315446] dark:text-[#9DC1B1]" aria-hidden="true" />}
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">
                  Explore with sample accounts, budgets, savings goals, and entries.
                </p>
              </button>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-secondary/40 border border-border/60 flex items-center gap-2.5 text-[11px] text-muted-foreground">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <span>
              No sign-up or cloud account needed. Your data is stored only in this browser&apos;s local storage.
            </span>
          </div>

          <button
            type="submit"
            className="w-full py-3.5 px-5 rounded-2xl bg-[#315446] hover:bg-[#264338] text-white font-bold text-sm shadow-md transition-all active:scale-95 touch-target flex items-center justify-center gap-2"
          >
            <span>Get Started</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </form>
      </div>
    </dialog>
  );
}
