import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { AddCardModal } from '@/components/modals/AddCardModal';
import { WalletCardsWidget } from '@/components/dashboard/WalletCardsWidget';
import { FinanceProvider, useFinance } from '@/context/FinanceContext';
import { ToastProvider } from '@/context/ToastContext';
import { ConfirmationProvider } from '@/context/ConfirmationContext';
import { seedDemoStorage } from '../helpers/seedDemoStorage';

function TestWalletApp() {
  const { cards } = useFinance();
  return (
    <div>
      <div data-testid="cards-count">{cards.length}</div>
      <div data-testid="primary-card-name">{cards[0]?.name}</div>
      <div data-testid="primary-card-number">{cards[0]?.cardNumber}</div>
      <WalletCardsWidget />
      <AddCardModal />
    </div>
  );
}

function TestWrapper() {
  return (
    <ToastProvider>
      <ConfirmationProvider>
        <FinanceProvider>
          <TestWalletApp />
        </FinanceProvider>
      </ConfirmationProvider>
    </ToastProvider>
  );
}

describe('Integration Test: AddCardModal & WalletCardsWidget', () => {
  beforeEach(() => {
    localStorage.clear();
    seedDemoStorage();
  });

  it('opens modal, validates card number and name, and adds valid card to wallet', async () => {
    render(<TestWrapper />);

    // Default cards should exist
    expect(screen.getByTestId('cards-count').textContent).toBe('3');

    // Click "Add New Card +"
    const addCardBtn = screen.getByRole('button', { name: /add new card/i });
    fireEvent.click(addCardBtn);

    // Dialog should open as native <dialog>
    const dialogEl = screen.getByRole('dialog');
    expect(dialogEl.tagName).toBe('DIALOG');
    const modalHeading = await screen.findByRole('heading', { name: /add new card/i });
    expect(modalHeading).toBeInTheDocument();

    const numberInput = screen.getByLabelText(/card number/i);
    const nameInput = screen.getByLabelText(/cardholder name/i);
    const expiryInput = screen.getByLabelText(/expiry/i);
    const submitBtn = screen.getByRole('button', { name: /save card to wallet/i });

    // 1. Test validation failure on empty/short card number
    fireEvent.change(numberInput, { target: { value: '1234' } });
    fireEvent.click(submitBtn);

    // Error message should appear for card number (both inline alert and toast notification)
    await waitFor(() => {
      expect(screen.getAllByText(/card number must be exactly 16 digits/i).length).toBeGreaterThanOrEqual(1);
    });

    // 2. Test validation failure on invalid cardholder name (contains numbers)
    fireEvent.change(nameInput, { target: { value: 'John123' } });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getAllByText(/name can only contain letters/i).length).toBeGreaterThanOrEqual(1);
    });

    // 3. Enter valid inputs including custom expiry
    fireEvent.change(nameInput, { target: { value: 'Maria Santos' } });
    fireEvent.change(numberInput, { target: { value: '4532 1122 3344 5566' } });
    fireEvent.change(expiryInput, { target: { value: '11/30' } });

    // Submit form
    fireEvent.click(submitBtn);

    // Modal should close
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: /add new card/i })).not.toBeInTheDocument();
    });

    // Cards count should increase to 4
    expect(screen.getByTestId('cards-count').textContent).toBe('4');
    expect(screen.getByTestId('primary-card-name').textContent).toBe('MARIA SANTOS');
    expect(screen.getByTestId('primary-card-number').textContent).toBe('4532 1122 3344 5566');
  });

  it('rejects offensive cardholder names and dummy test numbers with clear feedback', async () => {
    render(<TestWrapper />);

    // Click "Add New Card +"
    const addCardBtn = screen.getByRole('button', { name: /add new card/i });
    fireEvent.click(addCardBtn);

    const numberInput = screen.getByLabelText(/card number/i);
    const nameInput = screen.getByLabelText(/cardholder name/i);
    const submitBtn = screen.getByRole('button', { name: /save card to wallet/i });

    // 1. Test offensive cardholder name rejection
    fireEvent.change(nameInput, { target: { value: 'NIGGER' } });
    fireEvent.change(numberInput, { target: { value: '4532 1122 3344 5566' } });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getAllByText(/inappropriate or offensive/i).length).toBeGreaterThanOrEqual(1);
    });

    // 2. Test invalid card network prefix / repeating sequence (1234 1234 1234 1234)
    fireEvent.change(nameInput, { target: { value: 'Jeffrey Mongaya' } });
    fireEvent.change(numberInput, { target: { value: '1234 1234 1234 1234' } });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getAllByText(/invalid card network/i).length).toBeGreaterThanOrEqual(1);
    });
  });
});
