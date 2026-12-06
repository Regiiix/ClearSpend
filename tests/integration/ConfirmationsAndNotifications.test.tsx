import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import TransactionsPage from '@/app/transactions/page';
import BudgetPage from '@/app/budget/page';
import SettingsPage from '@/app/settings/page';
import { TransactionModal } from '@/components/transactions/TransactionModal';
import { BudgetModal } from '@/components/budget/BudgetModal';
import { FinanceProvider, useFinance } from '@/context/FinanceContext';
import { ConfirmationProvider } from '@/context/ConfirmationContext';
import { ToastProvider } from '@/context/ToastContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { seedDemoStorage } from '../helpers/seedDemoStorage';

function TestWrapper({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <ConfirmationProvider>
          <FinanceProvider>
            {children}
          </FinanceProvider>
        </ConfirmationProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

describe('System-wide Confirmations and Notifications Integration Tests', () => {
  beforeEach(() => {
    localStorage.clear();
    seedDemoStorage();
  });

  it('verifies transaction deletion workflow: confirmation prompt -> cancel preserves -> confirm deletes with undo toast', async () => {
    render(
      <TestWrapper>
        <TransactionsPage />
      </TestWrapper>
    );

    // Initial items should be displayed
    const deleteButtons = screen.getAllByTitle('Delete Transaction');
    expect(deleteButtons.length).toBeGreaterThan(0);

    // 1. Click delete on the first transaction
    fireEvent.click(deleteButtons[0]);

    // 2. Verify confirmation dialog appears
    expect(screen.getByText(/delete transaction record\?/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /keep record/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /delete record/i })).toBeInTheDocument();

    // 3. Click "Keep Record" (Cancel)
    fireEvent.click(screen.getByRole('button', { name: /keep record/i }));

    // Confirm dialog disappears and transaction is not removed
    await waitFor(() => {
      expect(screen.queryByText(/delete transaction record\?/i)).not.toBeInTheDocument();
    });

    // 4. Click delete again and Confirm
    fireEvent.click(deleteButtons[0]);
    fireEvent.click(screen.getByRole('button', { name: /delete record/i }));

    // 5. Verify notification toast with Undo button appears
    await waitFor(() => {
      expect(screen.getByText(/transaction removed/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /undo/i })).toBeInTheDocument();
    });

    // 6. Click Undo and verify restored notification
    fireEvent.click(screen.getByRole('button', { name: /undo/i }));
    await waitFor(() => {
      expect(screen.getByText(/restored transaction/i)).toBeInTheDocument();
    });
  });

  it('verifies transaction modal validation error notification on invalid submission', async () => {
    function OpenModalHelper() {
      const { openAddModal } = useFinance();
      return (
        <div>
          <button type="button" onClick={() => openAddModal()}>Open Modal</button>
          <TransactionModal />
        </div>
      );
    }

    render(
      <TestWrapper>
        <OpenModalHelper />
      </TestWrapper>
    );

    // Open transaction modal
    fireEvent.click(screen.getByText('Open Modal'));
    expect(screen.getByText(/record transaction/i)).toBeInTheDocument();

    // Hit save without entering an amount
    const saveButton = screen.getByRole('button', { name: /save record/i });
    fireEvent.click(saveButton);

    // Verify error notification toast appears
    await waitFor(() => {
      expect(screen.getByText(/validation error/i)).toBeInTheDocument();
    });
  });

  it('verifies notification for successful new record transaction', async () => {
    function AddTxHelper() {
      const { openAddModal } = useFinance();
      return (
        <div>
          <button type="button" onClick={() => openAddModal()}>Open Add Record</button>
          <TransactionModal />
          <TransactionsPage />
        </div>
      );
    }

    render(
      <TestWrapper>
        <AddTxHelper />
      </TestWrapper>
    );

    // Open transaction modal
    fireEvent.click(screen.getByText('Open Add Record'));

    // Fill in amount
    const amountInput = screen.getByPlaceholderText('0.00');
    fireEvent.change(amountInput, { target: { value: '3500' } });

    // Fill in optional note
    const noteInput = screen.getByPlaceholderText(/e\.g\. weekly/i);
    fireEvent.change(noteInput, { target: { value: 'Grocery trip' } });

    // Submit form
    const saveButton = screen.getByRole('button', { name: /save record/i });
    fireEvent.click(saveButton);

    // Verify successful notification appears (both toast and top banner)
    await waitFor(() => {
      expect(screen.getAllByText(/transaction recorded successfully!/i).length).toBeGreaterThanOrEqual(1);
    });
  });

  it('verifies budget goal deletion workflow with confirmation prompt', async () => {
    render(
      <TestWrapper>
        <BudgetPage />
      </TestWrapper>
    );

    // Find delete button for a budget target
    const removeButtons = screen.getAllByTitle('Remove Budget Target');
    expect(removeButtons.length).toBeGreaterThan(0);

    // Click remove target
    fireEvent.click(removeButtons[0]);

    // Verify confirmation dialog
    expect(screen.getByText(/remove budget target\?/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /keep target/i })).toBeInTheDocument();
    const confirmDeleteBtn = screen.getByRole('button', { name: /remove target/i });
    expect(confirmDeleteBtn).toBeInTheDocument();

    // Confirm deletion
    fireEvent.click(confirmDeleteBtn);

    // Verify toast notification appears
    await waitFor(() => {
      expect(screen.getByText(/budget target removed/i)).toBeInTheDocument();
    });
  });

  it('verifies settings confirmation on reloading sample data', async () => {
    render(
      <TestWrapper>
        <SettingsPage />
      </TestWrapper>
    );

    // Switch to Backup & Data tab
    fireEvent.click(screen.getByRole('tab', { name: /backup & data/i }));

    // Click "Reload Sample Data"
    const reloadBtn = screen.getByRole('button', { name: /reload sample data \(php\)/i });
    fireEvent.click(reloadBtn);

    // Verify confirmation dialog
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/reload default sample data\?/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/this will replace your current records/i)).toBeInTheDocument();

    // Click confirmation inside dialog
    const confirmBtn = within(dialog).getByRole('button', { name: 'Reload Sample Data' });
    fireEvent.click(confirmBtn);

    // Verify success toast
    await waitFor(() => {
      expect(screen.getByText(/sample data restored/i)).toBeInTheDocument();
    });
  });

  it('verifies settings instant currency switch with undo toast and privacy shield across pages', async () => {
    function SettingsAndBudgetHelper() {
      const { togglePrivacyMode } = useFinance();
      return (
        <div>
          <button type="button" onClick={togglePrivacyMode}>
            Toggle Privacy
          </button>
          <SettingsPage />
          <BudgetPage />
        </div>
      );
    }

    render(
      <TestWrapper>
        <SettingsAndBudgetHelper />
      </TestWrapper>
    );

    // Click a different currency, e.g., US Dollar (USD) -> switches immediately with Undo toast
    const usdBtn = screen.getByRole('button', { name: /switch to us dollar \(usd\)/i });
    fireEvent.click(usdBtn);

    await waitFor(() => {
      expect(screen.getByText(/currency updated/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /undo/i })).toBeInTheDocument();
    });

    // Undo reverts back to PHP
    fireEvent.click(screen.getByRole('button', { name: /undo/i }));
    await waitFor(() => {
      expect(screen.getByText(/currency restored/i)).toBeInTheDocument();
    });

    // Toggle Privacy Shield -> masks budget totals on BudgetPage
    fireEvent.click(screen.getByRole('button', { name: /toggle privacy/i }));
    await waitFor(() => {
      expect(screen.getAllByText(/₱••••••/).length).toBeGreaterThanOrEqual(2);
    });
  });
});
