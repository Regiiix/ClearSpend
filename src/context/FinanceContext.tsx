'use client';

import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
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
  QuickTemplate,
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
import { validateBackupPayload } from '@/lib/backupValidation';
import { hashPin, verifyPin, calculateLocalStorageUsage, StorageUsageStats } from '@/lib/security';
import { parseTransactionsCSV } from '@/lib/csv';
import { getLocalTodayISO } from '@/lib/utils';
import { useToast } from './ToastContext';

const LEGACY_SUBTITLE = 'Explore information and activity about your property';

export const DEFAULT_USER_PROFILE: UserProfile = {
  name: '',
  email: '',
  avatarUrl: '',
  greetingSubtitle: 'Track your spending, budgets, and cash flow at a glance',
  projectsCount: 0,
  followersCount: 0,
  followingCount: 0,
};

const DEMO_USER_PROFILE: UserProfile = {
  name: 'Alex Rivera',
  email: 'hello@clearspend.local',
  avatarUrl: '',
  greetingSubtitle: 'Track your spending, budgets, and cash flow at a glance',
  projectsCount: 26,
  followersCount: 356,
  followingCount: 68,
};

const INITIAL_TX_ID_SET = new Set(INITIAL_TRANSACTIONS.map((t) => t.id));
const INITIAL_ACC_ID_SET = new Set(INITIAL_ACCOUNTS.map((a) => a.id));

function isLegacyUntouchedDemoStorage(
  rawTx: string | null,
  rawAccounts: string | null,
  rawProfile: string | null
): boolean {
  if (!rawTx && !rawAccounts && !rawProfile) return false;
  try {
    if (rawProfile) {
      const p = JSON.parse(rawProfile) as Partial<UserProfile> | null;
      if (!p || typeof p !== 'object') return false;
      const name = p.name ?? '';
      const email = p.email ?? '';
      const isSeedName = name === '' || name === 'Alex Rivera' || name === 'Carlic Bolomboy';
      const isSeedEmail =
        email === '' || email === 'hello@clearspend.local' || email === 'carlic@gmai.com';
      if (!isSeedName || !isSeedEmail) return false;
    }

    if (rawTx) {
      const txs = JSON.parse(rawTx) as unknown;
      if (!Array.isArray(txs)) return false;
      for (const tx of txs) {
        if (!tx || typeof tx !== 'object' || !INITIAL_TX_ID_SET.has((tx as Transaction).id)) {
          return false;
        }
      }
    }

    if (rawAccounts) {
      const accs = JSON.parse(rawAccounts) as unknown;
      if (!Array.isArray(accs)) return false;
      for (const acc of accs) {
        if (!acc || typeof acc !== 'object' || !INITIAL_ACC_ID_SET.has((acc as Account).id)) {
          return false;
        }
      }
    }

    return true;
  } catch {
    return false;
  }
}

