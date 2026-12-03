'use client';

import React, { useRef, useState } from 'react';
import { useFinance, DEFAULT_USER_PROFILE } from '@/context/FinanceContext';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import { useConfirmation } from '@/context/ConfirmationContext';
import { CURRENCIES } from '@/lib/constants';
import { Currency } from '@/lib/types';
import {
  Moon,
  Sun,
  Coins,
  Download,
  Upload,
  RotateCcw,
  User,
  Check,
  CheckCircle2,
  X,
  AlertCircle,
  Sparkles,
  ShieldCheck,
  Database,
  Trash2,
  FileSpreadsheet,
} from 'lucide-react';

export default function SettingsPage() {
  const {
    currency,
    setCurrency,
    userProfile,
    updateUserProfile,
    resetToSampleData,
    clearAllData,
    exportDataJSON,
    exportTransactionsCSV,
    importDataJSON,
    transactions,
    budgetGoals,
  } = useFinance();

  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();
  const { confirmAction } = useConfirmation();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [profileForm, setProfileForm] = useState({
    name: userProfile.name,
    email: userProfile.email,
    greetingSubtitle: userProfile.greetingSubtitle,
  });

  const [saveSuccessNotification, setSaveSuccessNotification] = useState<{
    name: string;
    email: string;
  } | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [isSavedRecently, setIsSavedRecently] = useState(false);

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileForm.name.trim() || !profileForm.email.trim()) {
      setProfileError('Please provide both your name and a valid email address.');
      showToast({
        title: 'Profile Update Failed',
        description: 'Name and email are required fields.',
        type: 'error',
      });
      return;
    }

    setProfileError(null);
    updateUserProfile(profileForm);
    setSaveSuccessNotification({
      name: profileForm.name,
      email: profileForm.email,
    });
    setIsSavedRecently(true);

    setTimeout(() => {
      setIsSavedRecently(false);
    }, 3500);
  };

  const handleResetProfile = () => {
    confirmAction({
      title: 'Reset Profile to Defaults?',
      description:
        'This will reset your display name, email, and greeting subtitle back to default values.',
      confirmLabel: 'Reset Profile',
      cancelLabel: 'Keep Current',
      isDestructive: false,
      onConfirm: () => {
        setProfileForm({
          name: DEFAULT_USER_PROFILE.name,
          email: DEFAULT_USER_PROFILE.email,
          greetingSubtitle: DEFAULT_USER_PROFILE.greetingSubtitle,
        });
        updateUserProfile(DEFAULT_USER_PROFILE);
        setProfileError(null);
        setSaveSuccessNotification(null);
        showToast({
          title: 'Profile Reset',
          description: 'Profile has been reset to defaults.',
          type: 'info',
        });
      },
    });
  };

  const handleExportJSON = () => {
    try {
      const jsonStr = exportDataJSON();
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `clearspend-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      showToast({
        title: 'Backup Exported Successfully',
        description: `Exported ${transactions.length} transactions and ${budgetGoals.length} budget limits.`,
        type: 'success',
      });
    } catch {
      showToast({
        title: 'Export Failed',
        description: 'Could not generate export file. Please try again.',
        type: 'error',
      });
    }
  };

  const handleExportCSV = () => {
    try {
      const csvStr = exportTransactionsCSV();
      const blob = new Blob([csvStr], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `clearspend-transactions-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      showToast({
        title: 'CSV Exported Successfully',
        description: `Exported ${transactions.length} transactions as a spreadsheet CSV.`,
        type: 'success',
      });
    } catch {
      showToast({
        title: 'Export Failed',
        description: 'Could not generate CSV file. Please try again.',
        type: 'error',
      });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (!content) {
        showToast({
          title: 'Import Failed',
          description: 'The selected file is empty.',
          type: 'error',
        });
        return;
      }

      try {
        const parsed = JSON.parse(content);
        const txCount = Array.isArray(parsed.transactions) ? parsed.transactions.length : 0;
        const bgCount = Array.isArray(parsed.budgetGoals) ? parsed.budgetGoals.length : 0;

        confirmAction({
          title: 'Import Backup Records?',
          description: `Found ${txCount} transactions and ${bgCount} budget targets in this backup. Do you want to apply these records?`,
          confirmLabel: 'Apply Backup',
          cancelLabel: 'Cancel',
          isDestructive: false,
          onConfirm: () => {
            const success = importDataJSON(content);
            if (!success) {
              showToast({
                title: 'Import Failed',
                description: 'The backup file structure is invalid or incompatible.',
                type: 'error',
              });
            }
          },
        });
      } catch {
        showToast({
          title: 'Import Failed',
          description: 'The selected file contains corrupted or invalid JSON format.',
          type: 'error',
        });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetWithConfirmation = () => {
    confirmAction({
      title: 'Reload Default Sample Data?',
      description: 'This will replace your current records with the default Philippine Peso (₱) sample data. Any custom transactions and budget limits will be overwritten.',
      confirmLabel: 'Reload Sample Data',
      cancelLabel: 'Cancel',
      isDestructive: true,
      onConfirm: () => {
        resetToSampleData();
      },
    });
  };

  const handleClearAllWithConfirmation = () => {
    confirmAction({
      title: 'Clear All Records & Start Empty?',
      description: 'This will remove all transactions and budget targets so you can start with a clean slate. Export a backup first if you want to keep a copy.',
      confirmLabel: 'Clear All Data',
      cancelLabel: 'Keep Data',
      isDestructive: true,
      onConfirm: () => {
        clearAllData();
      },
    });
  };

  const handleCurrencySelect = (c: Currency) => {
    if (c.code === currency.code) return;
    setCurrency(c, { showUndo: true });
  };

  const initials =
    (profileForm.name || userProfile.name)
      .split(' ')
      .filter(Boolean)
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'JM';

  return (
    <div className="space-y-6 sm:space-y-7 w-full animate-in fade-in duration-200">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
          Settings & Profile
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-1">
          Customize your profile identity, currency formatting, interface themes, and manage stored records.
        </p>
      </div>

      {/* TOP ROW: Profile Form (8 cols) + Live Identity Preview Card (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section
          id="profile"
          aria-labelledby="profile-settings-heading"
          className="lg:col-span-8 p-6 sm:p-7 rounded-3xl bg-card shadow-soft-card border border-black/5 dark:border-white/5 space-y-4 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-1.5 rounded-lg bg-[#315446]/10 text-[#315446] dark:text-[#7A9A8B]">
                <User className="w-4 h-4" aria-hidden="true" />
              </span>
              <h2 id="profile-settings-heading" className="text-base font-bold text-foreground">
                User Profile Customization
              </h2>
            </div>
            <p className="text-xs text-muted-foreground">
              Configure the name, email, and header greeting displayed across your dashboard and profile card.
            </p>
          </div>

          {profileError && (
            <div
              role="alert"
              className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700 text-rose-950 dark:text-rose-100 flex items-center gap-2.5 text-xs font-semibold animate-in fade-in duration-150"
            >
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" aria-hidden="true" />
              <span>{profileError}</span>
            </div>
          )}

          {saveSuccessNotification && (
            <div
              role="status"
              aria-live="polite"
              className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 text-emerald-950 dark:text-emerald-100 flex items-start justify-between gap-3 shadow-sm animate-in fade-in slide-in-from-top-1 duration-200"
            >
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                  <CheckCircle2 className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-extrabold text-xs sm:text-sm text-emerald-950 dark:text-emerald-100">
                    Profile Updated Successfully!
                  </p>
                  <p className="text-xs text-emerald-800 dark:text-emerald-300 mt-0.5">
                    Your identity has been updated to <strong className="font-bold underline">{saveSuccessNotification.name}</strong> ({saveSuccessNotification.email}). The changes are live across your dashboard and navigation.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSaveSuccessNotification(null)}
                className="p-2 rounded-lg text-emerald-800 hover:text-emerald-950 dark:text-emerald-300 dark:hover:text-emerald-100 hover:bg-emerald-100 dark:hover:bg-emerald-900 transition-colors touch-target flex items-center justify-center"
                aria-label="Dismiss success notification"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}

          <form onSubmit={handleProfileSubmit} className="space-y-4 pt-1 flex-1 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="user-name" className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="user-name"
                    type="text"
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    className="w-full px-4 py-2.5 bg-background border border-border rounded-2xl text-sm font-medium text-foreground focus-visible:ring-2 focus-visible:ring-primary focus:outline-none touch-target"
                    placeholder="e.g. Jeffrey Mongaya"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="user-email" className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="user-email"
                    type="email"
                    value={profileForm.email}
                    onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                    className="w-full px-4 py-2.5 bg-background border border-border rounded-2xl text-sm font-medium text-foreground focus-visible:ring-2 focus-visible:ring-primary focus:outline-none touch-target"
                    placeholder="e.g. jeffreymongaya2@gmail.com"
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="user-greeting" className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                  Header Subtitle / Greeting Message
                </label>
                <input
                  id="user-greeting"
                  type="text"
                  value={profileForm.greetingSubtitle}
                  onChange={(e) => setProfileForm({ ...profileForm, greetingSubtitle: e.target.value })}
                  className="w-full px-4 py-2.5 bg-background border border-border rounded-2xl text-sm font-medium text-foreground focus-visible:ring-2 focus-visible:ring-primary focus:outline-none touch-target"
                  placeholder="e.g. Track your spending, budgets, and cash flow at a glance"
                  required
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-border">
              <button
                type="submit"
                className={`inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-xs font-bold shadow-md transition-all active:scale-95 touch-target focus-visible:ring-2 focus-visible:ring-primary ${
                  isSavedRecently
                    ? 'bg-emerald-600 text-white shadow-emerald-600/20'
                    : 'bg-[#315446] hover:bg-[#264338] text-white'
                }`}
              >
                <Check className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                <span>{isSavedRecently ? 'Changes Saved!' : 'Save Profile Information'}</span>
              </button>

              <button
                type="button"
                onClick={handleResetProfile}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl border border-border bg-card hover:bg-secondary text-muted-foreground hover:text-foreground text-xs font-semibold shadow-sm transition-colors touch-target focus-visible:ring-2 focus-visible:ring-primary"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset Profile Defaults</span>
              </button>
            </div>
          </form>
        </section>

        {/* Live Identity Preview Card */}
        <aside
          aria-label="Live Profile Card Preview"
          className="lg:col-span-4 p-6 sm:p-7 rounded-3xl bg-card shadow-soft-card border border-black/5 dark:border-white/5 flex flex-col justify-between text-center"
        >
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#315446] dark:text-[#7A9A8B]" aria-hidden="true" />
                Card Preview
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />
                Live Sync
              </span>
            </div>

            <div className="relative mb-3 flex justify-center">
              <div className="w-20 h-20 rounded-full bg-[#E8EFEA] dark:bg-[#25332C] p-1.5 shadow-sm">
                <div className="w-full h-full rounded-full bg-[#3D6657] text-white flex items-center justify-center text-xl font-extrabold shadow-inner overflow-hidden">
                  <span className="select-none tracking-wider">{initials}</span>
                </div>
              </div>
            </div>

            <h3 className="text-base font-bold text-foreground tracking-tight">
              {profileForm.name || 'Jeffrey Mongaya'}
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              {profileForm.email || 'jeffreymongaya2@gmail.com'}
            </p>

            <div className="mt-4 p-3 rounded-2xl bg-secondary/50 border border-border text-left">
              <p className="text-[10px] font-semibold uppercase text-muted-foreground tracking-wider mb-1">
                Header Greeting Subtitle
              </p>
              <p className="text-xs font-medium text-foreground italic leading-relaxed">
                &ldquo;{profileForm.greetingSubtitle || DEFAULT_USER_PROFILE.greetingSubtitle}&rdquo;
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 w-full pt-4 mt-4 border-t border-border tabular-nums">
            <div>
              <span className="text-[10px] text-muted-foreground uppercase font-medium block">Records</span>
              <span className="text-base font-bold text-foreground">{transactions.length}</span>
            </div>
            <div>
              <span className="text-[10px] text-muted-foreground uppercase font-medium block">Budgets</span>
              <span className="text-base font-bold text-foreground">{budgetGoals.length}</span>
            </div>
            <div>
              <span className="text-[10px] text-muted-foreground uppercase font-medium block">Currency</span>
              <span className="text-base font-bold text-foreground">{currency.code}</span>
            </div>
          </div>
        </aside>
      </div>

      {/* MIDDLE ROW: Currency Selector (7 cols) + Interface Theme (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* 2. Currency Selector (Instant switch + Undo toast) */}
        <section
          aria-labelledby="currency-settings-heading"
          className="lg:col-span-7 p-6 sm:p-7 rounded-3xl bg-card shadow-soft-card border border-black/5 dark:border-white/5 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-1.5 rounded-lg bg-[#315446]/10 text-[#315446] dark:text-[#7A9A8B]">
                <Coins className="w-4 h-4" aria-hidden="true" />
              </span>
              <h2 id="currency-settings-heading" className="text-base font-bold text-foreground">
                Currency Formatting (Default: Philippine Peso ₱)
              </h2>
            </div>
            <p className="text-xs text-muted-foreground mb-4">
              Choose the currency symbol and code used across all balances, transaction ledgers, and budget targets.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {CURRENCIES.map((c) => {
                const isSelected = currency.code === c.code;
                return (
                  <button
                    key={c.code}
                    type="button"
                    aria-label={`Switch to ${c.name}`}
                    aria-pressed={isSelected}
                    onClick={() => handleCurrencySelect(c)}
                    className={`p-3 rounded-2xl border text-left text-xs font-medium transition-all touch-target flex flex-col justify-between ${
                      isSelected
                        ? 'border-[#315446] bg-[#315446]/10 text-[#315446] dark:text-[#9DC1B1] dark:border-[#4C7B68] font-bold shadow-sm'
                        : 'border-border bg-card hover:bg-secondary text-foreground'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-bold">{c.symbol}</span>
                      {c.code === 'PHP' && (
                        <span className="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded bg-[#315446] text-white">
                          Default
                        </span>
                      )}
                    </div>
                    <span className="truncate text-muted-foreground mt-1">{c.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3. Theme Selection */}
        <section
          aria-labelledby="theme-settings-heading"
          className="lg:col-span-5 p-6 sm:p-7 rounded-3xl bg-card shadow-soft-card border border-black/5 dark:border-white/5 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-1.5 rounded-lg bg-[#315446]/10 text-[#315446] dark:text-[#7A9A8B]">
                <Sun className="w-4 h-4" aria-hidden="true" />
              </span>
              <h2 id="theme-settings-heading" className="text-base font-bold text-foreground">
                Interface Theme
              </h2>
            </div>
            <p className="text-xs text-muted-foreground mb-4">
              Choose between warm stone cream light mode or warm charcoal dark mode.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setTheme('light');
                  showToast({ title: 'Theme Updated', description: 'Switched to Light Mode', type: 'info' });
                }}
                aria-pressed={theme === 'light'}
                className={`flex flex-col items-start gap-2 p-4 rounded-2xl border text-left transition-all touch-target ${
                  theme === 'light'
                    ? 'border-[#315446] bg-[#315446]/10 text-[#315446] shadow-sm'
                    : 'border-border bg-card text-muted-foreground hover:bg-secondary'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <Sun className="w-5 h-5 text-amber-500" aria-hidden="true" />
                  {theme === 'light' && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#315446] text-white">
                      Active
                    </span>
                  )}
                </div>
                <div>
                  <span className="font-bold text-sm block text-foreground">Light Mode</span>
                  <span className="text-[11px] text-muted-foreground">Warm stone cream (#ECEAE3)</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setTheme('dark');
                  showToast({ title: 'Theme Updated', description: 'Switched to Dark Mode', type: 'info' });
                }}
                aria-pressed={theme === 'dark'}
                className={`flex flex-col items-start gap-2 p-4 rounded-2xl border text-left transition-all touch-target ${
                  theme === 'dark'
                    ? 'border-[#4C7B68] bg-[#4C7B68]/20 text-[#9DC1B1] shadow-sm'
                    : 'border-border bg-card text-muted-foreground hover:bg-secondary'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <Moon className="w-5 h-5 text-sky-400" aria-hidden="true" />
                  {theme === 'dark' && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#4C7B68] text-white">
                      Active
                    </span>
                  )}
                </div>
                <div>
                  <span className="font-bold text-sm block text-foreground">Dark Mode</span>
                  <span className="text-[11px] text-muted-foreground">Warm deep charcoal (#181B19)</span>
                </div>
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* BOTTOM ROW: Data Management & Portability */}
      <section
        aria-labelledby="data-settings-heading"
        className="p-6 sm:p-7 rounded-3xl bg-card shadow-soft-card border border-black/5 dark:border-white/5 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-1.5 rounded-lg bg-[#315446]/10 text-[#315446] dark:text-[#7A9A8B]">
                <Database className="w-4 h-4" aria-hidden="true" />
              </span>
              <h2 id="data-settings-heading" className="text-base font-bold text-foreground">
                Data Management & Portability
              </h2>
            </div>
            <p className="text-xs text-muted-foreground">
              Manage local browser storage, import financial backups, or export your records as JSON or CSV.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#E8F5EC] text-[#247040] dark:bg-[#1C3325] dark:text-[#7DE0A2] border border-emerald-200 dark:border-emerald-800">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Offline-First (Stored Locally)</span>
            </span>
          </div>
        </div>

        {/* 4 Storage & Diagnostics Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
          <div className="p-4 rounded-2xl bg-secondary/40 border border-border">
            <span className="text-[11px] text-muted-foreground uppercase font-semibold block">Stored Transactions</span>
            <span className="text-2xl font-black text-foreground mt-1 block">{transactions.length} Records</span>
            <span className="text-[11px] text-muted-foreground mt-0.5 block">Stored safely on device</span>
          </div>
          <div className="p-4 rounded-2xl bg-secondary/40 border border-border">
            <span className="text-[11px] text-muted-foreground uppercase font-semibold block">Budget Targets</span>
            <span className="text-2xl font-black text-foreground mt-1 block">{budgetGoals.length} Targets</span>
            <span className="text-[11px] text-muted-foreground mt-0.5 block">Active expense limits</span>
          </div>
          <div className="p-4 rounded-2xl bg-secondary/40 border border-border">
            <span className="text-[11px] text-muted-foreground uppercase font-semibold block">Default Currency</span>
            <span className="text-2xl font-black text-foreground mt-1 block">{currency.symbol} ({currency.code})</span>
            <span className="text-[11px] text-muted-foreground mt-0.5 block">{currency.name}</span>
          </div>
          <div className="p-4 rounded-2xl bg-secondary/40 border border-border">
            <span className="text-[11px] text-muted-foreground uppercase font-semibold block">Storage Engine</span>
            <span className="text-2xl font-black text-foreground mt-1 block">Local v2</span>
            <span className="text-[11px] text-muted-foreground mt-0.5 block">Zero tracking & telemetry</span>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleExportJSON}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border bg-card hover:bg-secondary text-foreground text-xs font-semibold shadow-sm transition-colors touch-target focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Export Backup (JSON)</span>
            </button>

            <button
              type="button"
              onClick={handleExportCSV}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border bg-card hover:bg-secondary text-foreground text-xs font-semibold shadow-sm transition-colors touch-target focus-visible:ring-2 focus-visible:ring-primary"
            >
              <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
              <span>Export CSV (Transactions)</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border bg-card hover:bg-secondary text-foreground text-xs font-semibold shadow-sm transition-colors touch-target focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Upload className="w-4 h-4" aria-hidden="true" />
              <span>Import Records</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleFileChange}
              className="hidden"
              aria-hidden="true"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleResetWithConfirmation}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/20 text-rose-700 dark:text-rose-300 text-xs font-semibold hover:bg-rose-100/50 dark:hover:bg-rose-950/40 transition-colors touch-target focus-visible:ring-2 focus-visible:ring-rose-500"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Reload Sample Data (PHP)</span>
            </button>

            <button
              type="button"
              onClick={handleClearAllWithConfirmation}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-100/60 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 text-xs font-semibold hover:bg-rose-200/60 dark:hover:bg-rose-950/70 transition-colors touch-target focus-visible:ring-2 focus-visible:ring-rose-500"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span>Clear All Data</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
