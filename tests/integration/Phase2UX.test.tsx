import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { FinanceProvider, useFinance } from '@/context/FinanceContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastProvider } from '@/context/ToastContext';
import { ConfirmationProvider } from '@/context/ConfirmationContext';
import { OnboardingModal } from '@/components/modals/OnboardingModal';
import TransactionsPage from '@/app/transactions/page';
import BudgetPage from '@/app/budget/page';
import SavingsPage from '@/app/savings/page';
import SettingsPage from '@/app/settings/page';
import { getLocalTodayISO } from '@/lib/utils';
import { seedDemoStorage } from '../helpers/seedDemoStorage';

function Wrapper({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <ConfirmationProvider>
          <FinanceProvider>{children}</FinanceProvider>
        </ConfirmationProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

describe('Phase 2 UX & Decluttered Workflows Integration Tests', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('TransactionsPage groups entries by day, hides checkboxes until Select mode, and tucks CSV into overflow menu', async () => {
    seedDemoStorage();
    const existing = JSON.parse(localStorage.getItem('budget_app_transactions_v2') || '[]');
    existing.unshift({
      id: 'tx-today-sample',
      type: 'expense',
      amount: 120,
      category: 'Groceries',
      date: getLocalTodayISO(),
      note: 'Today coffee run',
      accountId: 'acc-cash',
    });
    localStorage.setItem('budget_app_transactions_v2', JSON.stringify(existing));

    render(
      <Wrapper>
        <TransactionsPage />
      </Wrapper>
    );

    // Day-group header for today's sample transactions should render
    expect(screen.getByRole('heading', { name: /^today$/i })).toBeInTheDocument();

    // Checkboxes are hidden until Select mode is activated
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^select$/i }));
    expect(screen.getAllByRole('checkbox').length).toBeGreaterThan(1);

    // Turning Select mode off hides checkboxes again
    fireEvent.click(screen.getByRole('button', { name: /^done$/i }));
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();

    // CSV actions live inside More menu
    expect(screen.queryByRole('menuitem', { name: /import csv/i })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /more ledger actions/i }));
    expect(screen.getByRole('menuitem', { name: /import csv/i })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /export csv/i })).toBeInTheDocument();

    // Advanced Filters toggle expands and updates badge count
    const filtersBtn = screen.getByRole('button', { name: /^filters$/i });
    expect(filtersBtn).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(filtersBtn);
    expect(filtersBtn).toHaveAttribute('aria-expanded', 'true');

    fireEvent.change(screen.getByLabelText(/^category$/i), { target: { value: 'Groceries' } });
    expect(screen.getByRole('button', { name: /filters \(1\)/i })).toBeInTheDocument();
  });

  it('BudgetPage switches cleanly to Recurring Bills and supports pausing and resuming a rule', async () => {
    seedDemoStorage();
    render(
      <Wrapper>
        <BudgetPage />
      </Wrapper>
    );

    expect(screen.getByRole('heading', { name: /category limits/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /recurring bills/i }));

    expect(screen.getByText(/monthly fixed bills/i)).toBeInTheDocument();
    const pauseBtn = screen.getByRole('button', { name: /^pause monthly salary$/i });
    fireEvent.click(pauseBtn);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /^resume monthly salary$/i })).toBeInTheDocument();
      expect(screen.getByText('Paused')).toBeInTheDocument();
    });
  });

  it('SavingsPage provides 1-tap deposit presets and disables custom buttons until an amount is entered', async () => {
    seedDemoStorage();
    render(
      <Wrapper>
        <SavingsPage />
      </Wrapper>
    );

    const depositBtn = screen.getAllByRole('button', { name: /^deposit to /i })[0];
    expect(depositBtn).toBeDisabled();

    const quickPreset = screen.getAllByRole('button', { name: /^quick deposit 500 to /i })[0];
    fireEvent.click(quickPreset);

    await waitFor(() => {
      expect(screen.getByText(/savings deposit recorded/i)).toBeInTheDocument();
    });
  });

  it('OnboardingModal creates Cash Wallet and Main Bank Account when optional starting balances are entered', async () => {
    function OnboardingBalanceHarness() {
      const { accounts, netBalance } = useFinance();
      return (
        <div>
          <span data-testid="acc-len">{accounts.length}</span>
          <span data-testid="net-bal">{netBalance}</span>
          <OnboardingModal />
        </div>
      );
    }

    render(
      <Wrapper>
        <OnboardingBalanceHarness />
      </Wrapper>
    );

    await screen.findByRole('heading', { name: /welcome to clearspend/i });
    fireEvent.click(screen.getByRole('radio', { name: /start fresh/i }));
    fireEvent.change(screen.getByLabelText(/cash on hand/i), { target: { value: '2500' } });
    fireEvent.change(screen.getByLabelText(/bank balance/i), { target: { value: '15000' } });
    fireEvent.click(screen.getByRole('button', { name: /get started/i }));

    await waitFor(() => {
      expect(screen.getByTestId('acc-len').textContent).toBe('2');
      expect(Number(screen.getByTestId('net-bal').textContent)).toBe(17500);
    });
  });

  it('SettingsPage navigates cleanly across all 4 tabs', () => {
    seedDemoStorage();
    render(
      <Wrapper>
        <SettingsPage />
      </Wrapper>
    );

    expect(screen.getByRole('heading', { name: /user profile customization/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /categories/i }));
    expect(screen.getByRole('heading', { name: /custom categories/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /security & privacy/i }));
    expect(screen.getByRole('heading', { name: /privacy shield/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /app pin & lock/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /backup & data/i }));
    expect(screen.getByRole('heading', { name: /data management & portability/i })).toBeInTheDocument();
  });
});
