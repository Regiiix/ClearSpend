'use client';

import React, { useState, memo } from 'react';
import { useFinance } from '@/context/FinanceContext';
import { useToast } from '@/context/ToastContext';
import { useConfirmation } from '@/context/ConfirmationContext';
import { WalletCard } from '@/lib/types';
import { Plus, Wifi, Copy, Check, Trash2 } from 'lucide-react';
import { isOffensiveTerm } from '@/lib/validation';

const CARD_SCHEME_CLASSES: Record<NonNullable<WalletCard['colorScheme']>, string> = {
  sage: 'bg-[#E8EFEA]/95 dark:bg-[#25332C]/95 text-[#1B2321] dark:text-white border-white/60 dark:border-white/20',
  emerald: 'bg-gradient-to-br from-[#247040] via-[#315446] to-[#1C3129] text-white border-white/20',
  dark: 'bg-gradient-to-br from-[#222624] via-[#1B2321] to-[#131715] text-white border-white/15',
  amber: 'bg-gradient-to-br from-[#997637] via-[#7C5D28] to-[#4F3B19] text-white border-white/20',
};

export const WalletCardsWidget = memo(function WalletCardsWidget() {
  const {
    openAddCardModal,
    cards,
    userProfile,
    setActiveCard,
    deleteCard,
    isPrivacyMode,
  } = useFinance();

  const { showToast } = useToast();
  const { confirmAction } = useConfirmation();

  const [copiedId, setCopiedId] = useState<string | null>(null);

  const primaryCard = cards[0];

  const secondaryCard = cards[1];
  const tertiaryCard = cards[2];

  const maskCardNumber = (num: string) => {
    if (!isPrivacyMode) return num;
    const clean = num.replace(/\D/g, '');
    const last4 = clean.slice(-4) || '1234';
    return `•••• •••• •••• ${last4}`;
  };

  const getSafeName = (name?: string) => {
    if (!name || isOffensiveTerm(name)) {
      return userProfile.name ? userProfile.name.toUpperCase() : 'CLEARSPEND USER';
    }
    return name.toUpperCase();
  };

  const handleCopyCard = async (card: WalletCard) => {
    try {
      const cleanDigits = card.cardNumber.replace(/\s/g, '');
      await navigator.clipboard.writeText(cleanDigits);
      setCopiedId(card.id || 'primary');
      setTimeout(() => setCopiedId(null), 2500);

      const last4 = cleanDigits.slice(-4);
      showToast({
        title: 'Card Number Copied!',
        description: `Copied ${card.cardType || 'Card'} ending in •••• ${last4} to clipboard.`,
        type: 'success',
        duration: 3500,
      });
    } catch {
      showToast({
        title: 'Clipboard Access Restricted',
        description: 'Unable to auto-copy. Please copy card number manually.',
        type: 'error',
      });
    }
  };

  const handleSwitchCard = (card: WalletCard) => {
    if (!card.id) return;
    setActiveCard(card.id);
    const last4 = card.cardNumber.replace(/\D/g, '').slice(-4);
    showToast({
      title: 'Active Card Switched',
      description: `${card.cardType || 'Card'} ending in •••• ${last4} is now your primary card.`,
      type: 'success',
      duration: 3500,
    });
  };

  const handleDeleteCard = (card: WalletCard) => {
    if (!card.id) return;
    const last4 = card.cardNumber.replace(/\D/g, '').slice(-4);

    confirmAction({
      title: 'Remove Card from Wallet?',
      description: `Are you sure you want to remove ${card.cardType || 'Card'} ending in •••• ${last4} (${card.name})? You can restore it immediately using Undo.`,
      confirmLabel: 'Remove Card',
      cancelLabel: 'Keep Card',
      isDestructive: true,
      onConfirm: () => {
        deleteCard(card.id);
      },
    });
  };

  if (!primaryCard) {
    return (
      <article className="p-6 sm:p-7 rounded-3xl bg-card shadow-soft-card border border-black/5 dark:border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-foreground tracking-tight">
              Digital Wallet Cards
            </h2>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-secondary text-muted-foreground tabular-nums">
              0 Cards
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-1.5">
            No saved wallet cards yet. Add a card to store quick-copy card details locally.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddCardModal}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#315446] hover:bg-[#264338] text-white text-xs font-bold shadow-md transition-all active:scale-95 touch-target focus-visible:ring-2 focus-visible:ring-primary cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
          <span>Add New Card</span>
        </button>
      </article>
    );
  }

  const primaryScheme = primaryCard.colorScheme || 'sage';
  const primaryCardClasses = CARD_SCHEME_CLASSES[primaryScheme] || CARD_SCHEME_CLASSES.sage;
  const isLightSageCard = primaryScheme === 'sage';

  return (
    <article className="p-6 sm:p-7 rounded-3xl bg-card shadow-soft-card border border-black/5 dark:border-white/5 flex flex-col md:flex-row items-center justify-between gap-6 overflow-hidden">
      {/* Left Info Column */}
      <div className="flex-1 max-w-sm">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-bold text-foreground tracking-tight">
            Digital Wallet Cards
          </h2>
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#315446]/10 text-[#315446] dark:text-[#7A9A8B] tabular-nums">
            {cards.length} Card{cards.length !== 1 ? 's' : ''}
          </span>
        </div>
        <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
          Manage stored payment methods, copy active card numbers, and switch primary cards in your wallet.
        </p>

        <div className="flex items-center gap-2.5 mt-5 flex-wrap">
          <button
            type="button"
            onClick={openAddCardModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#315446] hover:bg-[#264338] text-white text-xs font-bold shadow-md transition-all active:scale-95 touch-target focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
            <span>Add New Card</span>
          </button>

          <button
            type="button"
            onClick={() => handleCopyCard(primaryCard)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-secondary hover:bg-secondary/80 text-foreground text-xs font-semibold transition-colors cursor-pointer touch-target"
            title="Copy primary card number"
          >
            {copiedId ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 stroke-[2.5]" aria-hidden="true" />
                <span className="text-emerald-700 dark:text-emerald-300 font-bold">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy No.</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Right 3D Angled Stacked Cards Visualization */}
      <div
        className="relative w-full sm:w-72 h-44 shrink-0 flex items-center justify-center select-none scale-90 sm:scale-100 origin-center"
        aria-label="3D Stacked Digital Wallet Cards"
      >
        {/* Card 3 */}
        {tertiaryCard && (
          <button
            type="button"
            onClick={() => handleSwitchCard(tertiaryCard)}
            title="Click to switch this card to the front"
            className="absolute w-56 h-32 rounded-2xl bg-[#1B2321] text-white p-3.5 shadow-xl border border-white/10 text-left transition-transform duration-200 hover:scale-105 cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary"
            style={{
              transform: 'rotate(-14deg) translateY(24px) translateX(6px) skewX(4deg)',
            }}
          >
            <div className="flex justify-between items-center text-[10px] text-white/60">
              <span>{tertiaryCard.cardType || 'Debit Card'}</span>
              <div className="flex -space-x-1" aria-hidden="true">
                <span className="w-3.5 h-3.5 rounded-full bg-rose-500 opacity-90 inline-block" />
                <span className="w-3.5 h-3.5 rounded-full bg-amber-400 opacity-90 inline-block" />
              </div>
            </div>
            <p className="font-mono text-[11px] tracking-widest text-white/90 mt-5">
              {maskCardNumber(tertiaryCard.cardNumber)}
            </p>
          </button>
        )}

        {/* Card 2 */}
        {secondaryCard && (
          <button
            type="button"
            onClick={() => handleSwitchCard(secondaryCard)}
            title="Click to switch this card to the front"
            className="absolute w-56 h-32 rounded-2xl bg-[#3D6657] text-white p-3.5 shadow-xl border border-white/15 text-left transition-transform duration-200 hover:scale-105 cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary"
            style={{
              transform: 'rotate(-7deg) translateY(12px) translateX(0px) skewX(2deg)',
            }}
          >
            <div className="flex justify-between items-center text-[10px] text-white/70">
              <span>{secondaryCard.cardType || 'Platinum Card'}</span>
              <Wifi className="w-3 h-3 text-white/70 rotate-90" aria-hidden="true" />
            </div>
            <p className="font-mono text-[11px] tracking-widest text-white/90 mt-5">
              {maskCardNumber(secondaryCard.cardNumber)}
            </p>
          </button>
        )}

        {/* Card 1 (Top Active Card — button wrapper + sibling delete button, never nested) */}
        <div className="relative w-56 h-32">
          <button
            type="button"
            onClick={() => handleCopyCard(primaryCard)}
            className={`group w-full h-full rounded-2xl backdrop-blur-md p-3.5 shadow-2xl border text-left transition-all duration-300 hover:shadow-primary/10 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${primaryCardClasses}`}
            title="Click to copy card number"
            aria-label={`Copy ${primaryCard.cardType || 'primary'} digits`}
          >
            <div
              className={`flex justify-between items-center text-[9px] font-semibold pr-7 ${
                isLightSageCard ? 'text-[#315446] dark:text-[#9DC1B1]' : 'text-white/80'
              }`}
            >
              <span>{primaryCard.cardType || 'Master Card'}</span>
              <div className="flex items-center gap-1.5">
                {copiedId ? (
                  <span className="bg-emerald-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5 animate-in fade-in zoom-in-75 duration-150">
                    <Check className="w-2.5 h-2.5" aria-hidden="true" /> Copied
                  </span>
                ) : (
                  <div className="w-4 h-3 rounded bg-amber-400/80 border border-amber-600/40" aria-hidden="true" />
                )}
              </div>
            </div>
            <p
              className={`text-[9px] uppercase tracking-wider mt-1 truncate max-w-[180px] ${
                isLightSageCard ? 'text-muted-foreground' : 'text-white/70'
              }`}
            >
              {getSafeName(primaryCard.name)}
            </p>
            <p
              className={`font-mono text-[11px] font-bold tracking-widest mt-2 transition-colors ${
                isLightSageCard ? 'text-foreground group-hover:text-primary' : 'text-white'
              }`}
            >
              {maskCardNumber(primaryCard.cardNumber)}
            </p>
            <div
              className={`flex justify-between items-end mt-2 text-[8px] ${
                isLightSageCard ? 'text-muted-foreground' : 'text-white/70'
              }`}
            >
              <span>VALID THRU {primaryCard.expiryDate || '08/29'}</span>
              <Wifi className="w-3 h-3 opacity-80 rotate-90" aria-hidden="true" />
            </div>
          </button>

          {cards.length > 1 && (
            <button
              type="button"
              onClick={() => handleDeleteCard(primaryCard)}
              className={`absolute top-1.5 right-1.5 p-2 rounded-lg transition-colors touch-target flex items-center justify-center focus-visible:ring-2 focus-visible:ring-rose-500 ${
                isLightSageCard
                  ? 'text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                  : 'text-white/70 hover:text-white hover:bg-white/15'
              }`}
              title="Remove card from wallet"
              aria-label="Remove card"
            >
              <Trash2 className="w-3.5 h-3.5 stroke-[2.2]" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
});
