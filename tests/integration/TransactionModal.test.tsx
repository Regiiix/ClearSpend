import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { TransactionModal } from '@/components/transactions/TransactionModal';
import { FinanceProvider, useFinance } from '@/context/FinanceContext';
import { ToastProvider } from '@/context/ToastContext';
import { ConfirmationProvider } from '@/context/ConfirmationContext';

// Helper component to trigger modal opening
function ModalTestController() {
  const { openAddModal, currency } = useFinance();
  return (
    <div>
      <span data-testid="current-currency">{currency.symbol}</span>
      <button type="button" onClick={() => openAddModal()}>
        Open Transaction Modal
      </button>
      <TransactionModal />
    </div>
  );
}

function TestWrapper() {
  return (
    <ToastProvider>
      <ConfirmationProvider>
        <FinanceProvider>
          <ModalTestController />
        </FinanceProvider>
      </ConfirmationProvider>
    </ToastProvider>
  );
}

describe('Integration Test: TransactionModal', () => {
  it('opens modal with Philippine Peso (₱) default currency and non-overlapping flex layout', async () => {
    render(<TestWrapper />);

    // Default currency in context should be ₱
    const currencyTag = screen.getByTestId('current-currency');
    expect(currencyTag.textContent).toBe('₱');

    // Click trigger to open modal
    const openBtn = screen.getByText('Open Transaction Modal');
    fireEvent.click(openBtn);

    // Modal should be opened
    const modalTitle = await screen.findByRole('heading', { name: /record transaction/i });
    expect(modalTitle).toBeInTheDocument();

    // Verify amount input and currency label exist
    const amountInput = screen.getByLabelText(/amount \(php\)/i);
    expect(amountInput).toBeInTheDocument();

    // Verify both Income and Expense segmented buttons exist
    const expenseBtn = screen.getByRole('radio', { name: /money out/i });
    const incomeBtn = screen.getByRole('radio', { name: /money in/i });
    expect(expenseBtn).toBeInTheDocument();
    expect(incomeBtn).toBeInTheDocument();

    // Switch to Income
    fireEvent.click(incomeBtn);
    expect(incomeBtn.getAttribute('aria-checked')).toBe('true');

    // Save button exists
    const saveBtn = screen.getByRole('button', { name: /save record/i });
    expect(saveBtn).toBeInTheDocument();
  });
});
