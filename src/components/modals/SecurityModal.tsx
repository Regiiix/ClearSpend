'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useFinance } from '@/context/FinanceContext';
import { useToast } from '@/context/ToastContext';
import { useConfirmation } from '@/context/ConfirmationContext';
import {
  ShieldCheck,
  X,
  Eye,
  EyeOff,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Lock,
  Shield,
} from 'lucide-react';

export function SecurityModal() {
  const {
    isSecurityModalOpen,
    openSecurityModal,
    closeSecurityModal,
    isPrivacyMode,
    togglePrivacyMode,
    securityPin,
    updateSecurityPin,
    requirePinOnLaunch,
    setRequirePinOnLaunch,
    isAppLocked,
    lockApp,
    resetSessionState,
  } = useFinance();

  const { showToast } = useToast();
  const { confirmAction } = useConfirmation();

  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinSuccess, setPinSuccess] = useState<string | null>(null);
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const newPinRef = useRef<HTMLInputElement>(null);
  const mouseDownOnBackdropRef = useRef(false);

  const clearSecurityHash = () => {
    if (typeof window !== 'undefined' && window.location.hash === '#security') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  };

  const handleClose = () => {
    clearSecurityHash();
    closeSecurityModal();
  };

  useEffect(() => {
    const handleHash = () => {
      if (typeof window !== 'undefined' && window.location.hash === '#security' && !isAppLocked) {
        openSecurityModal();
      }
    };
    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, [openSecurityModal, isAppLocked]);

  useEffect(() => {
    if (isSecurityModalOpen && !isAppLocked) {
      setNewPin('');
      setConfirmPin('');
      setPinError(null);
      setPinSuccess(null);
      setHasAttemptedSubmit(false);

      if (dialogRef.current && !dialogRef.current.open) {
        dialogRef.current.showModal();
      }
      setTimeout(() => newPinRef.current?.focus(), 50);
    } else if (dialogRef.current?.open) {
      dialogRef.current.close();
    }
  }, [isSecurityModalOpen, isAppLocked]);

  if (!isSecurityModalOpen || isAppLocked) return null;

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setHasAttemptedSubmit(true);

    const cleanNewPin = newPin.replace(/\D/g, '');
    const cleanConfirmPin = confirmPin.replace(/\D/g, '');

    if (!cleanNewPin || !cleanConfirmPin) {
      setPinError('Please enter and confirm your 4-digit PIN.');
      showToast({
        title: 'PIN Setup Required',
        description: 'Both PIN fields must be filled in.',
        type: 'error',
      });
      return;
    }

    if (cleanNewPin.length !== 4) {
      setPinError('PIN must be exactly 4 numeric digits.');
      showToast({
        title: 'Invalid PIN Length',
        description: 'Security PIN must be exactly 4 digits.',
        type: 'error',
      });
      return;
    }

    if (cleanNewPin !== cleanConfirmPin) {
      setPinError('PIN confirmation does not match. Please verify both fields.');
      showToast({
        title: 'PIN Confirmation Mismatch',
        description: 'The two PIN entries do not match. Please re-enter carefully.',
        type: 'error',
      });
      return;
    }

    setPinError(null);
    await updateSecurityPin(cleanNewPin);
    setPinSuccess('Security PIN set successfully!');
    setNewPin('');
    setConfirmPin('');

    showToast({
      title: 'Security PIN Updated!',
      description: 'Your 4-digit security passcode is hashed (SHA-256) and stored locally.',
      type: 'success',
      duration: 4000,
    });

    setTimeout(() => setPinSuccess(null), 3000);
  };

  const handleRemovePin = () => {
    confirmAction({
      title: 'Remove Security PIN?',
      description: 'Are you sure you want to deactivate your 4-digit PIN protection for this device?',
      confirmLabel: 'Remove PIN',
      cancelLabel: 'Keep PIN',
      isDestructive: true,
      onConfirm: () => {
        void updateSecurityPin(null);
        setPinError(null);
        showToast({
          title: 'PIN Removed',
          description: 'Passcode protection deactivated.',
          type: 'info',
        });
      },
    });
  };

  const handleResetViewState = () => {
    confirmAction({
      title: 'Reset Active Filters & Notices?',
      description:
        'This resets active search queries, notification banners, and period selection without touching your saved transactions or budgets.',
      confirmLabel: 'Reset View',
      cancelLabel: 'Cancel',
      isDestructive: false,
      onConfirm: () => {
        resetSessionState();
      },
    });
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        handleClose();
      }}
      onMouseDown={(e) => {
        mouseDownOnBackdropRef.current = e.target === dialogRef.current;
      }}
      onClick={(e) => {
        if (mouseDownOnBackdropRef.current && e.target === dialogRef.current) handleClose();
        mouseDownOnBackdropRef.current = false;
      }}
      aria-labelledby="security-modal-title"
      className="fixed inset-0 mt-auto mb-0 sm:m-auto z-50 w-full sm:max-w-lg p-0 bg-transparent rounded-t-3xl sm:rounded-3xl shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm open:flex flex-col max-h-[92vh] overflow-hidden"
    >
      <div className="relative w-full rounded-t-3xl sm:rounded-3xl bg-card text-card-foreground border border-black/10 dark:border-white/10 shadow-2xl p-6 sm:p-7 max-h-[90vh] overflow-y-auto space-y-6">
        {/* Header */}
        <div className="shrink-0 flex items-start justify-between gap-4 pb-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#315446]/10 text-[#315446] dark:text-[#7A9A8B] flex items-center justify-center shrink-0 shadow-sm">
              <ShieldCheck className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
            </div>
            <div>
              <h2 id="security-modal-title" className="text-lg font-bold text-foreground tracking-tight">
                Security &amp; Privacy Preferences
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Configure device passcode, privacy shield, and offline security
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors touch-target flex items-center justify-center"
            aria-label="Close security settings modal"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Section 1: Privacy Shield Toggle */}
        <div className="p-4 rounded-2xl bg-secondary/40 border border-border/70 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-card flex items-center justify-center text-[#3D6657] dark:text-[#7A9A8B] shrink-0 mt-0.5 shadow-sm">
              {isPrivacyMode ? (
                <EyeOff className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
              ) : (
                <Eye className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-sm font-bold text-foreground">Privacy Shield</p>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    isPrivacyMode
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                      : 'bg-secondary text-muted-foreground'
                  }`}
                >
                  {isPrivacyMode ? 'Masked' : 'Visible'}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Mask balances, earnings, and account numbers with •••••• across all screens.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={togglePrivacyMode}
            role="switch"
            aria-checked={isPrivacyMode}
            aria-label="Toggle Privacy Shield"
            className="touch-target flex items-center justify-center shrink-0 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span
              className={`relative inline-flex h-6 w-11 items-center rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                isPrivacyMode ? 'bg-[#315446]' : 'bg-muted-foreground/30'
              }`}
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                  isPrivacyMode ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </span>
          </button>
        </div>

        {/* Section 2: 4-Digit Security PIN */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[#315446] dark:text-[#7A9A8B]" aria-hidden="true" />
              <h3 className="text-sm font-bold text-foreground">4-Digit Device Passcode</h3>
            </div>
            {securityPin && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100/70 dark:bg-emerald-950/70 px-2 py-0.5 rounded-full">
                <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                Active (SHA-256)
              </span>
            )}
          </div>

          <form noValidate onSubmit={handlePinSubmit} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="new-pin" className="block text-xs font-semibold text-foreground mb-1">
                  New 4-Digit PIN
                </label>
                <input
                  ref={newPinRef}
                  id="new-pin"
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="••••"
                  value={newPin}
                  onChange={(e) => {
                    const clean = e.target.value.replace(/\D/g, '').slice(0, 4);
                    setNewPin(clean);
                    if (hasAttemptedSubmit) setPinError(null);
                  }}
                  aria-invalid={Boolean(pinError)}
                  aria-describedby={pinError ? 'security-pin-error' : undefined}
                  className={`w-full px-3.5 py-2.5 rounded-xl bg-background border text-sm font-mono tracking-widest text-center text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:ring-2 touch-target ${
                    pinError ? 'border-rose-500 focus:ring-rose-500' : 'border-border focus:ring-primary'
                  }`}
                />
              </div>

              <div>
                <label htmlFor="confirm-pin" className="block text-xs font-semibold text-foreground mb-1">
                  Confirm 4-Digit PIN
                </label>
                <input
                  id="confirm-pin"
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="••••"
                  value={confirmPin}
                  onChange={(e) => {
                    const clean = e.target.value.replace(/\D/g, '').slice(0, 4);
                    setConfirmPin(clean);
                    if (hasAttemptedSubmit) setPinError(null);
                  }}
                  aria-invalid={Boolean(pinError)}
                  aria-describedby={pinError ? 'security-pin-error' : undefined}
                  className={`w-full px-3.5 py-2.5 rounded-xl bg-background border text-sm font-mono tracking-widest text-center text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:ring-2 touch-target ${
                    pinError ? 'border-rose-500 focus:ring-rose-500' : 'border-border focus:ring-primary'
                  }`}
                />
              </div>
            </div>

            {pinError && (
              <div
                id="security-pin-error"
                role="alert"
                className="flex items-center gap-2 p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-medium"
              >
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                <span>{pinError}</span>
              </div>
            )}

            {pinSuccess && (
              <div
                role="status"
                className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-medium"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>{pinSuccess}</span>
              </div>
            )}

            {securityPin && (
              <div className="p-3 rounded-xl bg-secondary/40 border border-border/60 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-foreground">Lock new tabs &amp; sessions</p>
                  <p className="text-[11px] text-muted-foreground">
                    Automatically require your PIN whenever you open ClearSpend in a new browser tab or session.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={requirePinOnLaunch}
                  aria-label="Lock new tabs and sessions"
                  onClick={() => setRequirePinOnLaunch(!requirePinOnLaunch)}
                  className="touch-target flex items-center justify-center shrink-0 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span
                    className={`relative inline-flex h-6 w-11 items-center rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                      requirePinOnLaunch ? 'bg-[#315446]' : 'bg-muted-foreground/30'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                        requirePinOnLaunch ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </span>
                </button>
              </div>
            )}

            <div className="flex items-center justify-between gap-2.5 pt-1 flex-wrap">
              <div className="flex items-center gap-2">
                {securityPin && (
                  <>
                    <button
                      type="button"
                      onClick={handleRemovePin}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors touch-target"
                    >
                      Remove PIN
                    </button>
                    <button
                      type="button"
                      onClick={lockApp}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-secondary hover:bg-secondary/80 text-foreground text-xs font-bold transition-colors touch-target"
                    >
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Lock App Now</span>
                    </button>
                  </>
                )}
              </div>

              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#315446] hover:bg-[#264338] text-white text-xs font-bold shadow-sm transition-all active:scale-95 touch-target"
              >
                Save Security PIN
              </button>
            </div>
          </form>
        </div>

        {/* Section 3: Reset Active View State */}
        <div className="pt-3 border-t border-border flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-foreground">Reset Filters &amp; Notices</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Clear active search filters, banners, and reset period view without removing records.
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetViewState}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-secondary hover:bg-secondary/80 text-foreground text-xs font-semibold transition-colors touch-target shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset View</span>
          </button>
        </div>

        {/* Offline Guarantee */}
        <div className="p-3 rounded-2xl bg-[#315446]/5 dark:bg-[#7A9A8B]/10 border border-[#315446]/20 text-[11px] text-muted-foreground flex items-center gap-2.5">
          <Shield className="w-4 h-4 text-[#315446] dark:text-[#7A9A8B] shrink-0" aria-hidden="true" />
          <span>
            ClearSpend runs locally in your browser. PINs are SHA-256 hashed before local storage.
          </span>
        </div>
      </div>
    </dialog>
  );
}
