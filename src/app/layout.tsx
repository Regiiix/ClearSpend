import type { Metadata, Viewport } from 'next';
import './globals.css';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastProvider } from '@/context/ToastContext';
import { FinanceProvider } from '@/context/FinanceContext';
import { ConfirmationProvider } from '@/context/ConfirmationContext';
import { AppShell } from '@/components/layout/AppShell';

export const metadata: Metadata = {
  title: {
    default: 'ClearSpend | Personal Budget & Financial Records',
    template: '%s | ClearSpend',
  },
  description:
    'A minimalist personal finance and ledger application designed for clear budgeting, expense tracking, and frictionless record keeping.',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '32x32' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    shortcut: '/favicon.ico',
    apple: '/icon.svg',
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ECEAE3' },
    { media: '(prefers-color-scheme: dark)', color: '#181B19' },
  ],
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans antialiased bg-background text-foreground selection:bg-primary/20">
        <ThemeProvider>
          <ToastProvider>
            <ConfirmationProvider>
              <FinanceProvider>
                <AppShell>{children}</AppShell>
              </FinanceProvider>
            </ConfirmationProvider>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
