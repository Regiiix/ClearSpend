import React from 'react';
import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { SecurityCard } from '@/components/dashboard/SecurityCard';
import { SecurityModal } from '@/components/modals/SecurityModal';
import { WalletCardsWidget } from '@/components/dashboard/WalletCardsWidget';
import { BalanceTrajectoryCard } from '@/components/dashboard/BalanceTrajectoryCard';
import { TransfersWidget } from '@/components/dashboard/TransfersWidget';
import { FinanceProvider, useFinance } from '@/context/FinanceContext';
import { ToastProvider } from '@/context/ToastContext';
import { ConfirmationProvider } from '@/context/ConfirmationContext';
import { seedDemoStorage } from '../helpers/seedDemoStorage';

// Mock ResizeObserver for Recharts in jsdom
beforeAll(() => {
  global.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };

  Object.assign(navigator, {
    clipboard: {
      writeText: vi.fn().mockResolvedValue(undefined),
    },
  });
});

function TestDashboardWrapper() {
  const { isPrivacyMode, securityPin, unlockApp } = useFinance();
  const [unlockResult, setUnlockResult] = React.useState<string>('pending');
  return (
    <div>
      <div data-testid="privacy-status">{isPrivacyMode ? 'masked' : 'visible'}</div>
      <div data-testid="pin-status">{securityPin || 'none'}</div>
      <div data-testid="unlock-result">{unlockResult}</div>
      <button
        type="button"
        onClick={async () => {
          const bad = await unlockApp('9999');
          const good = await unlockApp('1234');
          setUnlockResult(!bad && good ? 'verified' : 'failed');
        }}
      >
        Verify PIN Hash
      </button>
      <SecurityCard />
      <SecurityModal />
      <WalletCardsWidget />
      <BalanceTrajectoryCard />
      <TransfersWidget />
    </div>
  );
}

function renderComponent() {
  return render(
    <ToastProvider>
      <ConfirmationProvider>
        <FinanceProvider>
          <TestDashboardWrapper />
        </FinanceProvider>
      </ConfirmationProvider>
    </ToastProvider>
  );
}

describe('Dashboard Interactive Features & Feedback Integration Tests', () => {
  beforeEach(() => {
    localStorage.clear();
    seedDemoStorage();
  });

  it('handles SecurityModal: validation failure on mismatch/length and success on valid PIN', async () => {
    renderComponent();

    // 1. Open Security Modal
    const updateSecurityBtn = screen.getByRole('button', { name: /update your security/i });
    fireEvent.click(updateSecurityBtn);

    const modalTitle = await screen.findByRole('heading', { name: /security & privacy preferences/i });
    expect(modalTitle).toBeInTheDocument();

    const savePinBtn = screen.getByRole('button', { name: /save security pin/i });
    const newPinInput = screen.getByLabelText(/new 4-digit pin/i);
    const confirmPinInput = screen.getByLabelText(/confirm 4-digit pin/i);

    // 2. Test empty submission failure
    fireEvent.click(savePinBtn);
    await waitFor(() => {
      expect(screen.getByText(/please enter and confirm your 4-digit pin/i)).toBeInTheDocument();
    });

    // 3. Test short PIN failure (< 4 digits)
    fireEvent.change(newPinInput, { target: { value: '12' } });
    fireEvent.change(confirmPinInput, { target: { value: '12' } });
    fireEvent.click(savePinBtn);
    await waitFor(() => {
      expect(screen.getByText(/pin must be exactly 4 numeric digits/i)).toBeInTheDocument();
    });

    // 4. Test mismatch failure
    fireEvent.change(newPinInput, { target: { value: '1234' } });
    fireEvent.change(confirmPinInput, { target: { value: '5678' } });
    fireEvent.click(savePinBtn);
    await waitFor(() => {
      expect(screen.getByText(/pin confirmation does not match/i)).toBeInTheDocument();
    });

    // 5. Test valid matching PIN submission
    fireEvent.change(confirmPinInput, { target: { value: '1234' } });
    fireEvent.click(savePinBtn);

    await waitFor(() => {
      expect(screen.getByText(/security pin set successfully!/i)).toBeInTheDocument();
    });
    expect(screen.getByTestId('pin-status').textContent).toMatch(/^sha256:/);
    expect(screen.getByTestId('pin-status').textContent).not.toBe('1234');

    fireEvent.click(screen.getByRole('button', { name: /verify pin hash/i }));
    await waitFor(() => {
      expect(screen.getByTestId('unlock-result').textContent).toBe('verified');
    });
  });

  it('handles Privacy Shield toggle: masks balances and triggers status change', async () => {
    renderComponent();

    expect(screen.getByTestId('privacy-status').textContent).toBe('visible');

    // Click Privacy Shield toggle button on SecurityCard
    const privacyBtn = screen.getByTitle(/click to toggle privacy shield/i);
    fireEvent.click(privacyBtn);

    await waitFor(() => {
      expect(screen.getByTestId('privacy-status').textContent).toBe('masked');
    });

    // Balances across BalanceTrajectoryCard and TransfersWidget should show masked symbol ••••••
    expect(screen.getAllByText(/₱••••••/).length).toBeGreaterThanOrEqual(1);
  });

  it('handles BalanceTrajectoryCard timeframe switching with active feedback', async () => {
    renderComponent();

    // Click "Weekly" tab
    const weeklyTab = screen.getByRole('tab', { name: /weekly/i });
    fireEvent.click(weeklyTab);
    expect(weeklyTab).toHaveAttribute('aria-selected', 'true');

    // Click "Yearly" tab
    const yearlyTab = screen.getByRole('tab', { name: /yearly/i });
    fireEvent.click(yearlyTab);
    expect(yearlyTab).toHaveAttribute('aria-selected', 'true');
  });

  it('handles TransfersWidget item clicks with pre-filled feedback', async () => {
    renderComponent();

    const transferItems = screen.getAllByRole('button', { name: /to |from /i });
    expect(transferItems.length).toBeGreaterThan(0);

    // Click first transfer
    fireEvent.click(transferItems[0]);

    // Should trigger toast feedback or open modal
    await waitFor(() => {
      expect(
        screen.getByText(/viewing transaction/i)
      ).toBeInTheDocument();
    });
  });

  it('restores a deleted wallet card via the Undo toast action', async () => {
    renderComponent();

    const removeBtn = screen.getByRole('button', { name: /remove card/i });
    fireEvent.click(removeBtn);

    const dialog = await screen.findByRole('dialog');
    const confirmRemoveBtn = within(dialog).getByRole('button', { name: /^remove card$/i });
    fireEvent.click(confirmRemoveBtn);

    const undoBtn = await screen.findByRole('button', { name: /undo/i });
    fireEvent.click(undoBtn);

    await waitFor(() => {
      expect(screen.getByText(/card restored/i)).toBeInTheDocument();
    });
  });
});
