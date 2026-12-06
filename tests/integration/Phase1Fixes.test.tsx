import React from 'react';
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { FinanceProvider, useFinance } from '@/context/FinanceContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastProvider } from '@/context/ToastContext';
import { ConfirmationProvider } from '@/context/ConfirmationContext';
import { BalanceTrajectoryCard } from '@/components/dashboard/BalanceTrajectoryCard';
import { SecurityModal } from '@/components/modals/SecurityModal';
import { SavingsGoalModal } from '@/components/savings/SavingsGoalModal';
import SettingsPage from '@/app/settings/page';
import { parseTransactionsCSV } from '@/lib/csv';
import { seedDemoStorage } from '../helpers/seedDemoStorage';

beforeAll(() => {
  global.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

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

describe('Phase 1 Fixes Verification', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    window.location.hash = '';
    seedDemoStorage();
  });

  it('BalanceTrajectoryCard ignores transfers and includes opening balances in Table summary', async () => {
    function TrajectoryHarness() {
      const { addTransfer, netBalance } = useFinance();
      return (
        <div>
          <span data-testid="net-balance">{netBalance}</span>
          <button
            type="button"
            onClick={() =>
              addTransfer({
                fromAccountId: 'acc-bank',
                toAccountId: 'acc-cash',
                amount: 5000,
                date: new Date().toISOString().split('T')[0],
                note: 'Transfer test',
              })
            }
          >
            Trigger Transfer
          </button>
          <BalanceTrajectoryCard />
        </div>
      );
    }

    render(
      <Wrapper>
        <TrajectoryHarness />
      </Wrapper>
    );

    fireEvent.click(screen.getByRole('button', { name: /trajectory data table view/i }));
    const initialNet = Number(screen.getByTestId('net-balance').textContent);

    fireEvent.click(screen.getByRole('button', { name: /trigger transfer/i }));

    await waitFor(() => {
      expect(Number(screen.getByTestId('net-balance').textContent)).toBe(initialNet);
      const formattedExpected = `₱${Math.round(initialNet).toLocaleString('en-US')}`;
      expect(screen.getAllByText(formattedExpected).length).toBeGreaterThanOrEqual(1);
    });
  });

  it('parseTransactionsCSV handles expenses with "in" substrings, accounting negatives, multiline notes, invalid dates, and accounts', () => {
    const csv = [
      'Date,Type,Category,Amount,Account,To Account,Note',
      '2026-03-10,Online Debit,Shopping,-125.50,Main Bank Account,,"Multi-line',
      'note text"',
      '2026-03-11,Spending,Groceries,"($50.00)",Cash Wallet,,Market',
      '2026-03-12,Transfer,Account Transfer,1000.00,Main Bank Account,Emergency Savings,Move funds',
      '2026-02-31,Money Out,Groceries,40.00,Cash Wallet,,Invalid leap date',
    ].join('\n');

    const result = parseTransactionsCSV(csv);
    expect(result.error).toBeUndefined();
    expect(result.skippedRows).toBe(1);
    expect(result.transactions).toHaveLength(3);

    expect(result.transactions[0]).toMatchObject({
      type: 'expense',
      amount: 125.5,
      category: 'Shopping',
      date: '2026-03-10',
      accountName: 'Main Bank Account',
    });
    expect(result.transactions[0].note).toContain('Multi-line');

    expect(result.transactions[1]).toMatchObject({
      type: 'expense',
      amount: 50,
      category: 'Groceries',
      accountName: 'Cash Wallet',
    });

    expect(result.transactions[2]).toMatchObject({
      type: 'transfer',
      amount: 1000,
      accountName: 'Main Bank Account',
      toAccountName: 'Emergency Savings',
    });
  });

  it('clamps monthly recurring rule due on Jan 31 to Feb 28 instead of skipping February', async () => {
    function RecurringHarness() {
      const { addRecurringRule, logRecurringRule, recurringRules } = useFinance();
      const janRule = recurringRules.find((r) => r.title === 'Month End Bill');
      return (
        <div>
          <span data-testid="jan-due">{janRule?.nextDueDate || 'none'}</span>
          <button
            type="button"
            onClick={() =>
              addRecurringRule({
                title: 'Month End Bill',
                type: 'expense',
                amount: 500,
                category: 'Utilities & Bills',
                frequency: 'monthly',
                nextDueDate: '2026-01-31',
                active: true,
              })
            }
          >
            Add Jan 31 Rule
          </button>
          {janRule && (
            <button type="button" onClick={() => logRecurringRule(janRule.id)}>
              Log Jan 31 Rule
            </button>
          )}
        </div>
      );
    }

    render(
      <Wrapper>
        <RecurringHarness />
      </Wrapper>
    );

    fireEvent.click(screen.getByRole('button', { name: /add jan 31 rule/i }));
    const logBtn = await screen.findByRole('button', { name: /log jan 31 rule/i });
    fireEvent.click(logBtn);

    await waitFor(() => {
      expect(screen.getByTestId('jan-due').textContent).toBe('2026-02-28');
    });
  });

  it('prevents #security URL hash from opening SecurityModal when app is PIN-locked', async () => {
    function LockHarness() {
      const { updateSecurityPin, lockApp, isAppLocked, securityPin } = useFinance();
      return (
        <div>
          <span data-testid="locked">{String(isAppLocked)}</span>
          <span data-testid="has-pin">{String(Boolean(securityPin))}</span>
          <button type="button" onClick={() => void updateSecurityPin('1234')}>
            Set PIN
          </button>
          <button type="button" onClick={lockApp}>
            Lock Now
          </button>
          <SecurityModal />
        </div>
      );
    }

    render(
      <Wrapper>
        <LockHarness />
      </Wrapper>
    );

    fireEvent.click(screen.getByRole('button', { name: /set pin/i }));
    await waitFor(() => {
      expect(screen.getByTestId('has-pin').textContent).toBe('true');
    });

    fireEvent.click(screen.getByRole('button', { name: /lock now/i }));
    await waitFor(() => {
      expect(screen.getByTestId('locked').textContent).toBe('true');
    });

    window.location.hash = '#security';
    fireEvent(window, new HashChangeEvent('hashchange'));

    await waitFor(() => {
      expect(
        screen.queryByRole('heading', { name: /security & privacy preferences/i })
      ).not.toBeInTheDocument();
    });
  });

  it('SettingsPage syncs profileForm when userProfile changes externally', async () => {
    function SettingsSyncHarness() {
      const { updateUserProfile } = useFinance();
      return (
        <div>
          <button
            type="button"
            onClick={() => updateUserProfile({ name: 'Jordan Lee', email: 'jordan@example.com' })}
          >
            External Profile Change
          </button>
          <SettingsPage />
        </div>
      );
    }

    render(
      <Wrapper>
        <SettingsSyncHarness />
      </Wrapper>
    );

    fireEvent.click(screen.getByRole('button', { name: /external profile change/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/full name/i)).toHaveValue('Jordan Lee');
    });
  });

  it('SavingsGoalModal allows clearing "Saved So Far" and typing a fresh amount cleanly', async () => {
    function GoalHarness() {
      const [open, setOpen] = React.useState(true);
      const { savingsGoals } = useFinance();
      return (
        <div>
          <span data-testid="latest-saved">
            {savingsGoals.find((g) => g.name === 'Emergency Vault')?.currentAmount ?? 'none'}
          </span>
          <SavingsGoalModal isOpen={open} onClose={() => setOpen(false)} editingGoal={null} />
        </div>
      );
    }

    render(
      <Wrapper>
        <GoalHarness />
      </Wrapper>
    );

    const nameInput = screen.getByLabelText(/goal name/i);
    const targetInput = screen.getByLabelText(/target \(php\)/i);
    const savedInput = screen.getByLabelText(/saved so far \(php\)/i) as HTMLInputElement;

    fireEvent.change(nameInput, { target: { value: 'Emergency Vault' } });
    fireEvent.change(targetInput, { target: { value: '10000' } });

    // Clearing "0" must keep input empty rather than snapping back to "0"
    fireEvent.change(savedInput, { target: { value: '' } });
    expect(savedInput.value).toBe('');

    fireEvent.change(savedInput, { target: { value: '500' } });
    expect(savedInput.value).toBe('500');

    fireEvent.click(screen.getByRole('button', { name: /create savings goal/i }));

    await waitFor(() => {
      expect(screen.getByTestId('latest-saved').textContent).toBe('500');
    });
  });
});