function getCurrentMonthISO(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function getTodayISO(): string {
  return getLocalTodayISO();
}

function getPreviousMonthISO(ym: string): string | null {
  if (!/^\d{4}-\d{2}$/.test(ym)) return null;
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function addMonthsClamped(y: number, m: number, d: number, monthsToAdd: number): string {
  const zeroBasedMonth = m - 1 + monthsToAdd;
  const targetYear = y + Math.floor(zeroBasedMonth / 12);
  const targetMonthIndex = ((zeroBasedMonth % 12) + 12) % 12;
  const daysInTargetMonth = new Date(targetYear, targetMonthIndex + 1, 0).getDate();
  const clampedDay = Math.min(d, daysInTargetMonth);
  return `${targetYear}-${String(targetMonthIndex + 1).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
}

function advanceDateByFrequency(dateISO: string, freq: RecurringFrequency): string {
  const [y, m, d] = dateISO.split('-').map(Number);
  if (!y || !m || !d) return getTodayISO();
  if (freq === 'weekly') {
    const dt = new Date(y, m - 1, d + 7);
    return getLocalTodayISO(dt);
  }
  if (freq === 'biweekly') {
    const dt = new Date(y, m - 1, d + 14);
    return getLocalTodayISO(dt);
  }
  if (freq === 'quarterly') {
    return addMonthsClamped(y, m, d, 3);
  }
  if (freq === 'yearly') {
    return addMonthsClamped(y, m, d, 12);
  }
  return addMonthsClamped(y, m, d, 1);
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
  isReopenedOnboarding: boolean;
  isDemoMode: boolean;
  completeOnboarding: (options: {
    name: string;
    currency: Currency;
    mode: 'fresh' | 'demo';
    startingCash?: number;
    startingBank?: number;
  }) => void;
  reopenOnboarding: () => void;
  cancelReopenOnboarding: () => void;
  transactions: Transaction[];
  budgetGoals: BudgetGoal[];
  accounts: Account[];
  accountBalances: Record<string, number>;
  savingsGoals: SavingsGoal[];
  customCategories: CategoryDefinition[];
  allCategories: CategoryDefinition[];
  recurringRules: RecurringRule[];
  dueRecurringRules: RecurringRule[];
  upcomingRecurringRules: RecurringRule[];
  quickTemplates: QuickTemplate[];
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
  initialModalType: 'expense' | 'income' | 'transfer';
  lastUsedAccountId: string | null;
  setIsAddModalOpen: (open: boolean) => void;
  setEditingTransaction: (tx: Transaction | null) => void;
  openAddModal: (txOrType?: Transaction | 'expense' | 'income' | 'transfer') => void;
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
  reconcileAccountBalance: (accountId: string, actualBalance: number) => void;
  addQuickTemplate: (tpl: Omit<QuickTemplate, 'id'>) => void;
  deleteQuickTemplate: (id: string) => void;
  runQuickTemplate: (id: string) => void;
  addSavingsGoal: (goal: Omit<SavingsGoal, 'id'>) => void;
  updateSavingsGoal: (id: string, updates: Partial<SavingsGoal>) => void;
  deleteSavingsGoal: (id: string) => void;
  contributeToSavingsGoal: (
    goalId: string,
    deltaAmount: number,
    options?: { syncWithAccountId?: string }
  ) => void;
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
  importTransactionsCSV: (csvText: string) => {
    imported: number;
    skipped: number;
    duplicates?: number;
    error?: string;
  };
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
  TEMPLATES: 'budget_app_templates_v1',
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

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgetGoals, setBudgetGoals] = useState<BudgetGoal[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([]);
  const [customCategories, setCustomCategories] = useState<CategoryDefinition[]>([]);
  const [recurringRules, setRecurringRules] = useState<RecurringRule[]>([]);
  const [quickTemplates, setQuickTemplates] = useState<QuickTemplate[]>([]);
  const [currency, setCurrencyState] = useState<Currency>(CURRENCIES[0]);
  const [userProfile, setUserProfileState] = useState<UserProfile>(DEFAULT_USER_PROFILE);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonthISO);
  const [isInitialized, setIsInitialized] = useState(false);

  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);
  const [isReopenedOnboarding, setIsReopenedOnboarding] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);
  const [storageStats, setStorageStats] = useState<StorageUsageStats>({
    usedBytes: 0,
    quotaBytes: 5 * 1024 * 1024,
    percentUsed: 0,
  });

  // Wallet cards state (empty by default until added or Demo Mode chosen)
  const [cards, setCards] = useState<WalletCard[]>([]);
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
  const [initialModalType, setInitialModalType] = useState<'expense' | 'income' | 'transfer'>('expense');
  const [lastUsedAccountId, setLastUsedAccountId] = useState<string | null>(null);

  // Undo stack for deleted transactions
  const [lastDeletedTx, setLastDeletedTx] = useState<{ tx: Transaction; index: number } | null>(null);

  // Newly recorded transaction notification state
  const [lastAddedTx, setLastAddedTx] = useState<Transaction | null>(null);
  const clearLastAddedTx = useCallback(() => setLastAddedTx(null), []);

  const quotaWarnedRef = useRef(false);
  const lastSavedRefs = useRef<Record<string, unknown>>({});

  const loadFromLocalStorage = useCallback((options?: { fromStorageEvent?: boolean }) => {
    const safeJson = <T,>(raw: string | null, fallback: T): T => {
      if (!raw) return fallback;
      try {
        return JSON.parse(raw) as T;
      } catch {
        return fallback;
      }
    };

    try {
      let storedTx = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
      let storedBudgets = localStorage.getItem(STORAGE_KEYS.BUDGETS);
      const storedCurrency = localStorage.getItem(STORAGE_KEYS.CURRENCY);
      let storedProfile = localStorage.getItem(STORAGE_KEYS.PROFILE);
      let storedAccounts = localStorage.getItem(STORAGE_KEYS.ACCOUNTS);
      let storedSavings = localStorage.getItem(STORAGE_KEYS.SAVINGS_GOALS);
      let storedCustomCats = localStorage.getItem(STORAGE_KEYS.CUSTOM_CATEGORIES);
      let storedRecurring = localStorage.getItem(STORAGE_KEYS.RECURRING_RULES);
      let storedTemplates = localStorage.getItem(STORAGE_KEYS.TEMPLATES);
      let storedCards = localStorage.getItem(STORAGE_KEYS.CARDS);
      const storedOnboarded = localStorage.getItem(STORAGE_KEYS.ONBOARDED);
      let storedDemo = localStorage.getItem(STORAGE_KEYS.DEMO_MODE);
      const storedBackup = localStorage.getItem(STORAGE_KEYS.LAST_BACKUP);

      if (
        storedOnboarded !== 'true' &&
        isLegacyUntouchedDemoStorage(storedTx, storedAccounts, storedProfile)
      ) {
        [
          STORAGE_KEYS.TRANSACTIONS,
          STORAGE_KEYS.BUDGETS,
          STORAGE_KEYS.ACCOUNTS,
          STORAGE_KEYS.SAVINGS_GOALS,
          STORAGE_KEYS.CUSTOM_CATEGORIES,
          STORAGE_KEYS.RECURRING_RULES,
          STORAGE_KEYS.TEMPLATES,
          STORAGE_KEYS.PROFILE,
          STORAGE_KEYS.CARDS,
          STORAGE_KEYS.DEMO_MODE,
        ].forEach((k) => {
          try {
            localStorage.removeItem(k);
          } catch {}
        });
        storedTx = null;
        storedBudgets = null;
        storedProfile = null;
        storedAccounts = null;
        storedSavings = null;
        storedCustomCats = null;
        storedRecurring = null;
        storedTemplates = null;
        storedCards = null;
        storedDemo = null;
      }

      if (storedOnboarded === 'true') {
        setHasCompletedOnboarding(true);
      } else if (storedTx || storedProfile || storedAccounts) {
        // Returning user or test harness pre-seeded storage with real data
        setHasCompletedOnboarding(true);
      } else {
        setHasCompletedOnboarding(false);
      }

      setIsDemoMode(storedDemo === 'true');
      setLastBackupAt(storedBackup || null);

      const parsedTx = safeJson<Transaction[]>(storedTx, []);
      const nextTx = Array.isArray(parsedTx) ? parsedTx : [];
      setTransactions(nextTx);

      const parsedBudgets = safeJson<BudgetGoal[]>(storedBudgets, []);
      const nextBudgets = Array.isArray(parsedBudgets) ? parsedBudgets : [];
      setBudgetGoals(nextBudgets);

      const parsedAccounts = safeJson<Account[]>(storedAccounts, []);
      const nextAccounts = Array.isArray(parsedAccounts) ? parsedAccounts : [];
      setAccounts(nextAccounts);

      const parsedSavings = safeJson<SavingsGoal[]>(storedSavings, []);
      const nextSavings = Array.isArray(parsedSavings) ? parsedSavings : [];
      setSavingsGoals(nextSavings);

      const parsedCustomCats = safeJson<CategoryDefinition[]>(storedCustomCats, []);
      const nextCustomCats = Array.isArray(parsedCustomCats) ? parsedCustomCats : [];
      setCustomCategories(nextCustomCats);

      const parsedRecurring = safeJson<RecurringRule[]>(storedRecurring, []);
      const nextRecurring = Array.isArray(parsedRecurring) ? parsedRecurring : [];
      setRecurringRules(nextRecurring);

      const parsedTemplates = safeJson<QuickTemplate[]>(storedTemplates, []);
      const nextTemplates = Array.isArray(parsedTemplates) ? parsedTemplates : [];
      setQuickTemplates(nextTemplates);

      const parsedCurrency = safeJson(storedCurrency, CURRENCIES[0]);
      const nextCurrency = parsedCurrency && parsedCurrency.code ? parsedCurrency : CURRENCIES[0];
      setCurrencyState(nextCurrency);

      let nextProfile = DEFAULT_USER_PROFILE;
      if (storedProfile) {
        const parsed = safeJson<Partial<UserProfile> | null>(storedProfile, null);
        if (parsed && parsed.name !== 'Carlic Bolomboy' && parsed.email !== 'carlic@gmai.com') {
          const sanitizedSubtitle =
            !parsed.greetingSubtitle || parsed.greetingSubtitle === LEGACY_SUBTITLE
              ? DEFAULT_USER_PROFILE.greetingSubtitle
              : parsed.greetingSubtitle;
          nextProfile = {
            ...DEFAULT_USER_PROFILE,
            ...parsed,
            greetingSubtitle: sanitizedSubtitle,
          };
        }
      }
      setUserProfileState(nextProfile);

      let nextCards: WalletCard[] = [];
      if (storedCards !== null) {
        const parsed = safeJson<unknown>(storedCards, null);
        if (Array.isArray(parsed)) {
          nextCards = parsed.filter(
            (c: any) =>
              c &&
              typeof c.name === 'string' &&
              !isOffensiveTerm(c.name) &&
              validateCardholderName(c.name).isValid &&
              typeof c.cardNumber === 'string' &&
              validateCardNumber(c.cardNumber).isValid
          );
        }
      }
      setCards(nextCards);

      lastSavedRefs.current = {
        [STORAGE_KEYS.TRANSACTIONS]: nextTx,
        [STORAGE_KEYS.BUDGETS]: nextBudgets,
        [STORAGE_KEYS.ACCOUNTS]: nextAccounts,
        [STORAGE_KEYS.SAVINGS_GOALS]: nextSavings,
        [STORAGE_KEYS.CUSTOM_CATEGORIES]: nextCustomCats,
        [STORAGE_KEYS.RECURRING_RULES]: nextRecurring,
        [STORAGE_KEYS.TEMPLATES]: nextTemplates,
        [STORAGE_KEYS.CURRENCY]: nextCurrency,
        [STORAGE_KEYS.PROFILE]: nextProfile,
        [STORAGE_KEYS.CARDS]: nextCards,
      };

      const storedPrivacy = localStorage.getItem(STORAGE_KEYS.PRIVACY);
      setIsPrivacyMode(storedPrivacy === 'true');

      const storedPin = localStorage.getItem(STORAGE_KEYS.PIN);
      const storedPinLaunch = localStorage.getItem(STORAGE_KEYS.PIN_ON_LAUNCH) === 'true';
      setSecurityPinState(storedPin || null);
      setRequirePinOnLaunchState(storedPinLaunch);

      if (!storedPin) {
        setIsAppLocked(false);
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.removeItem(SESSION_KEYS.LOCKED);
        }
      } else if (typeof sessionStorage !== 'undefined') {
        const lockedInSession = sessionStorage.getItem(SESSION_KEYS.LOCKED) === 'true';
        const unlockedInSession = sessionStorage.getItem(SESSION_KEYS.UNLOCKED) === 'true';
        if (lockedInSession || (!options?.fromStorageEvent && storedPinLaunch && !unlockedInSession)) {
          setIsAppLocked(true);
        }
      }

      setStorageStats(calculateLocalStorageUsage());
    } catch {
      lastSavedRefs.current = {};
      setTransactions([]);
      setBudgetGoals([]);
      setAccounts([]);
      setSavingsGoals([]);
      setCustomCategories([]);
      setRecurringRules([]);
      setQuickTemplates([]);
      setCurrencyState(CURRENCIES[0]);
      setUserProfileState(DEFAULT_USER_PROFILE);
      setCards([]);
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
        loadFromLocalStorage({ fromStorageEvent: true });
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [loadFromLocalStorage]);

  const isFirstLoad = useRef(true);

  // Debounced LocalStorage sync (dirty-key check avoids re-serializing unchanged slices)
  useEffect(() => {
    if (!isInitialized) return;
    if (isFirstLoad.current) {
      isFirstLoad.current = false;
      lastSavedRefs.current = {
        [STORAGE_KEYS.TRANSACTIONS]: transactions,
        [STORAGE_KEYS.BUDGETS]: budgetGoals,
        [STORAGE_KEYS.ACCOUNTS]: accounts,
        [STORAGE_KEYS.SAVINGS_GOALS]: savingsGoals,
        [STORAGE_KEYS.CUSTOM_CATEGORIES]: customCategories,
        [STORAGE_KEYS.RECURRING_RULES]: recurringRules,
        [STORAGE_KEYS.TEMPLATES]: quickTemplates,
        [STORAGE_KEYS.CURRENCY]: currency,
        [STORAGE_KEYS.PROFILE]: userProfile,
        [STORAGE_KEYS.CARDS]: cards,
      };
      return;
    }

    const timer = setTimeout(() => {
      try {
        const entries: [string, unknown][] = [
          [STORAGE_KEYS.TRANSACTIONS, transactions],
          [STORAGE_KEYS.BUDGETS, budgetGoals],
          [STORAGE_KEYS.ACCOUNTS, accounts],
          [STORAGE_KEYS.SAVINGS_GOALS, savingsGoals],
          [STORAGE_KEYS.CUSTOM_CATEGORIES, customCategories],
          [STORAGE_KEYS.RECURRING_RULES, recurringRules],
          [STORAGE_KEYS.TEMPLATES, quickTemplates],
          [STORAGE_KEYS.CURRENCY, currency],
          [STORAGE_KEYS.PROFILE, userProfile],
          [STORAGE_KEYS.CARDS, cards],
        ];
        let changed = false;
        for (const [key, val] of entries) {
          if (Object.is(lastSavedRefs.current[key], val)) {
            continue;
          }
          const serialized = JSON.stringify(val);
          if (localStorage.getItem(key) !== serialized) {
            localStorage.setItem(key, serialized);
            changed = true;
          }
          lastSavedRefs.current[key] = val;
        }
        if (changed) {
          setStorageStats(calculateLocalStorageUsage());
        }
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
    quickTemplates,
    currency,
    userProfile,
    cards,
    isInitialized,
    showToast,
  ]);

  // Onboarding completion
  const completeOnboarding = useCallback(
    ({
      name,
      currency: chosenCurrency,
      mode,
      startingCash,
      startingBank,
    }: {
      name: string;
      currency: Currency;
      mode: 'fresh' | 'demo';
      startingCash?: number;
      startingBank?: number;
    }) => {
      const cleanName = name.trim();
      const nextProfile: UserProfile =
        mode === 'demo'
          ? {
              ...DEMO_USER_PROFILE,
              name: cleanName || DEMO_USER_PROFILE.name,
            }
          : {
              ...DEFAULT_USER_PROFILE,
              name: cleanName,
              email: '',
            };

      setUserProfileState(nextProfile);
      setCurrencyState(chosenCurrency);
      setHasCompletedOnboarding(true);
      setIsReopenedOnboarding(false);
      setIsDemoMode(mode === 'demo');
      setSelectedMonth(getCurrentMonthISO());

      if (mode === 'fresh') {
        const starterAccounts: Account[] = [];
        if (startingCash !== undefined && Number.isFinite(startingCash) && startingCash > 0) {
          starterAccounts.push({
            id: 'acc-cash',
            name: 'Cash Wallet',
            type: 'cash',
            openingBalance: startingCash,
            colorScheme: 'sage',
          });
        }
        if (startingBank !== undefined && Number.isFinite(startingBank) && startingBank > 0) {
          starterAccounts.push({
            id: 'acc-bank',
            name: 'Main Bank Account',
            type: 'bank',
            openingBalance: startingBank,
            colorScheme: 'emerald',
          });
        }
        setTransactions([]);
        setBudgetGoals([]);
        setAccounts(starterAccounts);
        setSavingsGoals([]);
        setRecurringRules([]);
        setQuickTemplates([]);
        setCustomCategories([]);
        setCards([]);
      } else {
        setTransactions(INITIAL_TRANSACTIONS);
        setBudgetGoals(INITIAL_BUDGET_GOALS);
        setAccounts(INITIAL_ACCOUNTS);
        setSavingsGoals(INITIAL_SAVINGS_GOALS);
        setRecurringRules(INITIAL_RECURRING_RULES);
        setQuickTemplates([]);
        setCustomCategories([]);
        setCards(INITIAL_CARDS);
      }

      try {
        localStorage.setItem(STORAGE_KEYS.ONBOARDED, 'true');
        localStorage.setItem(STORAGE_KEYS.DEMO_MODE, String(mode === 'demo'));
      } catch {}

      showToast({
        title: cleanName ? `Welcome, ${cleanName}!` : 'Welcome to ClearSpend!',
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
    setIsReopenedOnboarding(true);
    setHasCompletedOnboarding(false);
  }, []);

  const cancelReopenOnboarding = useCallback(() => {
    setIsReopenedOnboarding(false);
    setHasCompletedOnboarding(true);
  }, []);

  // Combined categories (built-in + custom) & O(1) lookup map
  const allCategories = useMemo(
    () => [...CATEGORIES, ...customCategories],
    [customCategories]
  );

  const categoryByLowerNameMap = useMemo(
    () => new Map(allCategories.map((c) => [c.name.trim().toLowerCase(), c])),
    [allCategories]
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

  // Keep selectedMonth synchronized with availableMonths so dropdown and metrics never drift
  useEffect(() => {
    if (selectedMonth !== 'all' && availableMonths.length > 0 && !availableMonths.includes(selectedMonth)) {
      setSelectedMonth(availableMonths[0]);
    }
  }, [selectedMonth, availableMonths]);

  // Month-scoped transactions for monthly spending, income, and budgets
  const monthTransactions = useMemo(() => {
    if (selectedMonth === 'all') return transactions;
    return transactions.filter((tx) => tx.date?.startsWith(selectedMonth));
  }, [transactions, selectedMonth]);

  // Single-pass period-scoped Money In / Money Out + Category Spending Breakdown
  const {
    totalIncome,
    totalExpense,
    categorySpentMap,
    categorySpentLowerMap,
    spendingByCategory,
  } = useMemo(() => {
    let periodIncome = 0;
    let periodExpense = 0;
    const map: Record<string, number> = {};
    const lowerMap: Record<string, number> = {};
    const catStats = new Map<
      string,
      { displayName: string; amount: number; count: number; color?: string }
    >();

    for (const tx of monthTransactions) {
      if (tx.type === 'income') {
        periodIncome += tx.amount;
      } else if (tx.type === 'expense') {
        periodExpense += tx.amount;
        const key = tx.category.trim().toLowerCase();
        lowerMap[key] = (lowerMap[key] || 0) + tx.amount;

        const catDef = categoryByLowerNameMap.get(key);
        const canonicalName = catDef?.name || tx.category.trim();
        map[canonicalName] = (map[canonicalName] || 0) + tx.amount;

        const existing = catStats.get(key);
        if (existing) {
          existing.amount += tx.amount;
          existing.count += 1;
        } else {
          catStats.set(key, {
            displayName: canonicalName,
            amount: tx.amount,
            count: 1,
            color: catDef?.color,
          });
        }
      }
    }

    const totalExp = periodExpense > 0 ? periodExpense : 1;
    const sortedBreakdown = Array.from(catStats.values())
      .map((data) => ({
        name: data.displayName,
        amount: data.amount,
        percentage: Math.round((data.amount / totalExp) * 100),
        color: data.color || '#64748b',
        count: data.count,
      }))
      .sort((a, b) => b.amount - a.amount);

    return {
      totalIncome: periodIncome,
      totalExpense: periodExpense,
      categorySpentMap: map,
      categorySpentLowerMap: lowerMap,
      spendingByCategory: sortedBreakdown,
    };
  }, [monthTransactions, categoryByLowerNameMap]);

  // Synchronize currentSpent in budgetGoals dynamically (case-insensitive match)
  const liveBudgetGoals = useMemo(() => {
    return budgetGoals.map((b) => ({
      ...b,
      currentSpent: categorySpentLowerMap[b.category.trim().toLowerCase()] || 0,
    }));
  }, [budgetGoals, categorySpentLowerMap]);

  // Single-pass account live balances & all-time Net Worth
  const { accountBalances, netBalance } = useMemo(() => {
    const map: Record<string, number> = {};
    let net = 0;

    for (const acc of accounts) {
      map[acc.id] = acc.openingBalance;
      net += acc.openingBalance;
    }

    for (const tx of transactions) {
      if (tx.type === 'income') {
        if (tx.accountId && tx.accountId in map) {
          map[tx.accountId] += tx.amount;
        }
        // Always include non-transfer income in net worth (even if accountId is missing/removed)
        net += tx.amount;
      } else if (tx.type === 'expense') {
        if (tx.accountId && tx.accountId in map) {
          map[tx.accountId] -= tx.amount;
        }
        net -= tx.amount;
      } else if (tx.type === 'transfer') {
        if (tx.accountId && tx.accountId in map) {
          map[tx.accountId] -= tx.amount;
        }
        if (tx.toAccountId && tx.toAccountId in map) {
          map[tx.toAccountId] += tx.amount;
        }
      }
    }

    return { accountBalances: map, netBalance: net };
  }, [accounts, transactions]);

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

  // Single-pass last 6 months cashflow series (Income vs Expense)
  const monthlyCashflowSeries = useMemo<MonthlyCashflowPoint[]>(() => {
    const today = new Date();
    const series: MonthlyCashflowPoint[] = [];
    const byMonth = new Map<string, MonthlyCashflowPoint>();

    for (let i = 5; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-US', { month: 'short' });
      const point: MonthlyCashflowPoint = { month: ym, label, income: 0, expense: 0, net: 0 };
      series.push(point);
      byMonth.set(ym, point);
    }

    for (const tx of transactions) {
      if (!tx.date || tx.date.length < 7) continue;
      const point = byMonth.get(tx.date.slice(0, 7));
      if (!point) continue;
      if (tx.type === 'income') {
        point.income += tx.amount;
      } else if (tx.type === 'expense') {
        point.expense += tx.amount;
      }
    }

    for (const point of series) {
      point.net = point.income - point.expense;
    }

    return series;
  }, [transactions]);

  const formatToastMoney = useCallback(
    (amount: number, decimals = 2) => {
      if (isPrivacyMode) return `${currency.symbol}••••••`;
      return `${currency.symbol}${amount.toLocaleString(undefined, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}`;
    },
    [isPrivacyMode, currency.symbol]
  );

  // Due & Upcoming (next 7 days) recurring rules
  const dueRecurringRules = useMemo(() => {
    const today = getTodayISO();
    return recurringRules.filter((r) => r.active && r.nextDueDate <= today);
  }, [recurringRules]);

  const upcomingRecurringRules = useMemo(() => {
    const now = new Date();
    const today = getLocalTodayISO(now);
    const next7 = new Date(now);
    next7.setDate(now.getDate() + 7);
    const next7ISO = getLocalTodayISO(next7);
    return recurringRules
      .filter((r) => r.active && r.nextDueDate > today && r.nextDueDate <= next7ISO)
      .sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate));
  }, [recurringRules]);

  // Modal Open/Close handlers
  const openAddModal = useCallback((txOrType?: Transaction | 'expense' | 'income' | 'transfer') => {
    if (typeof txOrType === 'string') {
      setEditingTransaction(null);
      setInitialModalType(txOrType);
    } else if (txOrType) {
      setEditingTransaction(txOrType);
      setInitialModalType(txOrType.type);
    } else {
      setEditingTransaction(null);
      setInitialModalType('expense');
    }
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
      if (txData.accountId) {
        setLastUsedAccountId(txData.accountId);
      }

      const flowLabel =
        txData.type === 'income' ? 'Income' : txData.type === 'transfer' ? 'Transfer' : 'Expense';
      showToast({
        title: 'Transaction Recorded Successfully!',
        description: `Added ${flowLabel} of ${formatToastMoney(txData.amount)} under ${txData.category}.`,
        type: 'success',
        duration: 6000,
      });
    },
    [formatToastMoney, showToast]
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
        description: `Copied ${tx.category} (${formatToastMoney(tx.amount)}) for today.`,
        type: 'success',
      });
    },
    [formatToastMoney, showToast]
  );

  const undoLastDelete = useCallback(() => {
    if (!lastDeletedTx) return;
    const { tx, index } = lastDeletedTx;

    setTransactions((prev) => {
      if (prev.some((existing) => existing.id === tx.id)) return prev;
      const copy = [...prev];
      copy.splice(Math.min(index, copy.length), 0, tx);
      return copy;
    });

    setLastDeletedTx(null);

    showToast({
      title: 'Restored transaction',
      description: `${formatToastMoney(tx.amount)} has been restored`,
      type: 'info',
    });
  }, [lastDeletedTx, formatToastMoney, showToast]);

  const deleteTransaction = useCallback(
    (id: string) => {
      const targetIndex = transactions.findIndex((t) => t.id === id);
      if (targetIndex === -1) return;

      const target = transactions[targetIndex];
      setLastDeletedTx({ tx: target, index: targetIndex });
      setTransactions((prev) => prev.filter((t) => t.id !== id));
      setLastAddedTx((prev) => (prev?.id === id ? null : prev));

      showToast({
        title: 'Transaction removed',
        description: `${formatToastMoney(target.amount)} (${target.category})`,
        type: 'info',
        duration: 6000,
        undoAction: () => {
          setTransactions((prev) => {
            if (prev.some((existing) => existing.id === target.id)) return prev;
            const copy = [...prev];
            copy.splice(Math.min(targetIndex, copy.length), 0, target);
            return copy;
          });
          setLastDeletedTx(null);
          showToast({
            title: 'Restored transaction',
            description: `${formatToastMoney(target.amount)} (${target.category}) has been restored`,
            type: 'info',
          });
        },
        undoLabel: 'Undo',
      });
    },
    [transactions, formatToastMoney, showToast]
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
      setLastAddedTx((prev) => (prev && idSet.has(prev.id) ? null : prev));
      showToast({
        title: `Deleted ${removedWithIdx.length} Records`,
        description: 'Selected transactions were removed from your ledger.',
        type: 'info',
        duration: 6000,
        undoLabel: 'Undo',
        undoAction: () => {
          setTransactions((prev) => {
            const copy = [...prev];
            const existingIds = new Set(copy.map((item) => item.id));
            for (const item of removedWithIdx) {
              if (!existingIds.has(item.tx.id)) {
                copy.splice(Math.min(item.idx, copy.length), 0, item.tx);
                existingIds.add(item.tx.id);
              }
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
      let updatedCount = 0;
      setTransactions((prev) =>
        prev.map((tx) => {
          if (idSet.has(tx.id) && tx.type !== 'transfer') {
            updatedCount++;
            return { ...tx, category };
          }
          return tx;
        })
      );
      showToast({
        title: 'Categories Updated',
        description: `Moved ${updatedCount || ids.length} eligible transaction(s) to "${category}".`,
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
      if (!fromAccountId || !toAccountId || fromAccountId === toAccountId || !Number.isFinite(amount) || amount <= 0) {
        return;
      }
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
      setLastUsedAccountId(fromAccountId);
      showToast({
        title: 'Transfer Recorded',
        description: `Moved ${formatToastMoney(amount)} from ${fromAcc?.name || 'source'} to ${toAcc?.name || 'destination'}.`,
        type: 'success',
      });
    },
    [accounts, formatToastMoney, showToast]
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
      const targetIndex = accounts.findIndex((a) => a.id === id);
      if (targetIndex === -1) return;
      const target = accounts[targetIndex];
      const remaining = accounts.filter((a) => a.id !== id);
      const fallbackAccId = remaining[0]?.id;
      const prevRecurring = recurringRules;
      const prevSavings = savingsGoals;

      setAccounts(remaining);
      setRecurringRules((prev) =>
        prev.map((r) => (r.accountId === id ? { ...r, accountId: fallbackAccId } : r))
      );
      setSavingsGoals((prev) =>
        prev.map((g) => (g.accountId === id ? { ...g, accountId: undefined } : g))
      );
      showToast({
        title: 'Account Removed',
        description: `${target.name} removed.`,
        type: 'info',
        duration: 6000,
        undoLabel: 'Undo',
        undoAction: () => {
          setAccounts((prev) => {
            if (prev.some((a) => a.id === target.id)) return prev;
            const copy = [...prev];
            copy.splice(Math.min(targetIndex, copy.length), 0, target);
            return copy;
          });
          setRecurringRules(prevRecurring);
          setSavingsGoals(prevSavings);
          showToast({ title: 'Account Restored', description: target.name, type: 'success' });
        },
      });
    },
    [accounts, recurringRules, savingsGoals, showToast]
  );

  const reconcileAccountBalance = useCallback(
    (accountId: string, actualBalance: number) => {
      const targetAcc = accounts.find((a) => a.id === accountId);
      if (!targetAcc || !Number.isFinite(actualBalance)) return;

      const currentBalance = accountBalances[accountId] ?? targetAcc.openingBalance;
      const delta = Math.round((actualBalance - currentBalance) * 100) / 100;
      if (Math.abs(delta) < 0.01) {
        showToast({
          title: 'Balance already up to date',
          description: `${targetAcc.name} matches your entered balance.`,
          type: 'info',
        });
        return;
      }

      const adjTx: Transaction = {
        id: 'tx-adj-' + Math.random().toString(36).substring(2, 9) + '-' + Date.now(),
        type: delta > 0 ? 'income' : 'expense',
        amount: Math.abs(delta),
        category: delta > 0 ? 'Other Income' : 'Other Expense',
        date: getTodayISO(),
        accountId,
        note: 'Balance adjustment',
      };
      setTransactions((prev) => [adjTx, ...prev]);

      showToast({
        title: 'Account Balance Reconciled',
        description: `Logged ${delta > 0 ? '+' : '-'}${formatToastMoney(Math.abs(delta))} adjustment for ${targetAcc.name}.`,
        type: 'success',
        duration: 6000,
        undoLabel: 'Undo',
        undoAction: () => {
          setTransactions((prev) => prev.filter((t) => t.id !== adjTx.id));
          showToast({
            title: 'Balance Adjustment Undone',
            description: `Removed adjustment for ${targetAcc.name}.`,
            type: 'info',
          });
        },
      });
    },
    [accounts, accountBalances, formatToastMoney, showToast]
  );

  // Quick-Log Templates CRUD & 1-Tap Execution
  const addQuickTemplate = useCallback(
    (tpl: Omit<QuickTemplate, 'id'>) => {
      const cleanLabel = tpl.label.trim();
      if (!cleanLabel || !Number.isFinite(tpl.amount) || tpl.amount <= 0) return;

      const isDup = quickTemplates.some(
        (existing) =>
          existing.label.toLowerCase() === cleanLabel.toLowerCase() &&
          existing.amount === tpl.amount &&
          existing.category === tpl.category &&
          existing.type === tpl.type
      );
      if (isDup) {
        showToast({
          title: 'Template Already Pinned',
          description: `"${cleanLabel}" is already in your Quick Templates.`,
          type: 'info',
        });
        return;
      }

      const newTpl: QuickTemplate = {
        ...tpl,
        label: cleanLabel,
        id: 'tpl-' + Math.random().toString(36).substring(2, 9) + '-' + Date.now(),
      };
      setQuickTemplates((prev) => [newTpl, ...prev].slice(0, 12));
      showToast({
        title: 'Quick Template Pinned',
        description: `"${cleanLabel}" (${formatToastMoney(tpl.amount)}) is ready for 1-tap logging.`,
        type: 'success',
      });
    },
    [quickTemplates, formatToastMoney, showToast]
  );

  const deleteQuickTemplate = useCallback(
    (id: string) => {
      const targetIndex = quickTemplates.findIndex((t) => t.id === id);
      if (targetIndex === -1) return;
      const removed = quickTemplates[targetIndex];
      setQuickTemplates((prev) => prev.filter((t) => t.id !== id));
      showToast({
        title: 'Quick Template Removed',
        description: removed.label,
        type: 'info',
        duration: 6000,
        undoLabel: 'Undo',
        undoAction: () => {
          setQuickTemplates((prev) => {
            if (prev.some((t) => t.id === removed.id)) return prev;
            const copy = [...prev];
            copy.splice(Math.min(targetIndex, copy.length), 0, removed);
            return copy;
          });
        },
      });
    },
    [quickTemplates, showToast]
  );

  const runQuickTemplate = useCallback(
    (id: string) => {
      const tpl = quickTemplates.find((t) => t.id === id);
      if (!tpl) return;

      const validAccountId =
        tpl.accountId && accounts.some((a) => a.id === tpl.accountId)
          ? tpl.accountId
          : accounts[0]?.id;

      const newTx: Transaction = {
        id: 'tx-tpl-' + Math.random().toString(36).substring(2, 9) + '-' + Date.now(),
        type: tpl.type,
        amount: tpl.amount,
        category: tpl.category,
        date: getTodayISO(),
        accountId: validAccountId,
        note: tpl.note || tpl.label,
      };
      setTransactions((prev) => [newTx, ...prev]);
      setLastAddedTx(newTx);
      if (validAccountId) {
        setLastUsedAccountId(validAccountId);
      }

      showToast({
        title: `Logged "${tpl.label}"`,
        description: `${tpl.type === 'income' ? '+' : '-'}${formatToastMoney(tpl.amount)} under ${tpl.category}.`,
        type: 'success',
        duration: 6000,
        undoLabel: 'Undo',
        undoAction: () => {
          setTransactions((prev) => prev.filter((t) => t.id !== newTx.id));
          showToast({
            title: 'Template Entry Undone',
            description: `Removed ${tpl.label}.`,
            type: 'info',
          });
        },
      });
    },
    [quickTemplates, accounts, formatToastMoney, showToast]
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
        description: `Tracking "${goal.name}" (${formatToastMoney(goal.targetAmount, 0)}).`,
        type: 'success',
      });
    },
    [formatToastMoney, showToast]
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
      const targetIndex = savingsGoals.findIndex((g) => g.id === id);
      if (targetIndex === -1) return;
      const target = savingsGoals[targetIndex];
      setSavingsGoals((prev) => prev.filter((g) => g.id !== id));
      showToast({
        title: 'Savings Goal Removed',
        description: target.name,
        type: 'info',
        duration: 6000,
        undoLabel: 'Undo',
        undoAction: () => {
          setSavingsGoals((prev) => {
            if (prev.some((g) => g.id === target.id)) return prev;
            const copy = [...prev];
            copy.splice(Math.min(targetIndex, copy.length), 0, target);
            return copy;
          });
          showToast({ title: 'Savings Goal Restored', description: target.name, type: 'success' });
        },
      });
    },
    [savingsGoals, showToast]
  );

  const contributeToSavingsGoal = useCallback(
    (goalId: string, deltaAmount: number, options?: { syncWithAccountId?: string }) => {
      const target = savingsGoals.find((g) => g.id === goalId);
      if (!target || deltaAmount === 0) return;

      const nextAmount = Math.max(0, target.currentAmount + deltaAmount);
      const actualDelta = nextAmount - target.currentAmount;
      setSavingsGoals((prev) =>
        prev.map((g) => (g.id === goalId ? { ...g, currentAmount: nextAmount } : g))
      );

      let syncedAccName: string | undefined;
      if (options?.syncWithAccountId && actualDelta !== 0) {
        const sourceAcc = accounts.find((a) => a.id === options.syncWithAccountId);
        if (sourceAcc) {
          syncedAccName = sourceAcc.name;
          const absDelta = Math.abs(actualDelta);
          const hasDistinctGoalAcc = Boolean(
            target.accountId &&
              target.accountId !== sourceAcc.id &&
              accounts.some((a) => a.id === target.accountId)
          );

          const syncTx: Transaction = hasDistinctGoalAcc
            ? {
                id: 'tx-sg-' + Math.random().toString(36).substring(2, 9) + '-' + Date.now(),
                type: 'transfer',
                amount: absDelta,
                category: 'Account Transfer',
                date: getTodayISO(),
                accountId: actualDelta > 0 ? sourceAcc.id : target.accountId,
                toAccountId: actualDelta > 0 ? target.accountId : sourceAcc.id,
                note: `${actualDelta > 0 ? 'Savings deposit' : 'Savings withdrawal'}: ${target.name}`,
              }
            : {
                id: 'tx-sg-' + Math.random().toString(36).substring(2, 9) + '-' + Date.now(),
                type: actualDelta > 0 ? 'expense' : 'income',
                amount: absDelta,
                category: actualDelta > 0 ? 'Other Expense' : 'Other Income',
                date: getTodayISO(),
                accountId: sourceAcc.id,
                note: `${actualDelta > 0 ? 'Savings deposit' : 'Savings withdrawal'}: ${target.name}`,
              };

          setTransactions((prev) => [syncTx, ...prev]);
        }
      }

      showToast({
        title: deltaAmount > 0 ? 'Savings Deposit Recorded' : 'Savings Withdrawn',
        description: syncedAccName
          ? `${target.name}: ${formatToastMoney(nextAmount, 0)} saved (synced with ${syncedAccName}).`
          : `${target.name}: ${formatToastMoney(nextAmount, 0)} saved.`,
        type: deltaAmount > 0 ? 'success' : 'info',
      });
    },
    [savingsGoals, accounts, formatToastMoney, showToast]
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
      const targetIndex = customCategories.findIndex((c) => c.id === id);
      if (targetIndex === -1) return;
      const target = customCategories[targetIndex];
      setCustomCategories((prev) => prev.filter((c) => c.id !== id));
      showToast({
        title: 'Custom Category Removed',
        description: `"${target.name}" removed.`,
        type: 'info',
        duration: 6000,
        undoLabel: 'Undo',
        undoAction: () => {
          setCustomCategories((prev) => {
            if (prev.some((c) => c.id === target.id)) return prev;
            const copy = [...prev];
            copy.splice(Math.min(targetIndex, copy.length), 0, target);
            return copy;
          });
          showToast({ title: 'Custom Category Restored', description: target.name, type: 'success' });
        },
      });
    },
    [customCategories, showToast]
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
      const targetIndex = recurringRules.findIndex((r) => r.id === id);
      if (targetIndex === -1) return;
      const target = recurringRules[targetIndex];
      setRecurringRules((prev) => prev.filter((r) => r.id !== id));
      showToast({
        title: 'Recurring Item Removed',
        description: target.title,
        type: 'info',
        duration: 6000,
        undoLabel: 'Undo',
        undoAction: () => {
          setRecurringRules((prev) => {
            if (prev.some((r) => r.id === target.id)) return prev;
            const copy = [...prev];
            copy.splice(Math.min(targetIndex, copy.length), 0, target);
            return copy;
          });
          showToast({ title: 'Recurring Item Restored', description: target.title, type: 'success' });
        },
      });
    },
    [recurringRules, showToast]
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
        description: `Logged "${rule.title}" (${formatToastMoney(rule.amount, 0)}). Next due ${nextDate}.`,
        type: 'success',
      });
    },
    [recurringRules, formatToastMoney, showToast]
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
        currentSpent: categorySpentLowerMap[goalData.category.trim().toLowerCase()] || 0,
      };

      setBudgetGoals((prev) => [...prev, newGoal]);
      showToast({
        title: 'Budget target added',
        description: `${goalData.category} limit set to ${formatToastMoney(goalData.limitAmount, 0)}`,
        type: 'success',
      });
    },
    [budgetGoals, categorySpentLowerMap, formatToastMoney, showToast, updateBudgetGoal]
  );

  const deleteBudgetGoal = useCallback(
    (id: string) => {
      const targetIndex = budgetGoals.findIndex((item) => item.id === id);
      if (targetIndex === -1) return;
      const target = budgetGoals[targetIndex];
      setBudgetGoals((prev) => prev.filter((item) => item.id !== id));
      showToast({
        title: 'Budget target removed',
        description: target.category,
        type: 'info',
        duration: 6000,
        undoLabel: 'Undo',
        undoAction: () => {
          setBudgetGoals((prev) => {
            if (prev.some((b) => b.id === target.id)) return prev;
            const copy = [...prev];
            copy.splice(Math.min(targetIndex, copy.length), 0, target);
            return copy;
          });
          showToast({ title: 'Budget target restored', description: target.category, type: 'success' });
        },
      });
    },
    [budgetGoals, showToast]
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
    setQuickTemplates([]);
    setCustomCategories([]);
    setCurrencyState(CURRENCIES[0]);
    setUserProfileState(DEMO_USER_PROFILE);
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
      localStorage.setItem(STORAGE_KEYS.TEMPLATES, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.CUSTOM_CATEGORIES, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.CURRENCY, JSON.stringify(CURRENCIES[0]));
      localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(DEMO_USER_PROFILE));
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
    setTransactions([]);
    setBudgetGoals([]);
    setAccounts([]);
    setSavingsGoals([]);
    setRecurringRules([]);
    setQuickTemplates([]);
    setCustomCategories([]);
    setCards([]);
    setSelectedMonth(getCurrentMonthISO());
    setIsDemoMode(false);
    setLastAddedTx(null);
    setLastDeletedTx(null);
    try {
      localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.BUDGETS, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.ACCOUNTS, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.SAVINGS_GOALS, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.RECURRING_RULES, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.TEMPLATES, JSON.stringify([]));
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
            if (prev.some((c) => c.id === removedCard.id)) return prev;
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
      quickTemplates,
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
    quickTemplates,
    transactions,
    budgetGoals,
    cards,
    markBackupTimestamp,
  ]);

  const exportTransactionsCSV = useCallback(() => {
    const header = [
      'Date',
      'Type',
      'Category',
      `Amount (${currency.code})`,
      'Account',
      'To Account',
      'Note',
    ].join(',');
    const accountNameById = new Map(accounts.map((a) => [a.id, a.name]));
    const rows = transactions.map((tx) => {
      const accName = tx.accountId ? accountNameById.get(tx.accountId) || '' : '';
      const toAccName = tx.toAccountId ? accountNameById.get(tx.toAccountId) || '' : '';
      const typeLabel =
        tx.type === 'income' ? 'Money In' : tx.type === 'transfer' ? 'Transfer' : 'Money Out';
      return [
        escapeCsvCell(tx.date),
        escapeCsvCell(typeLabel),
        escapeCsvCell(tx.category),
        escapeCsvCell(tx.amount.toFixed(2)),
        escapeCsvCell(accName),
        escapeCsvCell(toAccName),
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
        const parsedResult = validateBackupPayload(raw);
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
          !parsed.quickTemplates &&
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
        if (Array.isArray(parsed.quickTemplates)) setQuickTemplates(parsed.quickTemplates);
        if (parsed.currency) setCurrencyState(parsed.currency);
        if (parsed.userProfile) {
          setUserProfileState((prev) => ({
            ...prev,
            ...parsed.userProfile,
          }));
        }
        if (Array.isArray(parsed.cards)) setCards(parsed.cards);

        setHasCompletedOnboarding(true);
        setIsReopenedOnboarding(false);
        setSelectedMonth(getCurrentMonthISO());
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
      const accountIdByLowerName = new Map(
        accounts.map((a) => [a.name.trim().toLowerCase(), a.id])
      );
      const resolveAccountId = (name?: string) => {
        if (!name) return undefined;
        return accountIdByLowerName.get(name.trim().toLowerCase());
      };

      const makeFingerprint = (tx: {
        date: string;
        type: string;
        amount: number;
        category: string;
        note?: string;
      }) =>
        `${tx.date}|${tx.type}|${tx.amount.toFixed(2)}|${tx.category.trim().toLowerCase()}|${(tx.note || '').trim().toLowerCase()}`;

      const existingFingerprints = new Set(transactions.map(makeFingerprint));
      const newTxs: Transaction[] = [];
      let duplicateCount = 0;

      result.transactions.forEach((row, idx) => {
        const fp = makeFingerprint(row);
        if (existingFingerprints.has(fp)) {
          duplicateCount++;
          return;
        }
        existingFingerprints.add(fp);

        const { accountName, toAccountName, ...txFields } = row;
        const resolvedAcc = resolveAccountId(accountName) || defaultAccId;
        const resolvedToAcc = resolveAccountId(toAccountName);
        newTxs.push({
          ...txFields,
          accountId: resolvedAcc,
          toAccountId: txFields.type === 'transfer' ? resolvedToAcc : undefined,
          id: 'tx-csv-' + idx + '-' + Math.random().toString(36).substring(2, 7) + '-' + Date.now(),
        });
      });

      if (newTxs.length === 0) {
        showToast({
          title: duplicateCount > 0 ? 'No New Transactions' : 'No Transactions Imported',
          description:
            duplicateCount > 0
              ? `Skipped ${duplicateCount} duplicate row(s) already in your ledger.`
              : 'No new rows were imported.',
          type: 'info',
        });
        return { imported: 0, skipped: result.skippedRows, duplicates: duplicateCount };
      }

      setTransactions((prev) => [...newTxs, ...prev]);
      const notes: string[] = [];
      if (duplicateCount > 0) notes.push(`skipped ${duplicateCount} duplicate(s)`);
      if (result.skippedRows > 0) notes.push(`skipped ${result.skippedRows} invalid row(s)`);

      showToast({
        title: `Imported ${newTxs.length} Transactions`,
        description:
          notes.length > 0
            ? `Added new entries (${notes.join(', ')}).`
            : 'All rows added to your local ledger.',
        type: 'success',
      });
      return { imported: newTxs.length, skipped: result.skippedRows, duplicates: duplicateCount };
    },
    [accounts, transactions, showToast]
  );

  const contextValue = useMemo<FinanceContextType>(
    () => ({
      isInitialized,
      hasCompletedOnboarding,
      isReopenedOnboarding,
      isDemoMode,
      completeOnboarding,
      reopenOnboarding,
      cancelReopenOnboarding,
      transactions,
      budgetGoals: liveBudgetGoals,
      accounts,
      accountBalances,
      savingsGoals,
      customCategories,
      allCategories,
      recurringRules,
      dueRecurringRules,
      upcomingRecurringRules,
      quickTemplates,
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
      initialModalType,
      lastUsedAccountId,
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
      reconcileAccountBalance,
      addQuickTemplate,
      deleteQuickTemplate,
      runQuickTemplate,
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
      isReopenedOnboarding,
      isDemoMode,
      completeOnboarding,
      reopenOnboarding,
      cancelReopenOnboarding,
      transactions,
      liveBudgetGoals,
      accounts,
      accountBalances,
      savingsGoals,
      customCategories,
      allCategories,
      recurringRules,
      dueRecurringRules,
      upcomingRecurringRules,
      quickTemplates,
      currency,
      userProfile,
      searchQuery,
      selectedMonth,
      availableMonths,
      updateUserProfile,
      isAddModalOpen,
      editingTransaction,
      initialModalType,
      lastUsedAccountId,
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
      reconcileAccountBalance,
      addQuickTemplate,
      deleteQuickTemplate,
      runQuickTemplate,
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
