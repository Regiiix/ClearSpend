'use client';

import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import * as z from 'zod';
import {
  Transaction,
  BudgetGoal,
  Currency,
  UserProfile,
  WalletCard,
  Account,
  SavingsGoal,
  RecurringRule,
  RecurringFrequency,
  CategoryDefinition,
} from '@/lib/types';
import {
  INITIAL_TRANSACTIONS,
  INITIAL_BUDGET_GOALS,
  INITIAL_CARDS,
  INITIAL_ACCOUNTS,
  INITIAL_SAVINGS_GOALS,
  INITIAL_RECURRING_RULES,
  CURRENCIES,
  CATEGORIES,
} from '@/lib/constants';
import { isOffensiveTerm, validateCardholderName, validateCardNumber } from '@/lib/validation';
import { hashPin, verifyPin, calculateLocalStorageUsage, StorageUsageStats } from '@/lib/security';
import { parseTransactionsCSV } from '@/lib/csv';
import { useToast } from './ToastContext';

const LEGACY_SUBTITLE = 'Explore information and activity about your property';

export const DEFAULT_USER_PROFILE: UserProfile = {
  name: 'Alex Rivera',
  email: 'hello@clearspend.local',
  avatarUrl: '',
  greetingSubtitle: 'Track your spending, budgets, and cash flow at a glance',
  projectsCount: 26,
  followersCount: 356,
  followingCount: 68,
};

const backupSchema = z.object({
  transactions: z
    .array(
      z.object({
        id: z.string().min(1),
        type: z.enum(['income', 'expense', 'transfer']),
        amount: z.number().positive(),
        category: z.string().min(1),
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        note: z.string().optional(),
        accountId: z.string().optional(),
        toAccountId: z.string().optional(),
      })
    )
    .optional(),
  budgetGoals: z
    .array(
      z.object({
        id: z.string().min(1),
        category: z.string().min(1),
        limitAmount: z.number().positive(),
        currentSpent: z.number().nonnegative().optional(),
      })
    )
    .optional(),
  accounts: z
    .array(
      z.object({
        id: z.string().min(1),
        name: z.string().min(1),
        type: z.enum(['cash', 'bank', 'savings', 'ewallet', 'credit']),
        openingBalance: z.number(),
        last4: z.string().optional(),
        colorScheme: z.enum(['sage', 'dark', 'emerald', 'amber']).optional(),
      })
    )
    .optional(),
  savingsGoals: z
    .array(
      z.object({
        id: z.string().min(1),
        name: z.string().min(1),
        targetAmount: z.number().positive(),
        currentAmount: z.number().nonnegative(),
        targetDate: z.string().optional(),
        accountId: z.string().optional(),
        icon: z.string().optional(),
        color: z.string().optional(),
      })
    )
    .optional(),
  customCategories: z
    .array(
      z.object({
        id: z.string().min(1),
        name: z.string().min(1),
        type: z.enum(['expense', 'income', 'both']),
        icon: z.string().min(1),
        color: z.string().min(1),
      })
    )
    .optional(),
  recurringRules: z
    .array(
      z.object({
        id: z.string().min(1),
        title: z.string().min(1),
        type: z.enum(['income', 'expense']),
        amount: z.number().positive(),
        category: z.string().min(1),
        accountId: z.string().optional(),
        frequency: z.enum(['weekly', 'biweekly', 'monthly']),
        nextDueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        note: z.string().optional(),
        active: z.boolean(),
      })
    )
    .optional(),
  currency: z
    .object({
      code: z.string().min(1),
      symbol: z.string().min(1),
      name: z.string().min(1),
    })
    .optional(),
  userProfile: z
    .object({
      name: z.string().min(1),
      email: z.string().optional(),
      avatarUrl: z.string().optional(),
      greetingSubtitle: z.string().optional(),
    })
    .optional(),
  cards: z
    .array(
      z.object({
        id: z.string().min(1),
        name: z.string().min(1),
        cardNumber: z.string().min(1),
        cardType: z.string().optional(),
        expiryDate: z.string().optional(),
        colorScheme: z.enum(['sage', 'dark', 'emerald', 'amber']).optional(),
      })
    )
    .optional(),
});

