import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import TransactionsPage from '@/app/transactions/page';
import { FinanceProvider, useFinance } from '@/context/FinanceContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastProvider } from '@/context/ToastContext';
import { ConfirmationProvider } from '@/context/ConfirmationContext';
import { seedDemoStorage } from '../helpers/seedDemoStorage';

vi.mock('next/navigation', () => ({
  usePathname: () => '/transactions',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  useSearchParams: () => new URLSearchParams('type=expense'),
}));

function TransactionsPrivacyHelper() {
  const { togglePrivacyMode } = useFinance();
  return (
    <div>
      <button type="button" onClick={togglePrivacyMode}>
        Toggle Privacy
      </button>
      <TransactionsPage />
    </div>
  );
}

describe('Integration Test: TransactionsPage URL Query Filter & Privacy Shield', () => {
  beforeEach(() => {
    localStorage.clear();
    seedDemoStorage();
  });

  it('reads ?type=expense from URL search params and masks ledger amounts when Privacy Shield is active', async () => {
    render(
      <ThemeProvider>
        <ToastProvider>
          <ConfirmationProvider>
            <FinanceProvider>
              <TransactionsPrivacyHelper />
            </FinanceProvider>
          </ConfirmationProvider>
        </ToastProvider>
      </ThemeProvider>
    );

    // URL param ?type=expense should activate the Money Out radio filter
    const moneyOutRadio = screen.getByRole('radio', { name: /money out/i });
    expect(moneyOutRadio).toHaveAttribute('aria-checked', 'true');

    // Only Money Out items should be rendered (no Salary)
    expect(screen.queryByText(/monthly salary direct deposit/i)).not.toBeInTheDocument();
    expect(screen.getByText(/monthly condominium rent/i)).toBeInTheDocument();

    // Activate Privacy Shield -> masks ledger amounts
    fireEvent.click(screen.getByRole('button', { name: /toggle privacy/i }));
    await waitFor(() => {
      expect(screen.getAllByText(/₱••••••/).length).toBeGreaterThanOrEqual(2);
    });
  });
});
