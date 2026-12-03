'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { Sidebar } from './Sidebar';
import { BottomNav } from './BottomNav';
import { TopHeader } from './TopHeader';
import { PwaRegister } from './PwaRegister';
import { useFinance } from '@/context/FinanceContext';
import { Keyboard, Lock, X, AlertCircle } from 'lucide-react';

const TransactionModal = dynamic(
  () => import('@/components/transactions/TransactionModal').then((m) => m.TransactionModal),
  { ssr: false }
);
const AddCardModal = dynamic(
  () => import('@/components/modals/AddCardModal').then((m) => m.AddCardModal),
  { ssr: false }
);
const SecurityModal = dynamic(
  () => import('@/components/modals/SecurityModal').then((m) => m.SecurityModal),
  { ssr: false }
);
const OnboardingModal = dynamic(
  () => import('@/components/modals/OnboardingModal').then((m) => m.OnboardingModal),
  { ssr: false }
);

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    openAddModal,
    togglePrivacyMode,
    isAppLocked,
    securityPin,
    unlockApp,
    isAddModalOpen,
    isAddCardModalOpen,
    openAddCardModal,
    isSecurityModalOpen,
    openSecurityModal,
    isInitialized,
    hasCompletedOnboarding,
  } = useFinance();

  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const shortcutsDialogRef = useRef<HTMLDialogElement>(null);
  const appContentRef = useRef<HTMLDivElement>(null);

  const [unlockPinInput, setUnlockPinInput] = useState('');
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const unlockInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isShortcutsOpen) {
      if (shortcutsDialogRef.current && !shortcutsDialogRef.current.open) {
        shortcutsDialogRef.current.showModal();
      }
    } else if (shortcutsDialogRef.current?.open) {
      shortcutsDialogRef.current.close();
    }
  }, [isShortcutsOpen]);

  const isLocked = Boolean(isAppLocked && securityPin);

  useEffect(() => {
    if (isLocked) {
      setIsShortcutsOpen(false);
      setUnlockPinInput('');
      setUnlockError(null);
      setTimeout(() => unlockInputRef.current?.focus(), 50);
    }
    const el = appContentRef.current as (HTMLDivElement & { inert?: boolean }) | null;
    if (el) {
      el.inert = isLocked;
    }
  }, [isLocked]);

  useEffect(() => {
    const syncModalHashes = () => {
      if (typeof window === 'undefined' || isAppLocked) return;
      if (window.location.hash === '#add-card') {
        openAddCardModal();
      } else if (window.location.hash === '#security') {
        openSecurityModal();
      }
    };
    syncModalHashes();
    window.addEventListener('hashchange', syncModalHashes);
    return () => window.removeEventListener('hashchange', syncModalHashes);
  }, [isAppLocked, openAddCardModal, openSecurityModal]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isAppLocked) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target?.isContentEditable
      ) {
        return;
      }
      if (document.querySelector('dialog[open]')) {
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 'n') {
        e.preventDefault();
        openAddModal();
      } else if (e.key === '/') {
        const searchEl = document.getElementById('global-search-input') as HTMLInputElement | null;
        if (searchEl) {
          e.preventDefault();
          searchEl.focus();
        }
      } else if (key === 'p') {
        e.preventDefault();
        togglePrivacyMode();
      } else if (e.key === '?') {
        e.preventDefault();
        setIsShortcutsOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAppLocked, openAddModal, togglePrivacyMode]);

  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = unlockPinInput.replace(/\D/g, '');
    if (clean.length !== 4) {
      setUnlockError('Please enter your 4-digit PIN.');
      return;
    }
    const ok = await unlockApp(clean);
    if (!ok) {
      setUnlockError('Incorrect PIN. Please try again.');
      setUnlockPinInput('');
      unlockInputRef.current?.focus();
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex antialiased">
      <PwaRegister />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2.5 focus:bg-primary focus:text-primary-foreground focus:rounded-full focus:shadow-2xl focus:ring-2 focus:ring-offset-2 focus:ring-primary font-semibold text-sm transition-all"
      >
        Skip to main content
      </a>

      <div
        ref={appContentRef}
        aria-hidden={isLocked || undefined}
        className="flex flex-1 min-w-0"
      >
        <Sidebar />

        <div className="flex-1 flex flex-col min-w-0 px-4 sm:px-6 md:px-8 py-4 sm:py-6 max-w-7xl mx-auto w-full">
          <TopHeader />

          <main
            id="main-content"
            tabIndex={-1}
            className="flex-1 pb-24 md:pb-8 focus:outline-none"
          >
            {children}
          </main>
        </div>

        <BottomNav />
      </div>

      {isAddModalOpen && !isAppLocked ? <TransactionModal /> : null}
      {isAddCardModalOpen && !isAppLocked ? <AddCardModal /> : null}
      {isSecurityModalOpen && !isAppLocked ? <SecurityModal /> : null}
      {isInitialized && !hasCompletedOnboarding && !isAppLocked ? <OnboardingModal /> : null}

      {/* Keyboard Shortcuts Help Dialog */}
      <dialog
        ref={shortcutsDialogRef}
        onCancel={(e) => {
          e.preventDefault();
          setIsShortcutsOpen(false);
        }}
        onClick={(e) => {
          if (e.target === shortcutsDialogRef.current) setIsShortcutsOpen(false);
        }}
        aria-labelledby="shortcuts-dialog-title"
        className="fixed inset-0 m-auto z-50 w-[calc(100%-1.5rem)] sm:w-full sm:max-w-sm p-0 bg-transparent rounded-3xl shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm open:flex flex-col overflow-hidden"
      >
        {isShortcutsOpen && (
          <div className="w-full bg-card text-card-foreground border border-border rounded-3xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-2.5">
                <span className="p-1.5 rounded-lg bg-primary/10 text-primary">
                  <Keyboard className="w-4 h-4" aria-hidden="true" />
                </span>
                <h2 id="shortcuts-dialog-title" className="text-base font-bold text-foreground">
                  Keyboard Shortcuts
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsShortcutsOpen(false)}
                className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary touch-target flex items-center justify-center"
                aria-label="Close keyboard shortcuts"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <ul className="space-y-2.5 text-xs">
              <li className="flex items-center justify-between">
                <span className="text-muted-foreground">Record new transaction</span>
                <kbd className="px-2 py-1 rounded-lg bg-secondary border border-border font-mono font-bold text-foreground">
                  N
                </kbd>
              </li>
              <li className="flex items-center justify-between">
                <span className="text-muted-foreground">Focus search bar</span>
                <kbd className="px-2 py-1 rounded-lg bg-secondary border border-border font-mono font-bold text-foreground">
                  /
                </kbd>
              </li>
              <li className="flex items-center justify-between">
                <span className="text-muted-foreground">Toggle Privacy Shield</span>
                <kbd className="px-2 py-1 rounded-lg bg-secondary border border-border font-mono font-bold text-foreground">
                  P
                </kbd>
              </li>
              <li className="flex items-center justify-between">
                <span className="text-muted-foreground">Show this legend</span>
                <kbd className="px-2 py-1 rounded-lg bg-secondary border border-border font-mono font-bold text-foreground">
                  ?
                </kbd>
              </li>
            </ul>
          </div>
        )}
      </dialog>

      {/* PIN Lock Screen Overlay */}
      {isAppLocked && securityPin && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pin-lock-title"
          className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-background/95 backdrop-blur-md"
        >
          <form
            onSubmit={handleUnlockSubmit}
            className="w-full max-w-sm p-6 sm:p-7 rounded-3xl bg-card border border-border shadow-2xl text-center space-y-5"
          >
            <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
              <Lock className="w-7 h-7" aria-hidden="true" />
            </div>
            <div>
              <h2 id="pin-lock-title" className="text-lg font-bold text-foreground">
                ClearSpend Locked
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                Enter your 4-digit security PIN to view your financial records.
              </p>
            </div>

            <div>
              <label htmlFor="unlock-pin-input" className="sr-only">
                4-Digit Security PIN
              </label>
              <input
                id="unlock-pin-input"
                ref={unlockInputRef}
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={unlockPinInput}
                onChange={(e) => {
                  setUnlockPinInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                  setUnlockError(null);
                }}
                placeholder="••••"
                className="w-full px-4 py-3 rounded-2xl bg-background border border-input text-center font-mono text-2xl tracking-[0.5em] text-foreground focus:outline-none focus:ring-2 focus:ring-primary touch-target"
              />
              {unlockError && (
                <p role="alert" className="mt-2 text-xs text-rose-600 dark:text-rose-400 font-semibold flex items-center justify-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{unlockError}</span>
                </p>
              )}
            </div>

            <button
              type="submit"
              className="w-full py-3 px-5 rounded-2xl bg-primary hover:bg-primary-hover text-primary-foreground font-bold text-sm shadow-md transition-all active:scale-95 touch-target"
            >
              Unlock ClearSpend
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
