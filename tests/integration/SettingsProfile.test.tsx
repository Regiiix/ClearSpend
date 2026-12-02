import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import SettingsPage from '@/app/settings/page';
import { FinanceProvider } from '@/context/FinanceContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastProvider } from '@/context/ToastContext';
import { ConfirmationProvider } from '@/context/ConfirmationContext';

function SettingsWrapper() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <ConfirmationProvider>
          <FinanceProvider>
            <SettingsPage />
          </FinanceProvider>
        </ConfirmationProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

describe('Integration Test: Settings Profile Notification', () => {
  it('displays a prominent success notification banner upon saving profile changes', async () => {
    render(<SettingsWrapper />);

    // Find name and email inputs
    const nameInput = screen.getByLabelText(/full name/i);
    expect(nameInput).toBeInTheDocument();

    // Change profile name
    fireEvent.change(nameInput, { target: { value: 'Maria Santos' } });

    // Submit the profile form
    const saveBtn = screen.getByRole('button', { name: /save profile information/i });
    fireEvent.click(saveBtn);

    // Verify prominent success banner appears
    const successBannerHeading = await screen.findByText(/profile updated successfully!/i);
    expect(successBannerHeading).toBeInTheDocument();
    expect(screen.getAllByText(/maria santos/i).length).toBeGreaterThanOrEqual(1);

    // Verify button text updates
    expect(screen.getByText(/changes saved!/i)).toBeInTheDocument();

    // Verify toast is also delivered
    expect(screen.getByText(/your user profile details have been updated/i)).toBeInTheDocument();
  });
});
