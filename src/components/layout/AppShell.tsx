'use client';

import React from 'react';
import { Sidebar } from './Sidebar';
import { BottomNav } from './BottomNav';
import { TopHeader } from './TopHeader';
import { TransactionModal } from '@/components/transactions/TransactionModal';
import { AddCardModal } from '@/components/modals/AddCardModal';
import { SecurityModal } from '@/components/modals/SecurityModal';

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground flex antialiased">
      {/* WCAG 2.1 AA Skip Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2.5 focus:bg-primary focus:text-primary-foreground focus:rounded-full focus:shadow-2xl focus:ring-2 focus:ring-offset-2 focus:ring-primary font-semibold text-sm transition-all"
      >
        Skip to main content
      </a>

      {/* Floating Vertical Capsule Sidebar Dock (Desktop) */}
      <Sidebar />

      {/* Main Content Viewport */}
      <div className="flex-1 flex flex-col min-w-0 px-4 sm:px-6 md:px-8 py-4 sm:py-6 max-w-7xl mx-auto w-full">
        {/* Top Header matching reference design */}
        <TopHeader />

        {/* Dynamic Route Content */}
        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 pb-24 md:pb-8 focus:outline-none"
        >
          {children}
        </main>
      </div>

      {/* Mobile Floating Capsule Dock */}
      <BottomNav />

      {/* Global Transaction Modal */}
      <TransactionModal />

      {/* Global Add Card Modal */}
      <AddCardModal />

      {/* Global Security & Privacy Modal */}
      <SecurityModal />
    </div>
  );
}
