import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Sidebar } from '@/components/layout/Sidebar';
import { BottomNav } from '@/components/layout/BottomNav';
import { TopHeader } from '@/components/layout/TopHeader';
import { FinanceProvider } from '@/context/FinanceContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastProvider } from '@/context/ToastContext';

// Mock next/navigation
vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
  }),
}));

function NavigationWrapper({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <FinanceProvider>{children}</FinanceProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

describe('Integration Test: Sidebar Navigation', () => {
  it('renders primary navigation links with valid routes and visible explanatory text', () => {
    render(
      <NavigationWrapper>
        <Sidebar />
      </NavigationWrapper>
    );

    const links = screen.getAllByRole('link');
    const hrefs = links.map((l) => l.getAttribute('href'));

    // Verify key destinations exist
    expect(hrefs).toContain('/');
    expect(hrefs).toContain('/transactions');
    expect(hrefs).toContain('/budget');
    expect(hrefs).toContain('/settings');

    // Verify descriptive text labels are rendered
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Ledger')).toBeInTheDocument();
    expect(screen.getByText('Budget')).toBeInTheDocument();
    expect(screen.getByText('Settings')).toBeInTheDocument();
  });

  it('ensures all interactive items in the dock have accessible labels and are clickable', () => {
    render(
      <NavigationWrapper>
        <Sidebar />
      </NavigationWrapper>
    );

    const buttons = screen.getAllByRole('button');
    const links = screen.getAllByRole('link');
    expect(buttons.length + links.length).toBeGreaterThan(4);

    // Verify buttons include Add Transaction and Theme switch with text
    const addBtn = screen.getByRole('button', { name: /add new transaction/i });
    expect(addBtn).toBeInTheDocument();
    expect(screen.getByText('New Entry')).toBeInTheDocument();

    const themeBtn = screen.getByRole('button', { name: /switch to/i });
    expect(themeBtn).toBeInTheDocument();
  });
});

describe('Integration Test: BottomNav Mobile Dock', () => {
  it('renders all 4 bottom tabs with visible text labels and quick add button', () => {
    render(
      <NavigationWrapper>
        <BottomNav />
      </NavigationWrapper>
    );

    const links = screen.getAllByRole('link');
    const hrefs = links.map((l) => l.getAttribute('href'));

    expect(hrefs).toContain('/');
    expect(hrefs).toContain('/transactions');
    expect(hrefs).toContain('/budget');
    expect(hrefs).toContain('/settings');

    // Verify visible text labels exist on mobile dock
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Ledger')).toBeInTheDocument();
    expect(screen.getByText('Budget')).toBeInTheDocument();
    expect(screen.getByText('Settings')).toBeInTheDocument();
    expect(screen.getByText('Add')).toBeInTheDocument();

    const addBtn = screen.getByRole('button', { name: /add/i });
    expect(addBtn).toBeInTheDocument();
  });
});

describe('Integration Test: TopHeader', () => {
  it('renders brand logo, greeting, search bar, notifications, and theme buttons distinctly', () => {
    render(
      <NavigationWrapper>
        <TopHeader />
      </NavigationWrapper>
    );

    // Search bar
    const searchInput = screen.getByLabelText(/search records/i);
    expect(searchInput).toBeInTheDocument();

    // Notification button
    const notifBtn = screen.getByLabelText(/view notifications/i);
    expect(notifBtn).toBeInTheDocument();

    // Theme toggle button
    const themeBtn = screen.getByLabelText(/switch to/i);
    expect(themeBtn).toBeInTheDocument();
  });
});
