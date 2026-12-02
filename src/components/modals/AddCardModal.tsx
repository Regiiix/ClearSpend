'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useFinance } from '@/context/FinanceContext';
import { useToast } from '@/context/ToastContext';
import { CreditCard, User, X, AlertCircle, CheckCircle2, Wifi, ShieldCheck, AlertTriangle } from 'lucide-react';
import { validateCardholderName, validateCardNumber, isOffensiveTerm } from '@/lib/validation';

export function AddCardModal() {
  const { isAddCardModalOpen, openAddCardModal, closeAddCardModal, addCard, userProfile } = useFinance();
  const { showToast } = useToast();

  const [cardName, setCardName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardType, setCardType] = useState('Master Card');
  
  // Validation errors
  const [nameError, setNameError] = useState<string | null>(null);
  const [numberError, setNumberError] = useState<string | null>(null);
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);

  const nameInputRef = useRef<HTMLInputElement>(null);
  const numberInputRef = useRef<HTMLInputElement>(null);

  // Pre-fill name with user profile name or reset on open
  useEffect(() => {
    if (isAddCardModalOpen) {
      setCardName(userProfile.name ? userProfile.name.toUpperCase() : 'JEFFREY MONGAYA');
      setCardNumber('');
      setCardType('Master Card');
      setNameError(null);
      setNumberError(null);
      setHasAttemptedSubmit(false);
      setTimeout(() => numberInputRef.current?.focus(), 100);
    }
  }, [isAddCardModalOpen, userProfile.name]);

  // Support hash trigger #add-card
  useEffect(() => {
    const handleHash = () => {
      if (typeof window !== 'undefined' && window.location.hash === '#add-card') {
        openAddCardModal();
      }
    };
    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, [openAddCardModal]);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isAddCardModalOpen) {
        closeAddCardModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAddCardModalOpen, closeAddCardModal]);

  if (!isAddCardModalOpen) return null;

  // Format card number with spaces every 4 digits: "XXXX XXXX XXXX XXXX"
  const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value.replace(/\D/g, '').slice(0, 16);
    const formatted = rawVal.replace(/(\d{4})(?=\d)/g, '$1 ');
    setCardNumber(formatted);

    // Auto-detect card brand based on starting digit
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
      validateNumber(rawVal);
    }
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setCardName(val);
    if (hasAttemptedSubmit) {
      validateName(val);
    }
  };

  const validateName = (name: string): boolean => {
    const res = validateCardholderName(name);
    if (!res.isValid) {
      setNameError(res.error || 'Invalid cardholder name.');
      return false;
    }
    setNameError(null);
    return true;
  };

  const validateNumber = (num: string): boolean => {
    const res = validateCardNumber(num);
    if (!res.isValid) {
      setNumberError(res.error || 'Invalid card number.');
      return false;
    }
    setNumberError(null);
    return true;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setHasAttemptedSubmit(true);

    const nameResult = validateCardholderName(cardName);
    const numResult = validateCardNumber(cardNumber);

    if (!nameResult.isValid || !numResult.isValid) {
      setNameError(nameResult.error || null);
      setNumberError(numResult.error || null);

      showToast({
        title: !numResult.isValid ? 'Invalid Card Number' : 'Invalid Cardholder Name',
        description: !numResult.isValid
          ? (numResult.error || 'Please enter a valid card number.')
          : (nameResult.error || 'Please enter a valid cardholder name.'),
        type: 'error',
        duration: 4000,
      });

      if (!numResult.isValid) {
        numberInputRef.current?.focus();
      } else {
        nameInputRef.current?.focus();
      }
      return;
    }

    // Success: Add card to context
    const cleanDigits = cardNumber.replace(/\D/g, '');
    const added = addCard({
      name: cardName.trim().toUpperCase(),
      cardNumber: cardNumber.trim(),
      cardType: cardType,
      expiryDate: '08/29',
      colorScheme: 'sage',
    });

    if (added !== false) {
      showToast({
        title: 'Card Added Successfully',
        description: `${cardType} ending in •••• ${cleanDigits.slice(-4)} was stored to your digital wallet.`,
        type: 'success',
        duration: 3500,
      });
    }

    closeAddCardModal();
  };

  // Live preview formatting
  const displayCardNumber = cardNumber.padEnd(19, '•');
  const isOffensive = isOffensiveTerm(cardName);
  const displayHolderName = isOffensive
    ? 'INVALID NAME'
    : cardName.trim()
    ? cardName.toUpperCase()
    : 'CARDHOLDER NAME';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-card-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeAddCardModal();
      }}
    >
      <div className="relative w-full max-w-md bg-card rounded-3xl border border-black/10 dark:border-white/10 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between p-6 pb-4 border-b border-border/50">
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
            onClick={closeAddCardModal}
            className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Live Interactive Card Preview */}
        <div className="px-6 pt-5 pb-2">
          <div className="w-full h-44 rounded-2xl bg-linear-to-br from-[#264638] via-[#315446] to-[#1B2321] text-white p-5 shadow-xl relative overflow-hidden select-none border border-white/15">
            {/* Background Decorative Rings */}
            <div className="absolute -right-8 -bottom-8 w-40 h-40 rounded-full bg-white/5 pointer-events-none" />
            <div className="absolute right-12 -top-12 w-32 h-32 rounded-full bg-emerald-400/10 pointer-events-none" />

            <div className="flex justify-between items-center text-xs text-white/80">
              <span className="font-bold tracking-wide text-xs">{cardType}</span>
              <div className="flex items-center gap-2">
                <Wifi className="w-4 h-4 text-white/70 rotate-90" aria-hidden="true" />
                <div className="flex -space-x-1">
                  <span className="w-3.5 h-3.5 rounded-full bg-amber-400 opacity-90 inline-block" />
                  <span className="w-3.5 h-3.5 rounded-full bg-rose-500 opacity-90 inline-block" />
                </div>
              </div>
            </div>

            {/* Gold EMV Chip */}
            <div className="w-9 h-7 rounded-md bg-linear-to-tr from-amber-400 to-yellow-200 border border-amber-600/40 shadow-xs mt-3 flex items-center justify-center">
              <div className="w-6 h-4 border border-amber-700/30 rounded-xs" />
            </div>

            {/* Card Number */}
            <p className="font-mono text-base font-bold tracking-widest text-white/95 mt-3 drop-shadow-xs">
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
                <span className="font-mono font-bold text-white">08/29</span>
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
                className={`w-full pl-10 pr-4 py-2.5 rounded-2xl bg-secondary/50 border text-foreground placeholder:text-muted-foreground text-sm font-mono tracking-wider focus:outline-none transition-colors ${
                  numberError
                    ? 'border-rose-500 ring-2 ring-rose-500/20'
                    : 'border-border/70 focus:border-[#315446] focus:ring-2 focus:ring-[#315446]/20'
                }`}
                aria-invalid={!!numberError}
                aria-describedby={numberError ? 'card-number-error' : undefined}
              />
            </div>
            {numberError && (
              <p id="card-number-error" className="mt-1.5 flex items-center gap-1.5 text-xs text-rose-600 font-semibold animate-in fade-in">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{numberError}</span>
              </p>
            )}
          </div>

          {/* Cardholder Name Input */}
          <div>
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
                className={`w-full pl-10 pr-4 py-2.5 rounded-2xl bg-secondary/50 border text-foreground placeholder:text-muted-foreground text-sm font-medium focus:outline-none transition-colors uppercase ${
                  nameError
                    ? 'border-rose-500 ring-2 ring-rose-500/20'
                    : 'border-border/70 focus:border-[#315446] focus:ring-2 focus:ring-[#315446]/20'
                }`}
                aria-invalid={!!nameError}
                aria-describedby={nameError ? 'card-name-error' : undefined}
              />
            </div>
            {nameError && (
              <p id="card-name-error" className="mt-1.5 flex items-center gap-1.5 text-xs text-rose-600 font-semibold animate-in fade-in">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{nameError}</span>
              </p>
            )}
          </div>

          {/* Security Note */}
          <div className="flex items-center gap-2 p-2.5 rounded-xl bg-secondary/40 text-muted-foreground text-[11px]">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <span>Cards are stored locally and encrypted on your device. Never shared online.</span>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-border/50">
            <button
              type="button"
              onClick={closeAddCardModal}
              className="px-4 py-2 rounded-xl text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#315446] hover:bg-[#264338] text-white text-xs font-bold shadow-md transition-all active:scale-95 cursor-pointer focus-visible:ring-2 focus-visible:ring-primary flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>Save Card to Wallet</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
