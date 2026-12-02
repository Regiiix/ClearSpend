'use client';

import React, { createContext, useContext, useState, useRef, useEffect, useCallback } from 'react';
import { AlertTriangle, AlertCircle, X, Check } from 'lucide-react';

export interface ConfirmationOptions {
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isDestructive?: boolean;
  onConfirm: () => void;
  onCancel?: () => void;
}

interface ConfirmationContextType {
  confirmAction: (options: ConfirmationOptions) => void;
  closeConfirmation: () => void;
}

const ConfirmationContext = createContext<ConfirmationContextType | undefined>(undefined);

export function ConfirmationProvider({ children }: { children: React.ReactNode }) {
  const [activeOptions, setActiveOptions] = useState<ConfirmationOptions | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);

  const closeConfirmation = useCallback(() => {
    if (activeOptions?.onCancel) {
      activeOptions.onCancel();
    }
    setActiveOptions(null);
    if (dialogRef.current?.open) {
      dialogRef.current.close();
    }
  }, [activeOptions]);

  const confirmAction = useCallback((options: ConfirmationOptions) => {
    setActiveOptions(options);
  }, []);

  useEffect(() => {
    if (activeOptions && dialogRef.current) {
      if (!dialogRef.current.open) {
        dialogRef.current.showModal();
      }
      // Focus safe action (Cancel) by default as mandated by accessibility guidelines
      setTimeout(() => {
        cancelButtonRef.current?.focus();
      }, 50);
    }
  }, [activeOptions]);

  const handleConfirm = () => {
    if (activeOptions?.onConfirm) {
      activeOptions.onConfirm();
    }
    setActiveOptions(null);
    if (dialogRef.current?.open) {
      dialogRef.current.close();
    }
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (e.target === dialogRef.current) {
      closeConfirmation();
    }
  };

  return (
    <ConfirmationContext.Provider value={{ confirmAction, closeConfirmation }}>
      {children}

      {/* Accessible Native Confirmation Dialog Modal */}
      <dialog
        ref={dialogRef}
        onCancel={(e) => {
          e.preventDefault();
          closeConfirmation();
        }}
        onClick={handleBackdropClick}
        aria-labelledby="confirmation-dialog-title"
        aria-describedby="confirmation-dialog-desc"
        className="fixed inset-0 m-auto z-50 w-[calc(100%-1.5rem)] sm:w-full sm:max-w-md p-0 bg-transparent rounded-3xl shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm open:flex flex-col overflow-hidden"
      >
        {activeOptions && (
          <div className="w-full bg-card text-card-foreground border border-border rounded-3xl shadow-2xl p-6 flex flex-col gap-4 animate-in fade-in zoom-in-95 duration-150">
            {/* Header Icon + Title */}
            <div className="flex items-start gap-3.5">
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                  activeOptions.isDestructive
                    ? 'bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400'
                    : 'bg-[#315446]/10 text-[#315446] dark:text-[#7A9A8B]'
                }`}
              >
                {activeOptions.isDestructive ? (
                  <AlertTriangle className="w-5 h-5 stroke-[2.25]" aria-hidden="true" />
                ) : (
                  <AlertCircle className="w-5 h-5 stroke-[2.25]" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0">
                <h2 id="confirmation-dialog-title" className="text-base font-bold text-foreground">
                  {activeOptions.title}
                </h2>
                <p id="confirmation-dialog-desc" className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  {activeOptions.description}
                </p>
              </div>
            </div>

            {/* Actions: Cancel (autofocus) & Confirm */}
            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border mt-1">
              <button
                ref={cancelButtonRef}
                type="button"
                onClick={closeConfirmation}
                className="px-4 py-2.5 rounded-xl border border-border bg-card hover:bg-secondary text-foreground text-xs font-semibold shadow-sm transition-colors touch-target focus-visible:ring-2 focus-visible:ring-primary"
              >
                {activeOptions.cancelLabel || 'Cancel'}
              </button>

              <button
                type="button"
                onClick={handleConfirm}
                className={`px-5 py-2.5 rounded-xl text-xs font-bold shadow-md transition-all active:scale-95 touch-target focus-visible:ring-2 ${
                  activeOptions.isDestructive
                    ? 'bg-[#B83838] hover:bg-[#9E2E2E] text-white focus-visible:ring-rose-500'
                    : 'bg-[#315446] hover:bg-[#264338] text-white focus-visible:ring-primary'
                }`}
              >
                {activeOptions.confirmLabel || (activeOptions.isDestructive ? 'Delete' : 'Confirm')}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </ConfirmationContext.Provider>
  );
}

export function useConfirmation() {
  const context = useContext(ConfirmationContext);
  if (!context) {
    throw new Error('useConfirmation must be used within a ConfirmationProvider');
  }
  return context;
}
