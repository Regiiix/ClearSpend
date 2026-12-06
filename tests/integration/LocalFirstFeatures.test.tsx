import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { FinanceProvider, useFinance } from '@/context/FinanceContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastProvider } from '@/context/ToastContext';
import { ConfirmationProvider } from '@/context/ConfirmationContext';
import { OnboardingModal } from '@/components/modals/OnboardingModal';
import { AccountsWidget } from '@/components/dashboard/AccountsWidget';
import SavingsPage from '@/app/savings/page';
import TransactionsPage from '@/app/transactions/page';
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

describe('Integration Test: Local-First Personal Finance Features', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('completes first-run OnboardingModal in Start Fresh mode with custom name and USD', async () => {
    function OnboardingHarness() {
      const { userProfile, currency, transactions, accounts } = useFinance();
      return (
        <div>
          <span data-testid="user-name">{userProfile.name}</span>
          <span data-testid="currency-code">{currency.code}</span>
          <span data-testid="tx-count">{transactions.length}</span>
          <span data-testid="acc-count">{accounts.length}</span>
          <OnboardingModal />
        </div>
      );
    }

    render(
      <Wrapper>
        <OnboardingHarness />
      </Wrapper>
    );

    const heading = await screen.findByRole('heading', { name: /welcome to clearspend/i });
    expect(heading).toBeInTheDocument();

    // Before onboarding completes, the underlying state must be completely empty
    expect(screen.getByTestId('tx-count').textContent).toBe('0');
    expect(screen.getByTestId('acc-count').textContent).toBe('0');

    fireEvent.change(screen.getByLabelText(/your name/i), { target: { value: 'Jamie Cruz' } });
    fireEvent.change(screen.getByLabelText(/preferred currency/i), { target: { value: 'USD' } });
    fireEvent.click(screen.getByRole('radio', { name: /start fresh/i }));
    fireEvent.click(screen.getByRole('button', { name: /get started/i }));

    await waitFor(() => {
      expect(screen.getByTestId('user-name').textContent).toBe('Jamie Cruz');
      expect(screen.getByTestId('currency-code').textContent).toBe('USD');
      expect(screen.getByTestId('tx-count').textContent).toBe('0');
      expect(screen.getByTestId('acc-count').textContent).toBe('0');
    });
  });

  it('starts a brand-new visit with 0 accounts, 0 records, blank profile, and opens Onboarding', async () => {
    function EmptyCheckHarness() {
      const {
        accounts,
        transactions,
        budgetGoals,
        savingsGoals,
        cards,
        userProfile,
        hasCompletedOnboarding,
      } = useFinance();
      return (
        <div>
          <span data-testid="empty-accounts">{accounts.length}</span>
          <span data-testid="empty-tx">{transactions.length}</span>
          <span data-testid="empty-budgets">{budgetGoals.length}</span>
          <span data-testid="empty-savings">{savingsGoals.length}</span>
          <span data-testid="empty-cards">{cards.length}</span>
          <span data-testid="empty-name">{userProfile.name}</span>
          <span data-testid="empty-onboarded">{String(hasCompletedOnboarding)}</span>
          <OnboardingModal />
        </div>
      );
    }

    render(
      <Wrapper>
        <EmptyCheckHarness />
      </Wrapper>
    );

    expect(await screen.findByRole('heading', { name: /welcome to clearspend/i })).toBeInTheDocument();
    expect(screen.getByTestId('empty-accounts').textContent).toBe('0');
    expect(screen.getByTestId('empty-tx').textContent).toBe('0');
    expect(screen.getByTestId('empty-budgets').textContent).toBe('0');
    expect(screen.getByTestId('empty-savings').textContent).toBe('0');
    expect(screen.getByTestId('empty-cards').textContent).toBe('0');
    expect(screen.getByTestId('empty-name').textContent).toBe('');
    expect(screen.getByTestId('empty-onboarded').textContent).toBe('false');
  });

  it('automatically cleans up legacy untouched auto-seeded demo storage on load', async () => {
    localStorage.setItem(
      'budget_app_accounts_v1',
      JSON.stringify([{ id: 'acc-cash', name: 'Cash Wallet', type: 'cash', openingBalance: 5000 }])
    );
    localStorage.setItem(
      'budget_app_transactions_v2',
      JSON.stringify([
        {
          id: 'tx-1',
          type: 'income',
          amount: 45000,
          category: 'Salary',
          date: '2026-12-01',
          accountId: 'acc-bank',
        },
      ])
    );
    localStorage.setItem(
      'budget_app_user_profile_v2',
      JSON.stringify({ name: 'Alex Rivera', email: 'hello@clearspend.local' })
    );

    function LegacyCleanupHarness() {
      const { accounts, transactions, userProfile, hasCompletedOnboarding } = useFinance();
      return (
        <div>
          <span data-testid="cleanup-accounts">{accounts.length}</span>
          <span data-testid="cleanup-tx">{transactions.length}</span>
          <span data-testid="cleanup-name">{userProfile.name}</span>
          <span data-testid="cleanup-onboarded">{String(hasCompletedOnboarding)}</span>
          <OnboardingModal />
        </div>
      );
    }

    render(
      <Wrapper>
        <LegacyCleanupHarness />
      </Wrapper>
    );

    expect(await screen.findByRole('heading', { name: /welcome to clearspend/i })).toBeInTheDocument();
    expect(screen.getByTestId('cleanup-accounts').textContent).toBe('0');
    expect(screen.getByTestId('cleanup-tx').textContent).toBe('0');
    expect(screen.getByTestId('cleanup-name').textContent).toBe('');
    expect(screen.getByTestId('cleanup-onboarded').textContent).toBe('false');
    expect(localStorage.getItem('budget_app_transactions_v2')).toBeNull();
    expect(localStorage.getItem('budget_app_accounts_v1')).toBeNull();
    expect(localStorage.getItem('budget_app_user_profile_v2')).toBeNull();
  });

  it('preserves real user-created data even when budget_app_onboarded_v1 is absent', async () => {
    localStorage.setItem(
      'budget_app_accounts_v1',
      JSON.stringify([{ id: 'acc-user-1', name: 'BPI Checking', type: 'bank', openingBalance: 12000 }])
    );
    localStorage.setItem(
      'budget_app_transactions_v2',
      JSON.stringify([
        {
          id: 'tx-user-1',
          type: 'expense',
          amount: 350,
          category: 'Groceries',
          date: '2026-12-01',
          note: 'Local market',
          accountId: 'acc-user-1',
        },
      ])
    );
    localStorage.setItem(
      'budget_app_user_profile_v2',
      JSON.stringify({ name: 'Jordan Lee', email: 'jordan@example.com' })
    );

    function PreservedUserHarness() {
      const { accounts, transactions, userProfile, hasCompletedOnboarding } = useFinance();
      return (
        <div>
          <span data-testid="user-accounts">{accounts.length}</span>
          <span data-testid="user-tx">{transactions.length}</span>
          <span data-testid="user-profile-name">{userProfile.name}</span>
          <span data-testid="user-onboarded">{String(hasCompletedOnboarding)}</span>
        </div>
      );
    }

    render(
      <Wrapper>
        <PreservedUserHarness />
      </Wrapper>
    );

    await waitFor(() => {
      expect(screen.getByTestId('user-onboarded').textContent).toBe('true');
    });
    expect(screen.getByTestId('user-accounts').textContent).toBe('1');
    expect(screen.getByTestId('user-tx').textContent).toBe('1');
    expect(screen.getByTestId('user-profile-name').textContent).toBe('Jordan Lee');
  });

  it('updates account balances on Transfer without inflating Money In or Money Out', async () => {
    seedDemoStorage();
    function TransferHarness() {
      const { accounts, accountBalances, addAccount, addTransfer, totalIncome, totalExpense } =
        useFinance();
      return (
        <div>
          <div data-testid="total-income">{totalIncome}</div>
          <div data-testid="total-expense">{totalExpense}</div>
          <div data-testid="cash-bal">{accountBalances['acc-cash']}</div>
          <div data-testid="bank-bal">{accountBalances['acc-bank']}</div>
          <div data-testid="accounts-len">{accounts.length}</div>
          <button
            type="button"
            onClick={() =>
              addAccount({ name: 'GCash', type: 'ewallet', openingBalance: 1000 })
            }
          >
            Create GCash
          </button>
          <button
            type="button"
            onClick={() =>
              addTransfer({
                fromAccountId: 'acc-bank',
                toAccountId: 'acc-cash',
                amount: 2000,
                date: new Date().toISOString().split('T')[0],
                note: 'ATM withdrawal',
              })
            }
          >
            Do Transfer
          </button>
          <AccountsWidget />
        </div>
      );
    }

    render(
      <Wrapper>
        <TransferHarness />
      </Wrapper>
    );

    const beforeIncome = Number(screen.getByTestId('total-income').textContent);
    const beforeExpense = Number(screen.getByTestId('total-expense').textContent);
    const beforeCash = Number(screen.getByTestId('cash-bal').textContent);
    const beforeBank = Number(screen.getByTestId('bank-bal').textContent);

    fireEvent.click(screen.getByRole('button', { name: /create gcash/i }));
    await waitFor(() => {
      expect(screen.getByTestId('accounts-len').textContent).toBe('4');
    });

    fireEvent.click(screen.getByRole('button', { name: /do transfer/i }));
    await waitFor(() => {
      expect(Number(screen.getByTestId('cash-bal').textContent)).toBe(beforeCash + 2000);
      expect(Number(screen.getByTestId('bank-bal').textContent)).toBe(beforeBank - 2000);
    });

    expect(Number(screen.getByTestId('total-income').textContent)).toBe(beforeIncome);
    expect(Number(screen.getByTestId('total-expense').textContent)).toBe(beforeExpense);
  });

  it('creates a Savings Goal and updates progress on deposit', async () => {
    seedDemoStorage();
    render(
      <Wrapper>
        <SavingsPage />
      </Wrapper>
    );

    fireEvent.click(screen.getByRole('button', { name: /new savings goal/i }));
    fireEvent.change(screen.getByLabelText(/goal name/i), { target: { value: 'New Laptop' } });
    fireEvent.change(screen.getByLabelText(/target \(php\)/i), { target: { value: '40000' } });
    fireEvent.click(screen.getByRole('button', { name: /create savings goal/i }));

    await waitFor(() => {
      expect(screen.getByText('New Laptop')).toBeInTheDocument();
    });

    const adjustInput = screen.getByLabelText(/deposit or withdraw amount for new laptop/i);
    fireEvent.change(adjustInput, { target: { value: '5000' } });
    fireEvent.click(screen.getByRole('button', { name: /deposit to new laptop/i }));

    await waitFor(() => {
      expect(screen.getByText(/savings deposit recorded/i)).toBeInTheDocument();
    });
  });

  it('supports Custom Categories, Recurring Bill logging, CSV Import, Bulk Delete Undo, and cross-tab storage sync', async () => {
    seedDemoStorage();
    function FullWorkflowHarness() {
      const {
        allCategories,
        addCustomCategory,
        recurringRules,
        addRecurringRule,
        logRecurringRule,
        importTransactionsCSV,
        transactions,
        bulkDeleteTransactions,
      } = useFinance();

      const customCat = allCategories.find((c) => c.name === 'Pet Care');
      const petRule = recurringRules.find((r) => r.title === 'Pet Food');

      return (
        <div>
          <span data-testid="has-pet-cat">{customCat ? 'yes' : 'no'}</span>
          <span data-testid="pet-rule-due">{petRule?.nextDueDate || 'none'}</span>
          <span data-testid="tx-total">{transactions.length}</span>

          <button
            type="button"
            onClick={() =>
              addCustomCategory({
                name: 'Pet Care',
                type: 'expense',
                icon: 'PawPrint',
                color: '#315446',
              })
            }
          >
            Add Pet Cat
          </button>
          <button
            type="button"
            onClick={() =>
              addRecurringRule({
                title: 'Pet Food',
                type: 'expense',
                amount: 1200,
                category: 'Pet Care',
                frequency: 'monthly',
                nextDueDate: '2026-01-01',
                active: true,
              })
            }
          >
            Add Pet Rule
          </button>
          {petRule && (
            <button type="button" onClick={() => logRecurringRule(petRule.id)}>
              Log Pet Rule
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              importTransactionsCSV(
                'Date,Type,Category,Amount,Note\n2026-11-20,Money Out,Pet Care,450.00,Dog treats'
              )
            }
          >
            Import Sample CSV
          </button>
          <button
            type="button"
            onClick={() => bulkDeleteTransactions(transactions.slice(0, 2).map((t) => t.id))}
          >
            Bulk Delete Two
          </button>
          <TransactionsPage />
        </div>
      );
    }

    render(
      <Wrapper>
        <FullWorkflowHarness />
      </Wrapper>
    );

    fireEvent.click(screen.getByRole('button', { name: /add pet cat/i }));
    await waitFor(() => expect(screen.getByTestId('has-pet-cat').textContent).toBe('yes'));

    fireEvent.click(screen.getByRole('button', { name: /add pet rule/i }));
    const logBtn = await screen.findByRole('button', { name: /log pet rule/i });
    const countBeforeLog = Number(screen.getByTestId('tx-total').textContent);
    fireEvent.click(logBtn);

    await waitFor(() => {
      expect(screen.getByTestId('pet-rule-due').textContent).toBe('2026-02-01');
      expect(Number(screen.getByTestId('tx-total').textContent)).toBe(countBeforeLog + 1);
    });

    fireEvent.click(screen.getByRole('button', { name: /import sample csv/i }));
    await waitFor(() => {
      expect(screen.getByText('Dog treats')).toBeInTheDocument();
    });

    const countBeforeBulk = Number(screen.getByTestId('tx-total').textContent);
    fireEvent.click(screen.getByRole('button', { name: /bulk delete two/i }));
    await waitFor(() => {
      expect(Number(screen.getByTestId('tx-total').textContent)).toBe(countBeforeBulk - 2);
    });

    // Undo restores both records
    fireEvent.click(screen.getByRole('button', { name: /undo/i }));
    await waitFor(() => {
      expect(Number(screen.getByTestId('tx-total').textContent)).toBe(countBeforeBulk);
    });

    // Cross-tab localStorage sync event
    const syncedTx = [
      {
        id: 'sync-1',
        type: 'income',
        amount: 999,
        category: 'Salary',
        date: '2026-12-01',
        note: 'Cross-tab bonus',
      },
    ];
    localStorage.setItem('budget_app_transactions_v2', JSON.stringify(syncedTx));
    fireEvent(
      window,
      new StorageEvent('storage', {
        key: 'budget_app_transactions_v2',
        newValue: JSON.stringify(syncedTx),
      })
    );

    await waitFor(() => {
      expect(screen.getByText('Cross-tab bonus')).toBeInTheDocument();
    });
  });
});
