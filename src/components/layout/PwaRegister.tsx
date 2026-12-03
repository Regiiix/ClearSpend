'use client';

import { useEffect } from 'react';

export function PwaRegister() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    let cancelled = false;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    let idleId: number | undefined;

    const registerSw = () => {
      if (cancelled) return;
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Ignore service worker registration errors in unsupported/dev environments
      });
    };

    const scheduleRegister = () => {
      if (typeof window.requestIdleCallback === 'function') {
        idleId = window.requestIdleCallback(registerSw, { timeout: 2500 });
      } else {
        timeoutId = setTimeout(registerSw, 1000);
      }
    };

    if (document.readyState === 'complete') {
      scheduleRegister();
    } else {
      window.addEventListener('load', scheduleRegister, { once: true });
    }

    return () => {
      cancelled = true;
      window.removeEventListener('load', scheduleRegister);
      if (idleId !== undefined && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId);
      }
      if (timeoutId !== undefined) {
        clearTimeout(timeoutId);
      }
    };
  }, []);

  return null;
}