function getCurrentMonthISO(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function getTodayISO(): string {
  return new Date().toISOString().split('T')[0];
}

function getPreviousMonthISO(ym: string): string | null {
  if (!/^\d{4}-\d{2}$/.test(ym)) return null;
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function advanceDateByFrequency(dateISO: string, freq: RecurringFrequency): string {
  const [y, m, d] = dateISO.split('-').map(Number);
  if (!y || !m || !d) return getTodayISO();
  const dt = new Date(y, m - 1, d);
  if (freq === 'weekly') {
    dt.setDate(dt.getDate() + 7);
  } else if (freq === 'biweekly') {
    dt.setDate(dt.getDate() + 14);
  } else {
    dt.setMonth(dt.getMonth() + 1);
  }
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export interface MonthlyCashflowPoint {
  month: string;
  label: string;
  income: number;
  expense: number;
  net: number;
}

export interface MonthComparison {
  prevMonth: string | null;
  prevIncome: number;
  prevExpense: number;
  incomeDeltaPct: number | null;
  expenseDeltaPct: number | null;
}

interface FinanceContextType {
  isInitialized: boolean;
  hasCompletedOnboarding: boolean;
  isDemoMode: boolean;
  completeOnboarding: (options: { name: string; currency: Currency; mode: 'fresh' | 'demo' }) => void;
  reopenOnboarding: () => void;
  transactions: Transaction[];
  budgetGoals: BudgetGoal[];
  accounts: Account[];
  accountBalances: Record<string, number>;
  savingsGoals: SavingsGoal[];
  customCategories: CategoryDefinition[];
  allCategories: CategoryDefinition[];
  recurringRules: RecurringRule[];
  dueRecurringRules: RecurringRule[];
  currency: Currency;
  userProfile: UserProfile;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  selectedMonth: string;
  setSelectedMonth: (month: string) => void;
  availableMonths: string[];
  updateUserProfile: (profile: Partial<UserProfile>) => void;
  isAddModalOpen: boolean;
  editingTransaction: Transaction | null;
  setIsAddModalOpen: (open: boolean) => void;
  setEditingTransaction: (tx: Transaction | null) => void;
  openAddModal: (tx?: Transaction) => void;
  closeAddModal: () => void;
  addTransaction: (tx: Omit<Transaction, 'id'>) => void;
  updateTransaction: (id: string, tx: Partial<Transaction>) => void;
  deleteTransaction: (id: string) => void;
  duplicateTransaction: (tx: Transaction) => void;
  bulkDeleteTransactions: (ids: string[]) => void;
  bulkUpdateCategory: (ids: string[], category: string) => void;
  addTransfer: (transfer: {
    fromAccountId: string;
    toAccountId: string;
    amount: number;
    date: string;
    note?: string;
  }) => void;
  undoLastDelete: () => void;
  addAccount: (account: Omit<Account, 'id'>) => void;
  updateAccount: (id: string, updates: Partial<Account>) => void;
  deleteAccount: (id: string) => void;
  addSavingsGoal: (goal: Omit<SavingsGoal, 'id'>) => void;
  updateSavingsGoal: (id: string, updates: Partial<SavingsGoal>) => void;
  deleteSavingsGoal: (id: string) => void;
  contributeToSavingsGoal: (goalId: string, deltaAmount: number) => void;
  addCustomCategory: (cat: Omit<CategoryDefinition, 'id'>) => void;
  deleteCustomCategory: (id: string) => void;
  addRecurringRule: (rule: Omit<RecurringRule, 'id'>) => void;
  updateRecurringRule: (id: string, updates: Partial<RecurringRule>) => void;
  deleteRecurringRule: (id: string) => void;
  logRecurringRule: (ruleId: string) => void;
  logAllDueRecurring: () => void;
  addBudgetGoal: (goal: Omit<BudgetGoal, 'id' | 'currentSpent'>) => void;
  updateBudgetGoal: (id: string, goal: Partial<BudgetGoal>) => void;
  deleteBudgetGoal: (id: string) => void;
  setCurrency: (currency: Currency, options?: { showUndo?: boolean }) => void;
  resetToSampleData: () => void;
  clearAllData: () => void;
  exportDataJSON: () => string;
  exportTransactionsCSV: () => string;
  importDataJSON: (jsonString: string) => boolean;
  importTransactionsCSV: (csvText: string) => { imported: number; skipped: number; error?: string };
  lastBackupAt: string | null;
  storageStats: StorageUsageStats;
  lastAddedTx: Transaction | null;
  clearLastAddedTx: () => void;
  // Legacy cards state & actions (kept for backwards compatibility)
  cards: WalletCard[];
  addCard: (card: Omit<WalletCard, 'id'>) => boolean;
  deleteCard: (id: string) => void;
  setActiveCard: (id: string) => void;
  isAddCardModalOpen: boolean;
  setIsAddCardModalOpen: (open: boolean) => void;
  openAddCardModal: () => void;
  closeAddCardModal: () => void;
  // Security & Privacy Shield state & actions
  isSecurityModalOpen: boolean;
  setIsSecurityModalOpen: (open: boolean) => void;
  openSecurityModal: () => void;
  closeSecurityModal: () => void;
  isPrivacyMode: boolean;
  togglePrivacyMode: () => void;
  securityPin: string | null;
  updateSecurityPin: (pin: string | null) => Promise<void>;
  requirePinOnLaunch: boolean;
  setRequirePinOnLaunch: (require: boolean) => void;
  isAppLocked: boolean;
  lockApp: () => void;
  unlockApp: (pin: string) => Promise<boolean>;
  resetSessionState: () => void;
  // Computed values
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
  previousMonthComparison: MonthComparison;
  monthlyCashflowSeries: MonthlyCashflowPoint[];
  categorySpentMap: Record<string, number>;
  spendingByCategory: {
    name: string;
    amount: number;
    percentage: number;
    color: string;
    count: number;
  }[];
}

const FinanceContext = createContext<FinanceContextType | undefined>(undefined);

const STORAGE_KEYS = {
  TRANSACTIONS: 'budget_app_transactions_v2',
  BUDGETS: 'budget_app_budgets_v2',
  CURRENCY: 'budget_app_currency_v2',
  PROFILE: 'budget_app_user_profile_v2',
  CARDS: 'budget_app_wallet_cards_v1',
  PRIVACY: 'budget_app_privacy_mode_v1',
  PIN: 'budget_app_security_pin_v1',
  PIN_ON_LAUNCH: 'budget_app_pin_on_launch_v1',
  ACCOUNTS: 'budget_app_accounts_v1',
  SAVINGS_GOALS: 'budget_app_savings_goals_v1',
  CUSTOM_CATEGORIES: 'budget_app_custom_categories_v1',
  RECURRING_RULES: 'budget_app_recurring_rules_v1',
  ONBOARDED: 'budget_app_onboarded_v1',
  DEMO_MODE: 'budget_app_demo_mode_v1',
  LAST_BACKUP: 'budget_app_last_backup_v1',
};

const SESSION_KEYS = {
  LOCKED: 'clearspend_locked',
  UNLOCKED: 'clearspend_session_unlocked',
};

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const { showToast } = useToast();

  const [transactions, setTransactions] = useState<Transaction[]>(INITIAL_TRANSACTIONS);
  const [budgetGoals, setBudgetGoals] = useState<BudgetGoal[]>(INITIAL_BUDGET_GOALS);
  const [accounts, setAccounts] = useState<Account[]>(INITIAL_ACCOUNTS);
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>(INITIAL_SAVINGS_GOALS);
  const [customCategories, setCustomCategories] = useState<CategoryDefinition[]>([]);
  const [recurringRules, setRecurringRules] = useState<RecurringRule[]>(INITIAL_RECURRING_RULES);
  const [currency, setCurrencyState] = useState<Currency>(CURRENCIES[0]);
  const [userProfile, setUserProfileState] = useState<UserProfile>(DEFAULT_USER_PROFILE);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonthISO);
  const [isInitialized, setIsInitialized] = useState(false);

  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);
  const [storageStats, setStorageStats] = useState<StorageUsageStats>({
    usedBytes: 0,
    quotaBytes: 5 * 1024 * 1024,
    percentUsed: 0,
  });

  // Legacy cards state
  const [cards, setCards] = useState<WalletCard[]>(INITIAL_CARDS);
  const [isAddCardModalOpen, setIsAddCardModalOpen] = useState(false);
  const openAddCardModal = useCallback(() => setIsAddCardModalOpen(true), []);
  const closeAddCardModal = useCallback(() => setIsAddCardModalOpen(false), []);

  // Security & Privacy Shield state
  const [isSecurityModalOpen, setIsSecurityModalOpen] = useState(false);
  const openSecurityModal = useCallback(() => setIsSecurityModalOpen(true), []);
  const closeSecurityModal = useCallback(() => setIsSecurityModalOpen(false), []);

  const [isPrivacyMode, setIsPrivacyMode] = useState(false);
  const [securityPin, setSecurityPinState] = useState<string | null>(null);
  const [requirePinOnLaunch, setRequirePinOnLaunchState] = useState(false);
  const [isAppLocked, setIsAppLocked] = useState(false);

  // Modal UI state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);

  // Undo stack for deleted transactions
  const [lastDeletedTx, setLastDeletedTx] = useState<{ tx: Transaction; index: number } | null>(null);

  // Newly recorded transaction notification state
  const [lastAddedTx, setLastAddedTx] = useState<Transaction | null>(null);
  const clearLastAddedTx = useCallback(() => setLastAddedTx(null), []);

  const quotaWarnedRef = useRef(false);

  const loadFromLocalStorage = useCallback(() => {
    try {
      const storedTx = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
      const storedBudgets = localStorage.getItem(STORAGE_KEYS.BUDGETS);
      const storedCurrency = localStorage.getItem(STORAGE_KEYS.CURRENCY);
      const storedProfile = localStorage.getItem(STORAGE_KEYS.PROFILE);
      const storedAccounts = localStorage.getItem(STORAGE_KEYS.ACCOUNTS);
      const storedSavings = localStorage.getItem(STORAGE_KEYS.SAVINGS_GOALS);
      const storedCustomCats = localStorage.getItem(STORAGE_KEYS.CUSTOM_CATEGORIES);
      const storedRecurring = localStorage.getItem(STORAGE_KEYS.RECURRING_RULES);
      const storedOnboarded = localStorage.getItem(STORAGE_KEYS.ONBOARDED);
      const storedDemo = localStorage.getItem(STORAGE_KEYS.DEMO_MODE);
      const storedBackup = localStorage.getItem(STORAGE_KEYS.LAST_BACKUP);

      if (storedOnboarded === 'true') {
        setHasCompletedOnboarding(true);
      } else if (storedTx || storedProfile) {
        // Returning user or test harness pre-seeded storage
        setHasCompletedOnboarding(true);
      } else {
        setHasCompletedOnboarding(false);
      }

      setIsDemoMode(storedDemo === 'true');
      setLastBackupAt(storedBackup || null);

      if (storedTx) {
        setTransactions(JSON.parse(storedTx));
      } else {
        setTransactions(INITIAL_TRANSACTIONS);
      }

      if (storedBudgets) {
        setBudgetGoals(JSON.parse(storedBudgets));
      } else {
        setBudgetGoals(INITIAL_BUDGET_GOALS);
      }

      if (storedAccounts) {
        setAccounts(JSON.parse(storedAccounts));
      } else {
        setAccounts(INITIAL_ACCOUNTS);
      }

      if (storedSavings) {
        setSavingsGoals(JSON.parse(storedSavings));
      } else {
        setSavingsGoals(INITIAL_SAVINGS_GOALS);
      }

      if (storedCustomCats) {
        setCustomCategories(JSON.parse(storedCustomCats));
      } else {
        setCustomCategories([]);
      }

      if (storedRecurring) {
        setRecurringRules(JSON.parse(storedRecurring));
      } else {
        setRecurringRules(INITIAL_RECURRING_RULES);
      }

      if (storedCurrency) {
        setCurrencyState(JSON.parse(storedCurrency));
      } else {
        setCurrencyState(CURRENCIES[0]);
      }

      if (storedProfile) {
        try {
          const parsed = JSON.parse(storedProfile);
          if (parsed.name === 'Carlic Bolomboy' || parsed.email === 'carlic@gmai.com') {
            setUserProfileState(DEFAULT_USER_PROFILE);
          } else {
            const sanitizedSubtitle =
              !parsed.greetingSubtitle || parsed.greetingSubtitle === LEGACY_SUBTITLE
                ? DEFAULT_USER_PROFILE.greetingSubtitle
                : parsed.greetingSubtitle;
            setUserProfileState({
              ...DEFAULT_USER_PROFILE,
              ...parsed,
              greetingSubtitle: sanitizedSubtitle,
            });
          }
        } catch {
          setUserProfileState(DEFAULT_USER_PROFILE);
        }
      } else {
        setUserProfileState(DEFAULT_USER_PROFILE);
      }

      const storedCards = localStorage.getItem(STORAGE_KEYS.CARDS);
      if (storedCards) {
        try {
          const parsed = JSON.parse(storedCards);
          if (Array.isArray(parsed)) {
            const sanitized = parsed.filter(
              (c: any) =>
                c &&
                typeof c.name === 'string' &&
                !isOffensiveTerm(c.name) &&
                validateCardholderName(c.name).isValid &&
                typeof c.cardNumber === 'string' &&
                validateCardNumber(c.cardNumber).isValid
            );
            setCards(sanitized.length > 0 ? sanitized : INITIAL_CARDS);
          } else {
            setCards(INITIAL_CARDS);
          }
        } catch {
          setCards(INITIAL_CARDS);
        }
      } else {
        setCards(INITIAL_CARDS);
      }

      const storedPrivacy = localStorage.getItem(STORAGE_KEYS.PRIVACY);
      setIsPrivacyMode(storedPrivacy === 'true');

      const storedPin = localStorage.getItem(STORAGE_KEYS.PIN);
      const storedPinLaunch = localStorage.getItem(STORAGE_KEYS.PIN_ON_LAUNCH) === 'true';
      setSecurityPinState(storedPin || null);
      setRequirePinOnLaunchState(storedPinLaunch);

      if (storedPin && typeof sessionStorage !== 'undefined') {
        const lockedInSession = sessionStorage.getItem(SESSION_KEYS.LOCKED) === 'true';
        const unlockedInSession = sessionStorage.getItem(SESSION_KEYS.UNLOCKED) === 'true';
        if (lockedInSession || (storedPinLaunch && !unlockedInSession)) {
          setIsAppLocked(true);
        }
      }

      setStorageStats(calculateLocalStorageUsage());
    } catch {
      setTransactions(INITIAL_TRANSACTIONS);
      setBudgetGoals(INITIAL_BUDGET_GOALS);
      setAccounts(INITIAL_ACCOUNTS);
      setSavingsGoals(INITIAL_SAVINGS_GOALS);
      setCurrencyState(CURRENCIES[0]);
      setCards(INITIAL_CARDS);
    }
  }, []);

  // Initialize from LocalStorage
  useEffect(() => {
    loadFromLocalStorage();
    setIsInitialized(true);
  }, [loadFromLocalStorage]);

  // Cross-tab localStorage synchronization
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleStorage = (e: StorageEvent) => {
      if (!e.key || Object.values(STORAGE_KEYS).includes(e.key)) {
        loadFromLocalStorage();
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [loadFromLocalStorage]);

  const isFirstLoad = useRef(true);

  // Debounced LocalStorage sync with quota error notification
  useEffect(() => {
    if (!isInitialized) return;
    if (isFirstLoad.current) {
      isFirstLoad.current = false;
      return;
    }

    const timer = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
        localStorage.setItem(STORAGE_KEYS.BUDGETS, JSON.stringify(budgetGoals));
        localStorage.setItem(STORAGE_KEYS.ACCOUNTS, JSON.stringify(accounts));
        localStorage.setItem(STORAGE_KEYS.SAVINGS_GOALS, JSON.stringify(savingsGoals));
        localStorage.setItem(STORAGE_KEYS.CUSTOM_CATEGORIES, JSON.stringify(customCategories));
        localStorage.setItem(STORAGE_KEYS.RECURRING_RULES, JSON.stringify(recurringRules));
        localStorage.setItem(STORAGE_KEYS.CURRENCY, JSON.stringify(currency));
        localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(userProfile));
        localStorage.setItem(STORAGE_KEYS.CARDS, JSON.stringify(cards));
        setStorageStats(calculateLocalStorageUsage());
        quotaWarnedRef.current = false;
      } catch {
        if (!quotaWarnedRef.current) {
          quotaWarnedRef.current = true;
          showToast({
            title: 'Local Storage Limit Reached',
            description: 'Unable to save new changes to browser storage. Export a JSON backup and remove older records.',
            type: 'error',
            duration: 7000,
          });
        }
      }
    }, 150);

    return () => clearTimeout(timer);
  }, [
    transactions,
    budgetGoals,
    accounts,
    savingsGoals,
    customCategories,
    recurringRules,
    currency,
    userProfile,
    cards,
    isInitialized,
    showToast,
  ]);

  // Onboarding completion
  const completeOnboarding = useCallback(
    ({ name, currency: chosenCurrency, mode }: { name: string; currency: Currency; mode: 'fresh' | 'demo' }) => {
      const cleanName = name.trim() || 'ClearSpend User';
      const nextProfile: UserProfile = {
        ...DEFAULT_USER_PROFILE,
        name: cleanName,
        email: '',
      };

      setUserProfileState(nextProfile);
      setCurrencyState(chosenCurrency);
      setHasCompletedOnboarding(true);
      setIsDemoMode(mode === 'demo');

      if (mode === 'fresh') {
        const starterAccount: Account[] = [
          { id: 'acc-cash', name: 'Cash Wallet', type: 'cash', openingBalance: 0, colorScheme: 'sage' },
        ];
        setTransactions([]);
        setBudgetGoals([]);
        setAccounts(starterAccount);
        setSavingsGoals([]);
        setRecurringRules([]);
        setCustomCategories([]);
        setCards([]);
      } else {
        setTransactions(INITIAL_TRANSACTIONS);
        setBudgetGoals(INITIAL_BUDGET_GOALS);
        setAccounts(INITIAL_ACCOUNTS);
        setSavingsGoals(INITIAL_SAVINGS_GOALS);
        setRecurringRules(INITIAL_RECURRING_RULES);
        setCustomCategories([]);
        setCards(INITIAL_CARDS);
      }

      try {
        localStorage.setItem(STORAGE_KEYS.ONBOARDED, 'true');
        localStorage.setItem(STORAGE_KEYS.DEMO_MODE, String(mode === 'demo'));
      } catch {}

      showToast({
        title: `Welcome, ${cleanName}!`,
        description:
          mode === 'fresh'
            ? 'Your clean local ledger is ready. Start recording your finances anytime.'
            : 'Loaded sample data so you can explore ClearSpend features.',
        type: 'success',
        duration: 4500,
      });
    },
    [showToast]
  );

  const reopenOnboarding = useCallback(() => {
    setHasCompletedOnboarding(false);
  }, []);

  // Combined categories (built-in + custom)
  const allCategories = useMemo(
    () => [...CATEGORIES, ...customCategories],
    [customCategories]
  );

  // Update profile handler
  const updateUserProfile = useCallback(
    (profileUpdates: Partial<UserProfile>) => {
      setUserProfileState((prev) => ({
        ...prev,
        ...profileUpdates,
      }));
      showToast({
        title: 'Profile updated',
        description: 'Your user profile details have been updated.',
        type: 'success',
      });
    },
    [showToast]
  );

  // Available months sorted newest-first, always including current month
  const availableMonths = useMemo(() => {
    const months = new Set<string>([getCurrentMonthISO()]);
    for (const tx of transactions) {
      if (tx.date && tx.date.length >= 7) {
        months.add(tx.date.slice(0, 7));
      }
    }
    return Array.from(months).sort((a, b) => b.localeCompare(a));
  }, [transactions]);

  // Month-scoped transactions for monthly spending, income, and budgets
  const monthTransactions = useMemo(() => {
    if (selectedMonth === 'all') return transactions;
    return transactions.filter((tx) => tx.date?.startsWith(selectedMonth));
  }, [transactions, selectedMonth]);

  // Computed live category spent map for the selected period (excluding transfers)
  const categorySpentMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const tx of monthTransactions) {
      if (tx.type === 'expense') {
        map[tx.category] = (map[tx.category] || 0) + tx.amount;
      }
    }
    return map;
  }, [monthTransactions]);

  // Synchronize currentSpent in budgetGoals dynamically
  const liveBudgetGoals = useMemo(() => {
    return budgetGoals.map((b) => ({
      ...b,
      currentSpent: categorySpentMap[b.category] || 0,
    }));
  }, [budgetGoals, categorySpentMap]);

  // Account live balances (all-time)
  const accountBalances = useMemo(() => {
    const map: Record<string, number> = {};
    for (const acc of accounts) {
      map[acc.id] = acc.openingBalance;
    }
    for (const tx of transactions) {
      if (tx.type === 'income' && tx.accountId && tx.accountId in map) {
        map[tx.accountId] += tx.amount;
      } else if (tx.type === 'expense' && tx.accountId && tx.accountId in map) {
        map[tx.accountId] -= tx.amount;
      } else if (tx.type === 'transfer') {
        if (tx.accountId && tx.accountId in map) {
          map[tx.accountId] -= tx.amount;
        }
        if (tx.toAccountId && tx.toAccountId in map) {
          map[tx.toAccountId] += tx.amount;
        }
      }
    }
    return map;
  }, [accounts, transactions]);

  // Period-scoped Money In / Money Out + All-Time Net Worth
  const { totalIncome, totalExpense, netBalance } = useMemo(() => {
    let periodIncome = 0;
    let periodExpense = 0;
    for (const tx of monthTransactions) {
      if (tx.type === 'income') periodIncome += tx.amount;
      else if (tx.type === 'expense') periodExpense += tx.amount;
    }

    let net = 0;
    if (accounts.length > 0) {
      net = Object.values(accountBalances).reduce((sum, val) => sum + val, 0);
    } else {
      for (const tx of transactions) {
        if (tx.type === 'income') net += tx.amount;
        else if (tx.type === 'expense') net -= tx.amount;
      }
    }

    return {
      totalIncome: periodIncome,
      totalExpense: periodExpense,
      netBalance: net,
    };
  }, [monthTransactions, accounts.length, accountBalances, transactions]);

  // Previous month comparison
  const previousMonthComparison = useMemo<MonthComparison>(() => {
    const prevMonth = selectedMonth === 'all' ? null : getPreviousMonthISO(selectedMonth);
    if (!prevMonth) {
      return {
        prevMonth: null,
        prevIncome: 0,
        prevExpense: 0,
        incomeDeltaPct: null,
        expenseDeltaPct: null,
      };
    }

    let prevIncome = 0;
    let prevExpense = 0;
    for (const tx of transactions) {
      if (tx.date?.startsWith(prevMonth)) {
        if (tx.type === 'income') prevIncome += tx.amount;
        else if (tx.type === 'expense') prevExpense += tx.amount;
      }
    }

    return {
      prevMonth,
      prevIncome,
      prevExpense,
      incomeDeltaPct:
        prevIncome > 0 ? Math.round(((totalIncome - prevIncome) / prevIncome) * 100) : null,
      expenseDeltaPct:
        prevExpense > 0 ? Math.round(((totalExpense - prevExpense) / prevExpense) * 100) : null,
    };
  }, [selectedMonth, transactions, totalIncome, totalExpense]);

  // Last 6 months cashflow series (Income vs Expense)
  const monthlyCashflowSeries = useMemo<MonthlyCashflowPoint[]>(() => {
    const today = new Date();
    const series: MonthlyCashflowPoint[] = [];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-US', { month: 'short' });
      let income = 0;
      let expense = 0;
      for (const tx of transactions) {
        if (tx.date?.startsWith(ym)) {
          if (tx.type === 'income') income += tx.amount;
          else if (tx.type === 'expense') expense += tx.amount;
        }
      }
      series.push({ month: ym, label, income, expense, net: income - expense });
    }
    return series;
  }, [transactions]);

  // Aggregated spending for pie charts & tables (period-scoped)
  const spendingByCategory = useMemo(() => {
    const totalExp = totalExpense > 0 ? totalExpense : 1;
    const catMap: Record<string, { amount: number; count: number }> = {};

    for (const tx of monthTransactions) {
      if (tx.type === 'expense') {
        if (!catMap[tx.category]) {
          catMap[tx.category] = { amount: 0, count: 0 };
        }
        catMap[tx.category].amount += tx.amount;
        catMap[tx.category].count += 1;
      }
    }

    return Object.entries(catMap)
      .map(([name, data]) => {
        const catDef = allCategories.find((c) => c.name.toLowerCase() === name.toLowerCase());
        const color = catDef ? catDef.color : '#64748b';
        const percentage = Math.round((data.amount / totalExp) * 100);
        return {
          name,
          amount: data.amount,
          percentage,
          color,
          count: data.count,
        };
      })
      .sort((a, b) => b.amount - a.amount);
  }, [monthTransactions, totalExpense, allCategories]);

  // Due recurring rules
  const dueRecurringRules = useMemo(() => {
    const today = getTodayISO();
    return recurringRules.filter((r) => r.active && r.nextDueDate <= today);
  }, [recurringRules]);

  // Modal Open/Close handlers
  const openAddModal = useCallback((tx?: Transaction) => {
    setEditingTransaction(tx || null);
    setIsAddModalOpen(true);
  }, []);

  const closeAddModal = useCallback(() => {
    setIsAddModalOpen(false);
    setEditingTransaction(null);
  }, []);

  // Transaction CRUD
  const addTransaction = useCallback(
    (txData: Omit<Transaction, 'id'>) => {
      const newTx: Transaction = {
        ...txData,
        id: 'tx-' + Math.random().toString(36).substring(2, 9) + '-' + Date.now(),
      };

      setTransactions((prev) => [newTx, ...prev]);
      setLastAddedTx(newTx);

      const flowLabel =
        txData.type === 'income' ? 'Income' : txData.type === 'transfer' ? 'Transfer' : 'Expense';
      showToast({
        title: 'Transaction Recorded Successfully!',
        description: `Added ${flowLabel} of ${currency.symbol}${txData.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} under ${txData.category}.`,
        type: 'success',
        duration: 6000,
      });
    },
    [currency.symbol, showToast]
  );

  const updateTransaction = useCallback(
    (id: string, updatedFields: Partial<Transaction>) => {
      setTransactions((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...updatedFields } : item))
      );
      showToast({
        title: 'Transaction updated',
        description: 'Your changes have been saved',
        type: 'success',
      });
    },
    [showToast]
  );

  const duplicateTransaction = useCallback(
    (tx: Transaction) => {
      const copy: Transaction = {
        ...tx,
        id: 'tx-' + Math.random().toString(36).substring(2, 9) + '-' + Date.now(),
        date: getTodayISO(),
      };
      setTransactions((prev) => [copy, ...prev]);
      showToast({
        title: 'Transaction Duplicated',
        description: `Copied ${tx.category} (${currency.symbol}${tx.amount.toFixed(2)}) for today.`,
        type: 'success',
      });
    },
    [currency.symbol, showToast]
  );

  const undoLastDelete = useCallback(() => {
    if (!lastDeletedTx) return;
    const { tx, index } = lastDeletedTx;

    setTransactions((prev) => {
      const copy = [...prev];
      copy.splice(index, 0, tx);
      return copy;
    });

    setLastDeletedTx(null);

    showToast({
      title: 'Restored transaction',
      description: `${currency.symbol}${tx.amount.toFixed(2)} has been restored`,
      type: 'info',
    });
  }, [lastDeletedTx, currency.symbol, showToast]);

  const deleteTransaction = useCallback(
    (id: string) => {
      const targetIndex = transactions.findIndex((t) => t.id === id);
      if (targetIndex === -1) return;

      const target = transactions[targetIndex];
      setLastDeletedTx({ tx: target, index: targetIndex });
      setTransactions((prev) => prev.filter((t) => t.id !== id));

      showToast({
        title: 'Transaction removed',
        description: `${currency.symbol}${target.amount.toFixed(2)} (${target.category})`,
        type: 'info',
        duration: 6000,
        undoAction: () => {
          setTransactions((prev) => {
            const copy = [...prev];
            copy.splice(targetIndex, 0, target);
            return copy;
          });
          setLastDeletedTx(null);
          showToast({
            title: 'Restored transaction',
            description: `${currency.symbol}${target.amount.toFixed(2)} (${target.category}) has been restored`,
            type: 'info',
          });
        },
        undoLabel: 'Undo',
      });
    },
    [transactions, currency.symbol, showToast]
  );

  const bulkDeleteTransactions = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      const idSet = new Set(ids);
      const removedWithIdx = transactions
        .map((tx, idx) => ({ tx, idx }))
        .filter((item) => idSet.has(item.tx.id));

      if (removedWithIdx.length === 0) return;

      setTransactions((prev) => prev.filter((t) => !idSet.has(t.id)));
      showToast({
        title: `Deleted ${removedWithIdx.length} Records`,
        description: 'Selected transactions were removed from your ledger.',
        type: 'info',
        duration: 6000,
        undoLabel: 'Undo',
        undoAction: () => {
          setTransactions((prev) => {
            const copy = [...prev];
            for (const item of removedWithIdx) {
              copy.splice(Math.min(item.idx, copy.length), 0, item.tx);
            }
            return copy;
          });
          showToast({
            title: `Restored ${removedWithIdx.length} Records`,
            type: 'success',
          });
        },
      });
    },
    [transactions, showToast]
  );

  const bulkUpdateCategory = useCallback(
    (ids: string[], category: string) => {
      if (ids.length === 0 || !category) return;
      const idSet = new Set(ids);
      setTransactions((prev) =>
        prev.map((tx) => (idSet.has(tx.id) ? { ...tx, category } : tx))
      );
      showToast({
        title: 'Categories Updated',
        description: `Moved ${ids.length} transactions to "${category}".`,
        type: 'success',
      });
    },
    [showToast]
  );

  const addTransfer = useCallback(
    ({
      fromAccountId,
      toAccountId,
      amount,
      date,
      note,
    }: {
      fromAccountId: string;
      toAccountId: string;
      amount: number;
      date: string;
      note?: string;
    }) => {
      const fromAcc = accounts.find((a) => a.id === fromAccountId);
      const toAcc = accounts.find((a) => a.id === toAccountId);
      const newTx: Transaction = {
        id: 'tx-' + Math.random().toString(36).substring(2, 9) + '-' + Date.now(),
        type: 'transfer',
        amount,
        category: 'Account Transfer',
        date,
        accountId: fromAccountId,
        toAccountId,
        note:
          note?.trim() ||
          `${fromAcc?.name || 'Account'} → ${toAcc?.name || 'Account'}`,
      };
      setTransactions((prev) => [newTx, ...prev]);
      setLastAddedTx(newTx);
      showToast({
        title: 'Transfer Recorded',
        description: `Moved ${currency.symbol}${amount.toLocaleString(undefined, { minimumFractionDigits: 2 })} from ${fromAcc?.name || 'source'} to ${toAcc?.name || 'destination'}.`,
        type: 'success',
      });
    },
    [accounts, currency.symbol, showToast]
  );

  // Accounts CRUD
  const addAccount = useCallback(
    (acc: Omit<Account, 'id'>) => {
      const newAcc: Account = {
        ...acc,
        id: 'acc-' + Math.random().toString(36).substring(2, 9),
      };
      setAccounts((prev) => [...prev, newAcc]);
      showToast({
        title: 'Account Added',
        description: `${acc.name} added to your local accounts.`,
        type: 'success',
      });
    },
    [showToast]
  );

  const updateAccount = useCallback(
    (id: string, updates: Partial<Account>) => {
      setAccounts((prev) => prev.map((a) => (a.id === id ? { ...a, ...updates } : a)));
      showToast({
        title: 'Account Updated',
        type: 'success',
      });
    },
    [showToast]
  );

  const deleteAccount = useCallback(
    (id: string) => {
      setAccounts((prev) => prev.filter((a) => a.id !== id));
      showToast({
        title: 'Account Removed',
        type: 'info',
      });
    },
    [showToast]
  );

  // Savings Goals CRUD
  const addSavingsGoal = useCallback(
    (goal: Omit<SavingsGoal, 'id'>) => {
      const newGoal: SavingsGoal = {
        ...goal,
        id: 'sg-' + Math.random().toString(36).substring(2, 9),
      };
      setSavingsGoals((prev) => [...prev, newGoal]);
      showToast({
        title: 'Savings Goal Created',
        description: `Tracking "${goal.name}" (${currency.symbol}${goal.targetAmount.toLocaleString()}).`,
        type: 'success',
      });
    },
    [currency.symbol, showToast]
  );

  const updateSavingsGoal = useCallback(
    (id: string, updates: Partial<SavingsGoal>) => {
      setSavingsGoals((prev) => prev.map((g) => (g.id === id ? { ...g, ...updates } : g)));
      showToast({
        title: 'Savings Goal Updated',
        type: 'success',
      });
    },
    [showToast]
  );

  const deleteSavingsGoal = useCallback(
    (id: string) => {
      setSavingsGoals((prev) => prev.filter((g) => g.id !== id));
      showToast({
        title: 'Savings Goal Removed',
        type: 'info',
      });
    },
    [showToast]
  );

  const contributeToSavingsGoal = useCallback(
    (goalId: string, deltaAmount: number) => {
      const target = savingsGoals.find((g) => g.id === goalId);
      if (!target || deltaAmount === 0) return;

      const nextAmount = Math.max(0, target.currentAmount + deltaAmount);
      setSavingsGoals((prev) =>
        prev.map((g) => (g.id === goalId ? { ...g, currentAmount: nextAmount } : g))
      );

      showToast({
        title: deltaAmount > 0 ? 'Savings Deposit Recorded' : 'Savings Withdrawn',
        description: `${target.name}: ${currency.symbol}${nextAmount.toLocaleString()} saved.`,
        type: deltaAmount > 0 ? 'success' : 'info',
      });
    },
    [savingsGoals, currency.symbol, showToast]
  );

  // Custom Categories CRUD
  const addCustomCategory = useCallback(
    (cat: Omit<CategoryDefinition, 'id'>) => {
      const exists = allCategories.some(
        (c) => c.name.toLowerCase() === cat.name.trim().toLowerCase()
      );
      if (exists) {
        showToast({
          title: 'Category Already Exists',
          description: `"${cat.name}" is already in your category list.`,
          type: 'error',
        });
        return;
      }

      const newCat: CategoryDefinition = {
        ...cat,
        name: cat.name.trim(),
        id: 'cat-' + Math.random().toString(36).substring(2, 9),
      };
      setCustomCategories((prev) => [...prev, newCat]);
      showToast({
        title: 'Custom Category Added',
        description: `"${newCat.name}" is now available in forms and budgets.`,
        type: 'success',
      });
    },
    [allCategories, showToast]
  );

  const deleteCustomCategory = useCallback(
    (id: string) => {
      setCustomCategories((prev) => prev.filter((c) => c.id !== id));
      showToast({
        title: 'Custom Category Removed',
        type: 'info',
      });
    },
    [showToast]
  );

  // Recurring Rules CRUD & Execution
  const addRecurringRule = useCallback(
    (rule: Omit<RecurringRule, 'id'>) => {
      const newRule: RecurringRule = {
        ...rule,
        id: 'rec-' + Math.random().toString(36).substring(2, 9),
      };
      setRecurringRules((prev) => [...prev, newRule]);
      showToast({
        title: 'Recurring Item Scheduled',
        description: `${rule.title} (${rule.frequency}) added.`,
        type: 'success',
      });
    },
    [showToast]
  );

  const updateRecurringRule = useCallback(
    (id: string, updates: Partial<RecurringRule>) => {
      setRecurringRules((prev) => prev.map((r) => (r.id === id ? { ...r, ...updates } : r)));
      showToast({
        title: 'Recurring Item Updated',
        type: 'success',
      });
    },
    [showToast]
  );

  const deleteRecurringRule = useCallback(
    (id: string) => {
      setRecurringRules((prev) => prev.filter((r) => r.id !== id));
      showToast({
        title: 'Recurring Item Removed',
        type: 'info',
      });
    },
    [showToast]
  );

  const logRecurringRule = useCallback(
    (ruleId: string) => {
      const rule = recurringRules.find((r) => r.id === ruleId);
      if (!rule) return;

      const newTx: Transaction = {
        id: 'tx-' + Math.random().toString(36).substring(2, 9) + '-' + Date.now(),
        type: rule.type,
        amount: rule.amount,
        category: rule.category,
        date: getTodayISO(),
        accountId: rule.accountId,
        note: rule.note || rule.title,
      };
      setTransactions((prev) => [newTx, ...prev]);
      setLastAddedTx(newTx);

      const nextDate = advanceDateByFrequency(rule.nextDueDate, rule.frequency);
      setRecurringRules((prev) =>
        prev.map((r) => (r.id === ruleId ? { ...r, nextDueDate: nextDate } : r))
      );

      showToast({
        title: 'Recurring Transaction Logged',
        description: `Logged "${rule.title}" (${currency.symbol}${rule.amount.toLocaleString()}). Next due ${nextDate}.`,
        type: 'success',
      });
    },
    [recurringRules, currency.symbol, showToast]
  );

  const logAllDueRecurring = useCallback(() => {
    if (dueRecurringRules.length === 0) return;
    const today = getTodayISO();
    const newTxs: Transaction[] = dueRecurringRules.map((rule) => ({
      id: 'tx-' + Math.random().toString(36).substring(2, 9) + '-' + Date.now(),
      type: rule.type,
      amount: rule.amount,
      category: rule.category,
      date: today,
      accountId: rule.accountId,
      note: rule.note || rule.title,
    }));

    const dueIds = new Set(dueRecurringRules.map((r) => r.id));
    setTransactions((prev) => [...newTxs, ...prev]);
    setRecurringRules((prev) =>
      prev.map((r) =>
        dueIds.has(r.id)
          ? { ...r, nextDueDate: advanceDateByFrequency(r.nextDueDate, r.frequency) }
          : r
      )
    );
    showToast({
      title: `Logged ${newTxs.length} Due Recurring Item${newTxs.length > 1 ? 's' : ''}`,
      description: 'Updated your ledger and scheduled next due dates.',
      type: 'success',
    });
  }, [dueRecurringRules, showToast]);

  // Budget Goals CRUD
  const updateBudgetGoal = useCallback(
    (id: string, goalData: Partial<BudgetGoal>) => {
      setBudgetGoals((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...goalData } : item))
      );
      showToast({
        title: 'Budget target updated',
        type: 'success',
      });
    },
    [showToast]
  );

  const addBudgetGoal = useCallback(
    (goalData: Omit<BudgetGoal, 'id' | 'currentSpent'>) => {
      const existing = budgetGoals.find((b) => b.category.toLowerCase() === goalData.category.toLowerCase());
      if (existing) {
        updateBudgetGoal(existing.id, { limitAmount: goalData.limitAmount });
        return;
      }

      const newGoal: BudgetGoal = {
        ...goalData,
        id: 'bg-' + Math.random().toString(36).substring(2, 9),
        currentSpent: categorySpentMap[goalData.category] || 0,
      };

      setBudgetGoals((prev) => [...prev, newGoal]);
      showToast({
        title: 'Budget target added',
        description: `${goalData.category} limit set to ${currency.symbol}${goalData.limitAmount}`,
        type: 'success',
      });
    },
    [budgetGoals, categorySpentMap, currency.symbol, showToast, updateBudgetGoal]
  );

  const deleteBudgetGoal = useCallback(
    (id: string) => {
      setBudgetGoals((prev) => prev.filter((item) => item.id !== id));
      showToast({
        title: 'Budget target removed',
        type: 'info',
      });
    },
    [showToast]
  );

  const setCurrency = useCallback(
    (newCurrency: Currency, options?: { showUndo?: boolean }) => {
      const prevCurrency = currency;
      setCurrencyState(newCurrency);
      showToast({
        title: 'Currency updated',
        description: `Set to ${newCurrency.name}`,
        type: 'info',
        duration: 5000,
        undoLabel: 'Undo',
        undoAction:
          options?.showUndo && prevCurrency.code !== newCurrency.code
            ? () => {
                setCurrencyState(prevCurrency);
                showToast({
                  title: 'Currency restored',
                  description: `Reverted to ${prevCurrency.name}`,
                  type: 'info',
                });
              }
            : undefined,
      });
    },
    [currency, showToast]
  );

  const resetToSampleData = useCallback(() => {
    setTransactions(INITIAL_TRANSACTIONS);
    setBudgetGoals(INITIAL_BUDGET_GOALS);
    setAccounts(INITIAL_ACCOUNTS);
    setSavingsGoals(INITIAL_SAVINGS_GOALS);
    setRecurringRules(INITIAL_RECURRING_RULES);
    setCustomCategories([]);
    setCurrencyState(CURRENCIES[0]);
    setUserProfileState(DEFAULT_USER_PROFILE);
    setCards(INITIAL_CARDS);
    setSelectedMonth(getCurrentMonthISO());
    setIsDemoMode(true);
    setHasCompletedOnboarding(true);
    try {
      localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(INITIAL_TRANSACTIONS));
      localStorage.setItem(STORAGE_KEYS.BUDGETS, JSON.stringify(INITIAL_BUDGET_GOALS));
      localStorage.setItem(STORAGE_KEYS.ACCOUNTS, JSON.stringify(INITIAL_ACCOUNTS));
      localStorage.setItem(STORAGE_KEYS.SAVINGS_GOALS, JSON.stringify(INITIAL_SAVINGS_GOALS));
      localStorage.setItem(STORAGE_KEYS.RECURRING_RULES, JSON.stringify(INITIAL_RECURRING_RULES));
      localStorage.setItem(STORAGE_KEYS.CUSTOM_CATEGORIES, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.CURRENCY, JSON.stringify(CURRENCIES[0]));
      localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(DEFAULT_USER_PROFILE));
      localStorage.setItem(STORAGE_KEYS.CARDS, JSON.stringify(INITIAL_CARDS));
      localStorage.setItem(STORAGE_KEYS.ONBOARDED, 'true');
      localStorage.setItem(STORAGE_KEYS.DEMO_MODE, 'true');
    } catch {}
    showToast({
      title: 'Sample data restored',
      description: 'System reloaded with default Philippine Peso (₱) sample records',
      type: 'info',
    });
  }, [showToast]);

  const clearAllData = useCallback(() => {
    const starterAcc: Account[] = [
      { id: 'acc-cash', name: 'Cash Wallet', type: 'cash', openingBalance: 0, colorScheme: 'sage' },
    ];
    setTransactions([]);
    setBudgetGoals([]);
    setAccounts(starterAcc);
    setSavingsGoals([]);
    setRecurringRules([]);
    setCustomCategories([]);
    setCards([]);
    setIsDemoMode(false);
    setLastAddedTx(null);
    setLastDeletedTx(null);
    try {
      localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.BUDGETS, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.ACCOUNTS, JSON.stringify(starterAcc));
      localStorage.setItem(STORAGE_KEYS.SAVINGS_GOALS, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.RECURRING_RULES, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.CUSTOM_CATEGORIES, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.CARDS, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.DEMO_MODE, 'false');
    } catch {}
    showToast({
      title: 'All records cleared',
      description: 'Started with a clean local ledger.',
      type: 'info',
    });
  }, [showToast]);

  // Legacy card handlers
  const addCard = useCallback((cardData: Omit<WalletCard, 'id'>) => {
    const nameCheck = validateCardholderName(cardData.name);
    const numCheck = validateCardNumber(cardData.cardNumber);
    if (!nameCheck.isValid || !numCheck.isValid) {
      return false;
    }
    const newCard: WalletCard = {
      ...cardData,
      id: 'card-' + Math.random().toString(36).substring(2, 9) + '-' + Date.now(),
    };

    setCards((prev) => [newCard, ...prev]);
    return true;
  }, []);

  const deleteCard = useCallback(
    (id: string) => {
      const targetIndex = cards.findIndex((c) => c.id === id);
      if (targetIndex === -1) return;

      const removedCard = cards[targetIndex];
      setCards((prev) => prev.filter((c) => c.id !== id));

      const last4 = removedCard.cardNumber.replace(/\D/g, '').slice(-4) || 'card';
      showToast({
        title: 'Card Removed',
        description: `Card ending in •••• ${last4} has been removed from your wallet.`,
        type: 'info',
        duration: 6000,
        undoAction: () => {
          setCards((prev) => {
            const copy = [...prev];
            copy.splice(Math.min(targetIndex, copy.length), 0, removedCard);
            return copy;
          });
          showToast({
            title: 'Card Restored',
            description: `Card ending in •••• ${last4} has been restored to your wallet.`,
            type: 'success',
          });
        },
        undoLabel: 'Undo',
      });
    },
    [cards, showToast]
  );

  const setActiveCard = useCallback((id: string) => {
    setCards((prev) => {
      const index = prev.findIndex((c) => c.id === id);
      if (index <= 0) return prev;
      const target = prev[index];
      const rest = prev.filter((c) => c.id !== id);
      return [target, ...rest];
    });
  }, []);

  const togglePrivacyMode = useCallback(() => {
    const next = !isPrivacyMode;
    setIsPrivacyMode(next);
    try {
      localStorage.setItem(STORAGE_KEYS.PRIVACY, String(next));
    } catch {}
    showToast({
      title: next ? 'Privacy Shield Activated' : 'Privacy Shield Deactivated',
      description: next
        ? 'Balances and card numbers are now masked.'
        : 'Balances and card numbers are now visible.',
      type: 'info',
      duration: 3500,
    });
  }, [isPrivacyMode, showToast]);

  const updateSecurityPin = useCallback(async (pin: string | null) => {
    if (!pin) {
      setSecurityPinState(null);
      setIsAppLocked(false);
      setRequirePinOnLaunchState(false);
      try {
        localStorage.removeItem(STORAGE_KEYS.PIN);
        localStorage.removeItem(STORAGE_KEYS.PIN_ON_LAUNCH);
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.removeItem(SESSION_KEYS.LOCKED);
          sessionStorage.removeItem(SESSION_KEYS.UNLOCKED);
        }
      } catch {}
      return;
    }

    const hashed = await hashPin(pin);
    setSecurityPinState(hashed);
    try {
      localStorage.setItem(STORAGE_KEYS.PIN, hashed);
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(SESSION_KEYS.UNLOCKED, 'true');
      }
    } catch {}
  }, []);

  const setRequirePinOnLaunch = useCallback((require: boolean) => {
    setRequirePinOnLaunchState(require);
    try {
      localStorage.setItem(STORAGE_KEYS.PIN_ON_LAUNCH, String(require));
    } catch {}
  }, []);

  const lockApp = useCallback(() => {
    if (!securityPin) return;
    setIsAppLocked(true);
    setIsSecurityModalOpen(false);
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(SESSION_KEYS.LOCKED, 'true');
        sessionStorage.removeItem(SESSION_KEYS.UNLOCKED);
      }
    } catch {}
    showToast({
      title: 'App Locked',
      description: 'Enter your 4-digit PIN to resume.',
      type: 'info',
      duration: 3000,
    });
  }, [securityPin, showToast]);

  const unlockApp = useCallback(
    async (pin: string) => {
      if (!securityPin) return false;
      const valid = await verifyPin(pin, securityPin);
      if (valid) {
        setIsAppLocked(false);
        try {
          if (typeof sessionStorage !== 'undefined') {
            sessionStorage.removeItem(SESSION_KEYS.LOCKED);
            sessionStorage.setItem(SESSION_KEYS.UNLOCKED, 'true');
          }
        } catch {}
        showToast({
          title: 'App Unlocked',
          description: 'Welcome back to ClearSpend.',
          type: 'success',
          duration: 2500,
        });
        return true;
      }
      return false;
    },
    [securityPin, showToast]
  );

  const resetSessionState = useCallback(() => {
    setSearchQuery('');
    setLastAddedTx(null);
    setSelectedMonth(getCurrentMonthISO());
    showToast({
      title: 'Session View Reset',
      description: 'Cleared active search filters, banners, and reset period to this month.',
      type: 'success',
    });
  }, [showToast]);

  const markBackupTimestamp = useCallback(() => {
    const nowIso = new Date().toISOString();
    setLastBackupAt(nowIso);
    try {
      localStorage.setItem(STORAGE_KEYS.LAST_BACKUP, nowIso);
    } catch {}
  }, []);

  const exportDataJSON = useCallback(() => {
    const data = {
      version: 3,
      exportedAt: new Date().toISOString(),
      currency,
      userProfile,
      accounts,
      savingsGoals,
      customCategories,
      recurringRules,
      transactions,
      budgetGoals,
      cards,
    };
    markBackupTimestamp();
    return JSON.stringify(data, null, 2);
  }, [
    currency,
    userProfile,
    accounts,
    savingsGoals,
    customCategories,
    recurringRules,
    transactions,
    budgetGoals,
    cards,
    markBackupTimestamp,
  ]);

  const exportTransactionsCSV = useCallback(() => {
    const header = ['Date', 'Type', 'Category', `Amount (${currency.code})`, 'Account', 'Note'].join(',');
    const rows = transactions.map((tx) => {
      const accName = accounts.find((a) => a.id === tx.accountId)?.name || '';
      const typeLabel =
        tx.type === 'income' ? 'Money In' : tx.type === 'transfer' ? 'Transfer' : 'Money Out';
      return [
        escapeCsvCell(tx.date),
        escapeCsvCell(typeLabel),
        escapeCsvCell(tx.category),
        escapeCsvCell(tx.amount.toFixed(2)),
        escapeCsvCell(accName),
        escapeCsvCell(tx.note || ''),
      ].join(',');
    });
    markBackupTimestamp();
    return [header, ...rows].join('\r\n');
  }, [transactions, accounts, currency.code, markBackupTimestamp]);

  const importDataJSON = useCallback(
    (jsonString: string) => {
      try {
        const raw = JSON.parse(jsonString);
        const parsedResult = backupSchema.safeParse(raw);
        if (!parsedResult.success) {
          showToast({
            title: 'Import failed',
            description: 'The backup file failed schema validation.',
            type: 'error',
          });
          return false;
        }
        const parsed = parsedResult.data;
        if (
          !parsed.transactions &&
          !parsed.budgetGoals &&
          !parsed.currency &&
          !parsed.userProfile &&
          !parsed.accounts &&
          !parsed.savingsGoals &&
          !parsed.customCategories &&
          !parsed.recurringRules &&
          !parsed.cards
        ) {
          showToast({
            title: 'Import failed',
            description: 'Backup contains no recognizable ClearSpend data.',
            type: 'error',
          });
          return false;
        }

        if (Array.isArray(parsed.transactions)) setTransactions(parsed.transactions);
        if (Array.isArray(parsed.budgetGoals)) {
          setBudgetGoals(
            parsed.budgetGoals.map((b) => ({
              ...b,
              currentSpent: b.currentSpent ?? 0,
            }))
          );
        }
        if (Array.isArray(parsed.accounts)) setAccounts(parsed.accounts);
        if (Array.isArray(parsed.savingsGoals)) setSavingsGoals(parsed.savingsGoals);
        if (Array.isArray(parsed.customCategories)) setCustomCategories(parsed.customCategories);
        if (Array.isArray(parsed.recurringRules)) setRecurringRules(parsed.recurringRules);
        if (parsed.currency) setCurrencyState(parsed.currency);
        if (parsed.userProfile) {
          setUserProfileState((prev) => ({
            ...prev,
            ...parsed.userProfile,
          }));
        }
        if (Array.isArray(parsed.cards)) setCards(parsed.cards);

        setHasCompletedOnboarding(true);
        setIsDemoMode(false);
        try {
          localStorage.setItem(STORAGE_KEYS.ONBOARDED, 'true');
          localStorage.setItem(STORAGE_KEYS.DEMO_MODE, 'false');
        } catch {}

        showToast({
          title: 'Data imported successfully',
          type: 'success',
        });
        return true;
      } catch {
        showToast({
          title: 'Import failed',
          description: 'The file provided contains invalid JSON',
          type: 'error',
        });
        return false;
      }
    },
    [showToast]
  );

  const importTransactionsCSV = useCallback(
    (csvText: string) => {
      const result = parseTransactionsCSV(csvText);
      if (result.error) {
        showToast({
          title: 'CSV Import Failed',
          description: result.error,
          type: 'error',
        });
        return { imported: 0, skipped: result.skippedRows, error: result.error };
      }

      if (result.transactions.length === 0) {
        showToast({
          title: 'No Transactions Found',
          description: 'No valid rows were found in the CSV file.',
          type: 'error',
        });
        return { imported: 0, skipped: result.skippedRows };
      }

      const defaultAccId = accounts[0]?.id;
      const newTxs: Transaction[] = result.transactions.map((tx, idx) => ({
        ...tx,
        accountId: tx.accountId || defaultAccId,
        id: 'tx-csv-' + idx + '-' + Math.random().toString(36).substring(2, 7) + '-' + Date.now(),
      }));

      setTransactions((prev) => [...newTxs, ...prev]);
      showToast({
        title: `Imported ${newTxs.length} Transactions`,
        description:
          result.skippedRows > 0
            ? `Skipped ${result.skippedRows} invalid or zero-amount row(s).`
            : 'All rows added to your local ledger.',
        type: 'success',
      });
      return { imported: newTxs.length, skipped: result.skippedRows };
    },
    [accounts, showToast]
  );

  const contextValue = useMemo<FinanceContextType>(
    () => ({
      isInitialized,
      hasCompletedOnboarding,
      isDemoMode,
      completeOnboarding,
      reopenOnboarding,
      transactions,
      budgetGoals: liveBudgetGoals,
      accounts,
      accountBalances,
      savingsGoals,
      customCategories,
      allCategories,
      recurringRules,
      dueRecurringRules,
      currency,
      userProfile,
      searchQuery,
      setSearchQuery,
      selectedMonth,
      setSelectedMonth,
      availableMonths,
      updateUserProfile,
      isAddModalOpen,
      editingTransaction,
      setIsAddModalOpen,
      setEditingTransaction,
      openAddModal,
      closeAddModal,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      duplicateTransaction,
      bulkDeleteTransactions,
      bulkUpdateCategory,
      addTransfer,
      undoLastDelete,
      addAccount,
      updateAccount,
      deleteAccount,
      addSavingsGoal,
      updateSavingsGoal,
      deleteSavingsGoal,
      contributeToSavingsGoal,
      addCustomCategory,
      deleteCustomCategory,
      addRecurringRule,
      updateRecurringRule,
      deleteRecurringRule,
      logRecurringRule,
      logAllDueRecurring,
      addBudgetGoal,
      updateBudgetGoal,
      deleteBudgetGoal,
      setCurrency,
      resetToSampleData,
      clearAllData,
      exportDataJSON,
      exportTransactionsCSV,
      importDataJSON,
      importTransactionsCSV,
      lastBackupAt,
      storageStats,
      lastAddedTx,
      clearLastAddedTx,
      cards,
      addCard,
      deleteCard,
      setActiveCard,
      isAddCardModalOpen,
      setIsAddCardModalOpen,
      openAddCardModal,
      closeAddCardModal,
      isSecurityModalOpen,
      setIsSecurityModalOpen,
      openSecurityModal,
      closeSecurityModal,
      isPrivacyMode,
      togglePrivacyMode,
      securityPin,
      updateSecurityPin,
      requirePinOnLaunch,
      setRequirePinOnLaunch,
      isAppLocked,
      lockApp,
      unlockApp,
      resetSessionState,
      totalIncome,
      totalExpense,
      netBalance,
      previousMonthComparison,
      monthlyCashflowSeries,
      categorySpentMap,
      spendingByCategory,
    }),
    [
      isInitialized,
      hasCompletedOnboarding,
      isDemoMode,
      completeOnboarding,
      reopenOnboarding,
      transactions,
      liveBudgetGoals,
      accounts,
      accountBalances,
      savingsGoals,
      customCategories,
      allCategories,
      recurringRules,
      dueRecurringRules,
      currency,
      userProfile,
      searchQuery,
      selectedMonth,
      availableMonths,
      updateUserProfile,
      isAddModalOpen,
      editingTransaction,
      openAddModal,
      closeAddModal,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      duplicateTransaction,
      bulkDeleteTransactions,
      bulkUpdateCategory,
      addTransfer,
      undoLastDelete,
      addAccount,
      updateAccount,
      deleteAccount,
      addSavingsGoal,
      updateSavingsGoal,
      deleteSavingsGoal,
      contributeToSavingsGoal,
      addCustomCategory,
      deleteCustomCategory,
      addRecurringRule,
      updateRecurringRule,
      deleteRecurringRule,
      logRecurringRule,
      logAllDueRecurring,
      addBudgetGoal,
      updateBudgetGoal,
      deleteBudgetGoal,
      setCurrency,
      resetToSampleData,
      clearAllData,
      exportDataJSON,
      exportTransactionsCSV,
      importDataJSON,
      importTransactionsCSV,
      lastBackupAt,
      storageStats,
      lastAddedTx,
      clearLastAddedTx,
      cards,
      addCard,
      deleteCard,
      setActiveCard,
      isAddCardModalOpen,
      openAddCardModal,
      closeAddCardModal,
      isSecurityModalOpen,
      openSecurityModal,
      closeSecurityModal,
      isPrivacyMode,
      togglePrivacyMode,
      securityPin,
      updateSecurityPin,
      requirePinOnLaunch,
      setRequirePinOnLaunch,
      isAppLocked,
      lockApp,
      unlockApp,
      resetSessionState,
      totalIncome,
      totalExpense,
      netBalance,
      previousMonthComparison,
      monthlyCashflowSeries,
      categorySpentMap,
      spendingByCategory,
    ]
  );

  return (
    <FinanceContext.Provider value={contextValue}>
      {children}
    </FinanceContext.Provider>
  );
}

export function useFinance() {
  const context = useContext(FinanceContext);
  if (!context) {
    throw new Error('useFinance must be used within a FinanceProvider');
  }
  return context;
}
