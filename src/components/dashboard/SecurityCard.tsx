'use client';

import React, { memo } from 'react';
import { useFinance } from '@/context/FinanceContext';
import { Fingerprint, ShieldCheck, Eye, EyeOff, Lock } from 'lucide-react';

export const SecurityCard = memo(function SecurityCard() {
  const { openSecurityModal, isPrivacyMode, togglePrivacyMode, securityPin, lockApp } = useFinance();

  return (
    <article className="p-6 rounded-3xl bg-card shadow-soft-card border border-black/5 dark:border-white/5 flex flex-col items-center justify-between text-center h-full">
      <div className="flex flex-col items-center w-full">
        {/* Biometric Fingerprint Icon */}
        <div className="relative mb-3">
          <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center text-[#3D6657] dark:text-[#7A9A8B] shadow-inner">
            <Fingerprint className="w-9 h-9 stroke-[1.75]" aria-hidden="true" />
          </div>
          {securityPin && (
            <span
              className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-[#315446] text-white flex items-center justify-center shadow-md ring-2 ring-card"
              title="PIN passcode active"
            >
              <Lock className="w-3 h-3 stroke-[2.5]" aria-hidden="true" />
            </span>
          )}
        </div>

        <h2 className="text-base font-bold text-foreground">Keep you safe!</h2>

        <p className="text-xs text-muted-foreground mt-1 max-w-[190px]">
          Update your security passcode and privacy preferences
        </p>

        {/* Live Security Status Badge */}
        <div className="mt-3 flex items-center justify-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={togglePrivacyMode}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold transition-all hover:scale-105 active:scale-95 cursor-pointer touch-target ${
              isPrivacyMode
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700'
                : 'bg-secondary/70 text-muted-foreground hover:bg-secondary'
            }`}
            title="Click to toggle Privacy Shield (masks balances)"
          >
            {isPrivacyMode ? (
              <EyeOff className="w-3 h-3 stroke-[2.5]" aria-hidden="true" />
            ) : (
              <Eye className="w-3 h-3 stroke-[2.5]" aria-hidden="true" />
            )}
            <span>{isPrivacyMode ? 'Privacy Shield ON' : 'Privacy Shield OFF'}</span>
          </button>
        </div>
      </div>

      <div className="w-full pt-4 space-y-2">
        <button
          type="button"
          onClick={openSecurityModal}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#315446] hover:bg-[#264338] text-white text-xs font-bold shadow-sm transition-all active:scale-95 touch-target focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
        >
          <ShieldCheck className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
          <span>Update Your Security</span>
        </button>

        {securityPin && (
          <button
            type="button"
            onClick={lockApp}
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-border bg-secondary/50 hover:bg-secondary text-foreground text-xs font-semibold transition-colors touch-target focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Lock App</span>
          </button>
        )}
      </div>
    </article>
  );
});
