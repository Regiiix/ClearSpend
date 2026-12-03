'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useFinance } from '@/context/FinanceContext';
import { useToast } from '@/context/ToastContext';
import { WalletCard } from '@/lib/types';
import { CreditCard, User, X, AlertCircle, CheckCircle2, Wifi, ShieldCheck, Calendar } from 'lucide-react';
import { validateCardholderName, validateCardNumber, isOffensiveTerm } from '@/lib/validation';

const PREVIEW_GRADIENTS: Record<NonNullable<WalletCard['colorScheme']>, string> = {
  sage: 'bg-gradient-to-br from-[#264638] via-[#315446] to-[#1B2321]',
  emerald: 'bg-gradient-to-br from-[#247040] via-[#315446] to-[#1C3129]',
  dark: 'bg-gradient-to-br from-[#222624] via-[#1B2321] to-[#131715]',
  amber: 'bg-gradient-to-br from-[#997637] via-[#7C5D28] to-[#4F3B19]',
};

const SCHEME_OPTIONS: { id: NonNullable<WalletCard['colorScheme']>; label: string; swatch: string }[] = [
  { id: 'sage', label: 'Sage', swatch: 'bg-[#315446]' },
  { id: 'emerald', label: 'Emerald', swatch: 'bg-[#247040]' },
  { id: 'dark', label: 'Charcoal', swatch: 'bg-[#1B2321] ring-1 ring-border' },
  { id: 'amber', label: 'Amber', swatch: 'bg-[#997637]' },
];

