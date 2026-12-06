import React from 'react';
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { FinanceProvider, useFinance } from '@/context/FinanceContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastProvider } from '@/context/ToastContext';
import { ConfirmationProvider } from '@/context/ConfirmationContext';
import { TransactionModal } from '@/components/transactions/TransactionModal';
import { AccountsWidget } from '@/components/dashboard/AccountsWidget';
import SavingsPage from '@/app/savings/page';
import BudgetPage from '@/app/budget/page';
import DashboardPage from '@/app/page';
import { getLocalTodayISO } from '@/lib/utils';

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

describe('Phase 3 Daily Driver Features', () => {
  beforeAll(() => {
    global.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  });

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('supports inline math in TransactionModal and pinning/running 1-tap Quick Templates', async () => {
    localStorage.setItem(
      'budget_app_accounts_v1',
      JSON.stringify([{ id: 'acc-cash', name: 'Cash Wallet', type: 'cash', openingBalance: 1000 }])
    );
    localStorage.setItem('budget_app_onboarded_v1', 'true');

    function QuickTemplateHarness() {
      const { transactions, quickTemplates, accountBalances, openAddModal } = useFinance();
      return (
        <div>
          <span data-testid="tx-count">{transactions.length}</span>
          <span data-testid="tpl-count">{quickTemplates.length}</span>
          <span data-testid="cash-bal">{accountBalances['acc-cash']}</span>
          <button type="button" onClick={() => openAddModal('expense')}>
            Open New Expense
          </button>
          <TransactionModal />
          <DashboardPage />
        </div>
      );
    }

    render(
      <Wrapper>
        <QuickTemplateHarness />
      </Wrapper>
    );

    fireEvent.click(screen.getByRole('button', { name: /open new expense/i }));
    const amountInput = await screen.findByLabelText(/amount \(php\)/i);
    fireEvent.change(amountInput, { target: { value: '120+80' } });

    expect(screen.getByText(/= ₱200\.00/)).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText(/pin as 1-tap quick template/i));
    fireEvent.change(screen.getByLabelText(/quick template name/i), {
      target: { value: 'Daily Lunch' },
    });
    fireEvent.click(screen.getByRole('button', { name: /save record/i }));

    await waitFor(() => {
      expect(screen.getByTestId('tx-count').textContent).toBe('1');
      expect(screen.getByTestId('tpl-count').textContent).toBe('1');
      expect(screen.getByTestId('cash-bal').textContent).toBe('800');
    });

    // Run 1-tap quick template directly from DashboardPage
    const tplBtn = await screen.findByRole('button', { name: /^daily lunch/i }, { timeout: 4000 });
    fireEvent.click(tplBtn);

    await waitFor(() => {
      expect(screen.getByTestId('tx-count').textContent).toBe('2');
      expect(screen.getByTestId('cash-bal').textContent).toBe('600');
    });
  }, 20000);

  it('reconciles actual account balance via AccountsWidget and supports Undo', async () => {
    localStorage.setItem(
      'budget_app_accounts_v1',
      JSON.stringify([{ id: 'acc-cash', name: 'Cash Wallet', type: 'cash', openingBalance: 1000 }])
    );
    localStorage.setItem('budget_app_onboarded_v1', 'true');

    function ReconcileHarness() {
      const { accountBalances, transactions } = useFinance();
      return (
        <div>
          <span data-testid="reconcile-bal">{accountBalances['acc-cash']}</span>
          <span data-testid="reconcile-tx">{transactions.length}</span>
          <AccountsWidget />
        </div>
      );
    }

    render(
      <Wrapper>
        <ReconcileHarness />
      </Wrapper>
    );

    const adjustBtn = await screen.findByRole('button', { name: /adjust balance for cash wallet/i });
    fireEvent.click(adjustBtn);

    const actualInput = await screen.findByLabelText(/actual balance/i, {}, { timeout: 8000 });
    fireEvent.change(actualInput, { target: { value: '850' } });
    expect(screen.getByText(/Other Expense/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /apply adjustment/i }));

    await waitFor(() => {
      expect(screen.getByTestId('reconcile-bal').textContent).toBe('850');
      expect(screen.getByTestId('reconcile-tx').textContent).toBe('1');
    });

    // Undo adjustment restores original balance
    fireEvent.click(screen.getByRole('button', { name: /undo/i }));
    await waitFor(() => {
      expect(screen.getByTestId('reconcile-bal').textContent).toBe('1000');
      expect(screen.getByTestId('reconcile-tx').textContent).toBe('0');
    });
  });

  it('syncs Savings Goal deposits with linked accounts via SavingsPage', async () => {
    localStorage.setItem(
      'budget_app_accounts_v1',
      JSON.stringify([
        { id: 'acc-bank', name: 'Main Bank', type: 'bank', openingBalance: 10000 },
        { id: 'acc-vault', name: 'Vault Savings', type: 'savings', openingBalance: 2000 },
      ])
    );
    localStorage.setItem(
      'budget_app_savings_goals_v1',
      JSON.stringify([
        {
          id: 'sg-home',
          name: 'House Fund',
          targetAmount: 50000,
          currentAmount: 1000,
          accountId: 'acc-vault',
        },
      ])
    );
    localStorage.setItem('budget_app_onboarded_v1', 'true');

    function SyncSavingsHarness() {
      const { accountBalances, savingsGoals, transactions } = useFinance();
      return (
        <div>
          <span data-testid="bank-bal">{accountBalances['acc-bank']}</span>
          <span data-testid="vault-bal">{accountBalances['acc-vault']}</span>
          <span data-testid="goal-cur">{savingsGoals[0]?.currentAmount ?? 0}</span>
          <span data-testid="sync-tx-type">{transactions[0]?.type ?? 'none'}</span>
          <SavingsPage />
        </div>
      );
    }

    render(
      <Wrapper>
        <SyncSavingsHarness />
      </Wrapper>
    );

    const syncToggle = await screen.findByLabelText(/sync with account for house fund/i);
    fireEvent.click(syncToggle);

    const quickAdd = screen.getByRole('button', { name: /quick deposit 500 to house fund/i });
    fireEvent.click(quickAdd);

    await waitFor(() => {
      expect(screen.getByTestId('goal-cur').textContent).toBe('1500');
      expect(screen.getByTestId('bank-bal').textContent).toBe('9500');
      expect(screen.getByTestId('vault-bal').textContent).toBe('2500');
      expect(screen.getByTestId('sync-tx-type').textContent).toBe('transfer');
    });
  });

  it('supports quarterly/yearly date clamping and detects upcoming 7-day recurring bills', async () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowISO = getLocalTodayISO(tomorrow);

    localStorage.setItem(
      'budget_app_recurring_rules_v1',
      JSON.stringify([
        {
          id: 'rec-q',
          title: 'Quarterly Insurance',
          type: 'expense',
          amount: 3000,
          category: 'Utilities & Bills',
          frequency: 'quarterly',
          nextDueDate: '2026-11-30',
          active: true,
        },
        {
          id: 'rec-y',
          title: 'Leap Year Sub',
          type: 'expense',
          amount: 1200,
          category: 'Entertainment',
          frequency: 'yearly',
          nextDueDate: '2028-02-29',
          active: true,
        },
        {
          id: 'rec-soon',
          title: 'Internet Bill',
          type: 'expense',
          amount: 1500,
          category: 'Utilities & Bills',
          frequency: 'monthly',
          nextDueDate: tomorrowISO,
          active: true,
        },
      ])
    );
    localStorage.setItem('budget_app_onboarded_v1', 'true');

    function RecurringHarness() {
      const { recurringRules, upcomingRecurringRules, logRecurringRule } = useFinance();
      const q = recurringRules.find((r) => r.id === 'rec-q');
      const y = recurringRules.find((r) => r.id === 'rec-y');
      return (
        <div>
          <span data-testid="q-due">{q?.nextDueDate}</span>
          <span data-testid="y-due">{y?.nextDueDate}</span>
          <span data-testid="upcoming-count">{upcomingRecurringRules.length}</span>
          <span data-testid="upcoming-title">{upcomingRecurringRules[0]?.title}</span>
          <button type="button" onClick={() => logRecurringRule('rec-q')}>
            Log Quarterly
          </button>
          <button type="button" onClick={() => logRecurringRule('rec-y')}>
            Log Yearly
          </button>
          <BudgetPage />
        </div>
      );
    }

    render(
      <Wrapper>
        <RecurringHarness />
      </Wrapper>
    );

    expect(screen.getByTestId('upcoming-count').textContent).toBe('1');
    expect(screen.getByTestId('upcoming-title').textContent).toBe('Internet Bill');

    fireEvent.click(screen.getByRole('button', { name: /log quarterly/i }));
    fireEvent.click(screen.getByRole('button', { name: /log yearly/i }));

    await waitFor(() => {
      expect(screen.getByTestId('q-due').textContent).toBe('2027-02-28');
      expect(screen.getByTestId('y-due').textContent).toBe('2029-02-28');
    });

    fireEvent.click(screen.getByRole('tab', { name: /recurring bills/i }));
    expect(screen.getByText('Due Tomorrow')).toBeInTheDocument();
  });

  it('skips duplicate rows when re-importing CSV transactions', async () => {
    localStorage.setItem(
      'budget_app_accounts_v1',
      JSON.stringify([{ id: 'acc-cash', name: 'Cash Wallet', type: 'cash', openingBalance: 1000 }])
    );
    localStorage.setItem('budget_app_onboarded_v1', 'true');

    let lastResult: { imported: number; skipped: number; duplicates?: number } | null = null;

    function CsvDupHarness() {
      const { transactions, importTransactionsCSV } = useFinance();
      return (
        <div>
          <span data-testid="csv-tx-count">{transactions.length}</span>
          <button
            type="button"
            onClick={() => {
              lastResult = importTransactionsCSV(
                [
                  'Date,Type,Category,Amount,Note',
                  '2026-12-01,Money Out,Groceries,250.00,Weekly store',
                  '2026-12-02,Money Out,Dining Out,180.00,Lunch',
                ].join('\n')
              );
            }}
          >
            Import Batch 1
          </button>
          <button
            type="button"
            onClick={() => {
              lastResult = importTransactionsCSV(
                [
                  'Date,Type,Category,Amount,Note',
                  '2026-12-01,Money Out,Groceries,250.00,Weekly store',
                  '2026-12-03,Money Out,Transportation,90.00,Jeepney',
                ].join('\n')
              );
            }}
          >
            Import Batch 2 With Duplicate
          </button>
        </div>
      );
    }

    render(
      <Wrapper>
        <CsvDupHarness />
      </Wrapper>
    );

    fireEvent.click(screen.getByRole('button', { name: /import batch 1/i }));
    await waitFor(() => {
      expect(screen.getByTestId('csv-tx-count').textContent).toBe('2');
    });
    expect(lastResult).toEqual({ imported: 2, skipped: 0, duplicates: 0 });

    fireEvent.click(screen.getByRole('button', { name: /import batch 2 with duplicate/i }));
    await waitFor(() => {
      expect(screen.getByTestId('csv-tx-count').textContent).toBe('3');
    });
    expect(lastResult).toEqual({ imported: 1, skipped: 0, duplicates: 1 });
  });
});
