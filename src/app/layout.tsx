import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastProvider } from '@/context/ToastContext';
import { FinanceProvider } from '@/context/FinanceContext';
import { ConfirmationProvider } from '@/context/ConfirmationContext';
import { AppShell } from '@/components/layout/AppShell';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'ClearSpend | Personal Budget & Financial Records',
    template: '%s | ClearSpend',
  },
  description:
    'A minimalist personal finance and ledger application designed for clear budgeting, expense tracking, and frictionless record keeping.',
  manifest: '/manifest.json',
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

const themeInitScript = `(function(){try{var s=localStorage.getItem('budget_theme');var d=s==='dark'||(!s&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={plusJakartaSans.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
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
