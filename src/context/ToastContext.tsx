'use client';

import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { ToastItem } from '@/lib/types';
import { CheckCircle2, AlertCircle, Info, X, Undo2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ToastContextType {
  toasts: ToastItem[];
  showToast: (toast: Omit<ToastItem, 'id'>) => void;
  removeToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current as (HTMLDivElement & {
      showPopover?: () => void;
      hidePopover?: () => void;
    }) | null;
    if (!el || typeof el.showPopover !== 'function') return;

    try {
      if (toasts.length > 0) {
        if (el.matches?.(':popover-open')) {
          el.hidePopover?.();
        }
        el.showPopover();
      } else if (el.matches?.(':popover-open')) {
        el.hidePopover?.();
      }
    } catch {
      // Ignore environments without Popover API support
    }
  }, [toasts]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ title, description, type = 'info', duration = 5000, undoAction, undoLabel = 'Undo' }: Omit<ToastItem, 'id'>) => {
      const id = 'toast-' + Math.random().toString(36).substring(2, 9);
      const newToast: ToastItem = {
        id,
        title,
        description,
        type,
        duration,
        undoAction,
        undoLabel,
      };

      setToasts((prev) => [newToast, ...prev.slice(0, 3)]); // Keep max 4 toasts to avoid screen clutter

      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }
    },
    [removeToast]
  );

  return (
    <ToastContext.Provider value={{ toasts, showToast, removeToast }}>
      {children}
      {/* Toast Render Area - Top Layer safe & mobile-bounded */}
      <div
        ref={containerRef}
        popover="manual"
        aria-live="polite"
        aria-atomic="true"
        className={cn(
          'toast-popover fixed top-4 left-4 right-4 bottom-auto sm:top-6 sm:left-auto sm:right-6 sm:w-full sm:max-w-md z-[120] m-0 p-0 border-0 bg-transparent overflow-visible text-inherit flex-col gap-2.5 pointer-events-none',
          toasts.length > 0 ? 'flex' : 'hidden'
        )}
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={cn(
              'pointer-events-auto flex items-start gap-3.5 p-4 rounded-2xl border shadow-2xl transition-all animate-in slide-in-from-top-3 duration-200',
              toast.type === 'success' &&
                'bg-emerald-50/95 dark:bg-emerald-950/95 border-emerald-400 dark:border-emerald-700 text-emerald-950 dark:text-emerald-100 shadow-emerald-900/10',
              toast.type === 'error' &&
                'bg-rose-50/95 dark:bg-rose-950/95 border-rose-400 dark:border-rose-700 text-rose-950 dark:text-rose-100 shadow-rose-900/10',
              toast.type === 'info' &&
                'bg-card text-card-foreground border-border shadow-soft-card'
            )}
          >
            <div className="shrink-0 mt-0.5">
              {toast.type === 'success' && (
                <div className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-sm">
                  <CheckCircle2 className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                </div>
              )}
              {toast.type === 'error' && (
                <div className="w-7 h-7 rounded-full bg-rose-600 text-white flex items-center justify-center shadow-sm">
                  <AlertCircle className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                </div>
              )}
              {toast.type === 'info' && (
                <div className="w-7 h-7 rounded-full bg-sky-600 text-white flex items-center justify-center shadow-sm">
                  <Info className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0 pt-0.5">
              <p className="text-sm font-bold tracking-tight">{toast.title}</p>
              {toast.description && (
                <p className="text-xs opacity-90 mt-0.5 leading-relaxed">{toast.description}</p>
              )}
            </div>

            {toast.undoAction && (
              <button
                type="button"
                onClick={() => {
                  toast.undoAction?.();
                  removeToast(toast.id);
                }}
                className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary/15 hover:bg-primary/25 text-primary text-xs font-bold focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 transition-colors touch-target self-center"
                aria-label={`Undo ${toast.title}`}
              >
                <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{toast.undoLabel}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              className="shrink-0 p-1.5 rounded-lg opacity-70 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-primary transition-opacity"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