export function AddCardModal() {
  const {
    isAddCardModalOpen,
    openAddCardModal,
    closeAddCardModal,
    addCard,
    userProfile,
    isAppLocked,
  } = useFinance();
  const { showToast } = useToast();

  const [cardName, setCardName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardType, setCardType] = useState('Master Card');
  const [expiryDate, setExpiryDate] = useState('08/29');
  const [colorScheme, setColorScheme] = useState<NonNullable<WalletCard['colorScheme']>>('sage');

  const [nameError, setNameError] = useState<string | null>(null);
  const [numberError, setNumberError] = useState<string | null>(null);
  const [expiryError, setExpiryError] = useState<string | null>(null);
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const numberInputRef = useRef<HTMLInputElement>(null);
  const expiryInputRef = useRef<HTMLInputElement>(null);
  const mouseDownOnBackdropRef = useRef(false);

  const handleClose = () => {
    if (typeof window !== 'undefined' && window.location.hash === '#add-card') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    closeAddCardModal();
  };

  useEffect(() => {
    if (isAddCardModalOpen && !isAppLocked) {
      setCardName(userProfile.name ? userProfile.name.toUpperCase() : 'CARDHOLDER');
      setCardNumber('');
      setCardType('Master Card');
      setExpiryDate('08/29');
      setColorScheme('sage');
      setNameError(null);
      setNumberError(null);
      setExpiryError(null);
      setHasAttemptedSubmit(false);

      if (dialogRef.current && !dialogRef.current.open) {
        dialogRef.current.showModal();
      }
      setTimeout(() => numberInputRef.current?.focus(), 50);
    } else if (dialogRef.current?.open) {
      dialogRef.current.close();
    }
  }, [isAddCardModalOpen, isAppLocked, userProfile.name]);

  useEffect(() => {
    const handleHash = () => {
      if (typeof window !== 'undefined' && window.location.hash === '#add-card' && !isAppLocked) {
        openAddCardModal();
      }
    };
    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, [openAddCardModal, isAppLocked]);

  if (!isAddCardModalOpen || isAppLocked) return null;

  const validateExpiry = (val: string): boolean => {
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(val.trim())) {
      setExpiryError('Enter expiry in MM/YY format (e.g. 08/29).');
      return false;
    }
    setExpiryError(null);
    return true;
  };

  const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value.replace(/\D/g, '').slice(0, 16);
    const formatted = rawVal.replace(/(\d{4})(?=\d)/g, '$1 ');
    setCardNumber(formatted);

    if (rawVal.startsWith('4')) {
      setCardType('Visa');
    } else if (rawVal.startsWith('5')) {
      setCardType('Master Card');
    } else if (rawVal.startsWith('3')) {
      setCardType('American Express');
    } else if (rawVal.startsWith('6')) {
      setCardType('Discover');
    } else {
      setCardType('Debit Card');
    }

    if (hasAttemptedSubmit) {
      const res = validateCardNumber(rawVal);
      setNumberError(res.isValid ? null : res.error || 'Invalid card number.');
    }
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setCardName(val);
    if (hasAttemptedSubmit) {
      const res = validateCardholderName(val);
      setNameError(res.isValid ? null : res.error || 'Invalid cardholder name.');
    }
  };

  const handleExpiryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
    const formatted = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
    setExpiryDate(formatted);
    if (hasAttemptedSubmit) {
      validateExpiry(formatted);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setHasAttemptedSubmit(true);

    const nameResult = validateCardholderName(cardName);
    const numResult = validateCardNumber(cardNumber);
    const expiryOk = validateExpiry(expiryDate);

    if (!nameResult.isValid || !numResult.isValid || !expiryOk) {
      setNameError(nameResult.error || null);
      setNumberError(numResult.error || null);

      const firstTitle = !numResult.isValid
        ? 'Invalid Card Number'
        : !nameResult.isValid
          ? 'Invalid Cardholder Name'
          : 'Invalid Expiry Date';
      const firstDesc = !numResult.isValid
        ? numResult.error || 'Please enter a valid card number.'
        : !nameResult.isValid
          ? nameResult.error || 'Please enter a valid cardholder name.'
          : 'Enter expiry in MM/YY format (e.g. 08/29).';

      showToast({
        title: firstTitle,
        description: firstDesc,
        type: 'error',
        duration: 4000,
      });

      if (!numResult.isValid) {
        numberInputRef.current?.focus();
      } else if (!nameResult.isValid) {
        nameInputRef.current?.focus();
      } else {
        expiryInputRef.current?.focus();
      }
      return;
    }

    const cleanDigits = cardNumber.replace(/\D/g, '');
    const added = addCard({
      name: cardName.trim().toUpperCase(),
      cardNumber: cardNumber.trim(),
      cardType,
      expiryDate: expiryDate.trim(),
      colorScheme,
    });

    if (added !== false) {
      showToast({
        title: 'Card Added Successfully',
        description: `${cardType} ending in •••• ${cleanDigits.slice(-4)} was stored to your digital wallet.`,
        type: 'success',
        duration: 3500,
      });
    }

    handleClose();
  };

  const isOffensive = isOffensiveTerm(cardName);
  const displayHolderName = isOffensive
    ? 'INVALID NAME'
    : cardName.trim()
      ? cardName.toUpperCase()
      : 'CARDHOLDER NAME';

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
      aria-labelledby="add-card-modal-title"
      className="fixed inset-0 mt-auto mb-0 sm:m-auto z-50 w-full sm:max-w-md p-0 bg-transparent rounded-t-3xl sm:rounded-3xl shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm open:flex flex-col max-h-[92vh] overflow-hidden"
    >
      <div className="relative w-full bg-card text-card-foreground rounded-t-3xl sm:rounded-3xl border border-black/10 dark:border-white/10 shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between p-5 sm:p-6 pb-4 border-b border-border/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#315446]/10 text-[#315446] dark:text-[#7A9A8B] flex items-center justify-center">
              <CreditCard className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="add-card-modal-title" className="text-base sm:text-lg font-bold text-foreground">
                Add New Card
              </h2>
              <p className="text-xs text-muted-foreground">
                Store a payment method to your digital wallet
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer touch-target flex items-center justify-center"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-y-auto">
          {/* Live Interactive Card Preview */}
          <div className="px-6 pt-5 pb-2">
            <div
              className={`w-full h-44 rounded-2xl ${PREVIEW_GRADIENTS[colorScheme]} text-white p-5 shadow-xl relative overflow-hidden select-none border border-white/15`}
            >
              <div className="absolute -right-8 -bottom-8 w-40 h-40 rounded-full bg-white/5 pointer-events-none" />
              <div className="absolute right-12 -top-12 w-32 h-32 rounded-full bg-emerald-400/10 pointer-events-none" />

              <div className="flex justify-between items-center text-xs text-white/80">
                <span className="font-bold tracking-wide text-xs">{cardType}</span>
                <div className="flex items-center gap-2">
                  <Wifi className="w-4 h-4 text-white/70 rotate-90" aria-hidden="true" />
                  <div className="flex -space-x-1" aria-hidden="true">
                    <span className="w-3.5 h-3.5 rounded-full bg-amber-400 opacity-90 inline-block" />
                    <span className="w-3.5 h-3.5 rounded-full bg-rose-500 opacity-90 inline-block" />
                  </div>
                </div>
              </div>

              {/* Gold EMV Chip */}
              <div className="w-9 h-7 rounded-md bg-gradient-to-tr from-amber-400 to-yellow-200 border border-amber-600/40 shadow-sm mt-3 flex items-center justify-center">
                <div className="w-6 h-4 border border-amber-700/30 rounded-sm" />
              </div>

              {/* Card Number */}
              <p className="font-mono text-base font-bold tracking-widest text-white/95 mt-3 drop-shadow-sm">
                {cardNumber || '•••• •••• •••• ••••'}
              </p>

              {/* Cardholder & Expiry */}
              <div className="flex justify-between items-end mt-2 text-[10px] text-white/80">
                <div className="truncate max-w-[200px]">
                  <span className="text-[8px] uppercase tracking-wider text-white/50 block">Cardholder</span>
                  <span className="font-bold uppercase tracking-wider text-white truncate block">
                    {displayHolderName}
                  </span>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-[8px] uppercase tracking-wider text-white/50 block">Expires</span>
                  <span className="font-mono font-bold text-white">{expiryDate || '08/29'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Input Form */}
          <form onSubmit={handleSubmit} className="p-6 pt-3 space-y-4" noValidate>
            {/* Card Number Input */}
            <div>
              <label htmlFor="card-number-input" className="block text-xs font-bold text-foreground mb-1.5">
                Card Number <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-muted-foreground">
                  <CreditCard className="w-4 h-4" aria-hidden="true" />
                </div>
                <input
                  id="card-number-input"
                  ref={numberInputRef}
                  type="text"
                  inputMode="numeric"
                  autoComplete="cc-number"
                  value={cardNumber}
                  onChange={handleCardNumberChange}
                  placeholder="1234 5678 9012 3456"
                  maxLength={19}
                  className={`w-full pl-10 pr-4 py-2.5 rounded-2xl bg-secondary/50 border text-foreground placeholder:text-muted-foreground text-sm font-mono tracking-wider focus:outline-none transition-colors touch-target ${
                    numberError
                      ? 'border-rose-500 ring-2 ring-rose-500/20'
                      : 'border-border/70 focus:border-[#315446] focus:ring-2 focus:ring-[#315446]/20'
                  }`}
                  aria-invalid={!!numberError}
                  aria-describedby={numberError ? 'card-number-error' : undefined}
                />
              </div>
              {numberError && (
                <p id="card-number-error" role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400 font-semibold animate-in fade-in">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{numberError}</span>
                </p>
              )}
            </div>

            {/* Cardholder Name & Expiry Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label htmlFor="card-name-input" className="block text-xs font-bold text-foreground mb-1.5">
                  Cardholder Name <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-muted-foreground">
                    <User className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <input
                    id="card-name-input"
                    ref={nameInputRef}
                    type="text"
                    autoComplete="cc-name"
                    value={cardName}
                    onChange={handleNameChange}
                    placeholder="e.g. Jeffrey Mongaya"
                    maxLength={30}
                    className={`w-full pl-10 pr-4 py-2.5 rounded-2xl bg-secondary/50 border text-foreground placeholder:text-muted-foreground text-sm font-medium focus:outline-none transition-colors uppercase touch-target ${
                      nameError
                        ? 'border-rose-500 ring-2 ring-rose-500/20'
                        : 'border-border/70 focus:border-[#315446] focus:ring-2 focus:ring-[#315446]/20'
                    }`}
                    aria-invalid={!!nameError}
                    aria-describedby={nameError ? 'card-name-error' : undefined}
                  />
                </div>
                {nameError && (
                  <p id="card-name-error" role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400 font-semibold animate-in fade-in">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{nameError}</span>
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="card-expiry-input" className="block text-xs font-bold text-foreground mb-1.5">
                  Expiry (MM/YY)
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-muted-foreground">
                    <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                  </div>
                  <input
                    id="card-expiry-input"
                    ref={expiryInputRef}
                    type="text"
                    inputMode="numeric"
                    autoComplete="cc-exp"
                    value={expiryDate}
                    onChange={handleExpiryChange}
                    placeholder="08/29"
                    maxLength={5}
                    className={`w-full pl-9 pr-3 py-2.5 rounded-2xl bg-secondary/50 border text-foreground placeholder:text-muted-foreground text-sm font-mono focus:outline-none transition-colors touch-target ${
                      expiryError
                        ? 'border-rose-500 ring-2 ring-rose-500/20'
                        : 'border-border/70 focus:border-[#315446] focus:ring-2 focus:ring-[#315446]/20'
                    }`}
                    aria-invalid={!!expiryError}
                    aria-describedby={expiryError ? 'card-expiry-error' : undefined}
                  />
                </div>
                {expiryError && (
                  <p id="card-expiry-error" role="alert" className="mt-1.5 text-xs text-rose-600 dark:text-rose-400 font-semibold">
                    {expiryError}
                  </p>
                )}
              </div>
            </div>

            {/* Card Theme Swatches */}
            <div>
              <span className="block text-xs font-bold text-foreground mb-1.5">Card Theme</span>
              <div role="radiogroup" aria-label="Card color theme" className="grid grid-cols-4 gap-2">
                {SCHEME_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={colorScheme === opt.id}
                    onClick={() => setColorScheme(opt.id)}
                    className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl border text-[11px] font-semibold transition-all touch-target ${
                      colorScheme === opt.id
                        ? 'border-primary bg-primary/10 text-foreground shadow-sm'
                        : 'border-border bg-card text-muted-foreground hover:bg-secondary'
                    }`}
                  >
                    <span className={`w-3 h-3 rounded-full ${opt.swatch}`} aria-hidden="true" />
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Security Note */}
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-secondary/40 text-muted-foreground text-[11px]">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <span>Stored locally in your browser on this device. Never shared online.</span>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-border/50">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer touch-target"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#315446] hover:bg-[#264338] text-white text-xs font-bold shadow-md transition-all active:scale-95 cursor-pointer focus-visible:ring-2 focus-visible:ring-primary flex items-center gap-1.5 touch-target"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>Save Card to Wallet</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </dialog>
  );
}
