'use client';

import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Transaction, BudgetGoal, Currency, UserProfile, WalletCard } from '@/lib/types';
import { INITIAL_TRANSACTIONS, INITIAL_BUDGET_GOALS, INITIAL_CARDS, CURRENCIES, CATEGORIES } from '@/lib/constants';
import { isOffensiveTerm, validateCardholderName, validateCardNumber } from '@/lib/validation';
import { useToast } from './ToastContext';

export const DEFAULT_USER_PROFILE: UserProfile = {
  name: 'Jeffrey Mongaya',
  email: 'jeffreymongaya2@gmail.com',
  avatarUrl: '',
  greetingSubtitle: 'Explore information and activity about your property',
  projectsCount: 26,
  followersCount: 356,
  followingCount: 68,
};

interface FinanceContextType {
  transactions: Transaction[];
  budgetGoals: BudgetGoal[];
  currency: Currency;
  userProfile: UserProfile;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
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
  undoLastDelete: () => void;
  addBudgetGoal: (goal: Omit<BudgetGoal, 'id' | 'currentSpent'>) => void;
  updateBudgetGoal: (id: string, goal: Partial<BudgetGoal>) => void;
  deleteBudgetGoal: (id: string) => void;
  setCurrency: (currency: Currency) => void;
  resetToSampleData: () => void;
  exportDataJSON: () => string;
  importDataJSON: (jsonString: string) => boolean;
  lastAddedTx: Transaction | null;
  clearLastAddedTx: () => void;
  // Wallet Cards state & actions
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
  updateSecurityPin: (pin: string | null) => void;
  // Computed values
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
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
  CURRENCY: 'budget_app_currency_v2', // v2 defaults to PHP
  PROFILE: 'budget_app_user_profile_v2',
  CARDS: 'budget_app_wallet_cards_v1',
  PRIVACY: 'budget_app_privacy_mode_v1',
  PIN: 'budget_app_security_pin_v1',
};

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const { showToast } = useToast();

  const [transactions, setTransactions] = useState<Transaction[]>(INITIAL_TRANSACTIONS);
  const [budgetGoals, setBudgetGoals] = useState<BudgetGoal[]>(INITIAL_BUDGET_GOALS);
  const [currency, setCurrencyState] = useState<Currency>(CURRENCIES[0]); // Defaults to PHP ₱
  const [userProfile, setUserProfileState] = useState<UserProfile>(DEFAULT_USER_PROFILE);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isInitialized, setIsInitialized] = useState(false);

  // Cards state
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

  // Modal UI state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);

  // Undo stack for deleted transactions
  const [lastDeletedTx, setLastDeletedTx] = useState<{ tx: Transaction; index: number } | null>(null);

  // Newly recorded transaction notification state
  const [lastAddedTx, setLastAddedTx] = useState<Transaction | null>(null);
  const clearLastAddedTx = useCallback(() => setLastAddedTx(null), []);

  // Initialize from LocalStorage or seed data
  useEffect(() => {
    try {
      const storedTx = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
      const storedBudgets = localStorage.getItem(STORAGE_KEYS.BUDGETS);
      const storedCurrency = localStorage.getItem(STORAGE_KEYS.CURRENCY);
      const storedProfile = localStorage.getItem(STORAGE_KEYS.PROFILE);

      if (storedTx) {
        setTransactions(JSON.parse(storedTx));
      } else {
        setTransactions(INITIAL_TRANSACTIONS);
        localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(INITIAL_TRANSACTIONS));
      }

      if (storedBudgets) {
        setBudgetGoals(JSON.parse(storedBudgets));
      } else {
        setBudgetGoals(INITIAL_BUDGET_GOALS);
        localStorage.setItem(STORAGE_KEYS.BUDGETS, JSON.stringify(INITIAL_BUDGET_GOALS));
      }

      if (storedCurrency) {
        setCurrencyState(JSON.parse(storedCurrency));
      } else {
        setCurrencyState(CURRENCIES[0]); // Philippine Peso default
        localStorage.setItem(STORAGE_KEYS.CURRENCY, JSON.stringify(CURRENCIES[0]));
      }

      if (storedProfile) {
        try {
          const parsed = JSON.parse(storedProfile);
          if (parsed.name === 'Carlic Bolomboy' || parsed.email === 'carlic@gmai.com') {
            setUserProfileState(DEFAULT_USER_PROFILE);
            localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(DEFAULT_USER_PROFILE));
          } else {
            setUserProfileState({ ...DEFAULT_USER_PROFILE, ...parsed });
          }
        } catch {
          setUserProfileState(DEFAULT_USER_PROFILE);
        }
      } else {
        setUserProfileState(DEFAULT_USER_PROFILE);
        localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(DEFAULT_USER_PROFILE));
      }

      const storedCards = localStorage.getItem(STORAGE_KEYS.CARDS);
      if (storedCards) {
        try {
          const parsed = JSON.parse(storedCards);
          if (Array.isArray(parsed)) {
            // Filter out any card with offensive terms or invalid patterns
            const sanitized = parsed.filter(
              (c: any) =>
                c &&
                typeof c.name === 'string' &&
                !isOffensiveTerm(c.name) &&
                validateCardholderName(c.name).isValid &&
                typeof c.cardNumber === 'string' &&
                validateCardNumber(c.cardNumber).isValid
            );
            if (sanitized.length > 0) {
              setCards(sanitized);
            } else {
              setCards(INITIAL_CARDS);
              localStorage.setItem(STORAGE_KEYS.CARDS, JSON.stringify(INITIAL_CARDS));
            }
          } else {
            setCards(INITIAL_CARDS);
          }
        } catch {
          setCards(INITIAL_CARDS);
        }
      } else {
        setCards(INITIAL_CARDS);
        localStorage.setItem(STORAGE_KEYS.CARDS, JSON.stringify(INITIAL_CARDS));
      }

      const storedPrivacy = localStorage.getItem(STORAGE_KEYS.PRIVACY);
      if (storedPrivacy === 'true') {
        setIsPrivacyMode(true);
      }

      const storedPin = localStorage.getItem(STORAGE_KEYS.PIN);
      if (storedPin) {
        setSecurityPinState(storedPin);
      }
    } catch {
      setTransactions(INITIAL_TRANSACTIONS);
      setBudgetGoals(INITIAL_BUDGET_GOALS);
      setCurrencyState(CURRENCIES[0]);
      setCards(INITIAL_CARDS);
    } finally {
      setIsInitialized(true);
    }
  }, []);

  const isFirstLoad = useRef(true);

  // Debounced LocalStorage sync to prevent main-thread locking on rapid updates or startup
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
        localStorage.setItem(STORAGE_KEYS.CURRENCY, JSON.stringify(currency));
        localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(userProfile));
        localStorage.setItem(STORAGE_KEYS.CARDS, JSON.stringify(cards));
      } catch {
        // Storage full or quota exceeded
      }
    }, 150);

    return () => clearTimeout(timer);
  }, [transactions, budgetGoals, currency, userProfile, cards, isInitialized]);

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

  // Computed live category spent map from all expense transactions
  const categorySpentMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const tx of transactions) {
      if (tx.type === 'expense') {
        map[tx.category] = (map[tx.category] || 0) + tx.amount;
      }
    }
    return map;
  }, [transactions]);

  // Synchronize currentSpent in budgetGoals dynamically
  const liveBudgetGoals = useMemo(() => {
    return budgetGoals.map((b) => ({
      ...b,
      currentSpent: categorySpentMap[b.category] || 0,
    }));
  }, [budgetGoals, categorySpentMap]);

  // Financial totals
  const { totalIncome, totalExpense, netBalance } = useMemo(() => {
    let income = 0;
    let expense = 0;

    for (const tx of transactions) {
      if (tx.type === 'income') {
        income += tx.amount;
      } else {
        expense += tx.amount;
      }
    }

    return {
      totalIncome: income,
      totalExpense: expense,
      netBalance: income - expense,
    };
  }, [transactions]);

  // Aggregated spending for pie charts & tables
  const spendingByCategory = useMemo(() => {
    const totalExp = totalExpense > 0 ? totalExpense : 1;
    const catMap: Record<string, { amount: number; count: number }> = {};

    for (const tx of transactions) {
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
        const catDef = CATEGORIES.find((c) => c.name.toLowerCase() === name.toLowerCase());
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
  }, [transactions, totalExpense]);

  // Modal Open/Close handlers
  const openAddModal = useCallback((tx?: Transaction) => {
    if (tx) {
      setEditingTransaction(tx);
    } else {
      setEditingTransaction(null);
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

      showToast({
        title: 'Transaction Recorded Successfully!',
        description: `Added ${txData.type === 'income' ? 'Income' : 'Expense'} of ${currency.symbol}${txData.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} under ${txData.category}.`,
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

      // Show Undo Toast (HCI Error Prevention & Recovery)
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

  // Budget Goals CRUD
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
    [budgetGoals, categorySpentMap, currency.symbol, showToast]
  );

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
    (newCurrency: Currency) => {
      setCurrencyState(newCurrency);
      showToast({
        title: 'Currency updated',
        description: `Set to ${newCurrency.name}`,
        type: 'info',
      });
    },
    [showToast]
  );

  const resetToSampleData = useCallback(() => {
    setTransactions(INITIAL_TRANSACTIONS);
    setBudgetGoals(INITIAL_BUDGET_GOALS);
    setCurrencyState(CURRENCIES[0]); // Philippine Peso
    setUserProfileState(DEFAULT_USER_PROFILE);
    setCards(INITIAL_CARDS);
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(INITIAL_TRANSACTIONS));
    localStorage.setItem(STORAGE_KEYS.BUDGETS, JSON.stringify(INITIAL_BUDGET_GOALS));
    localStorage.setItem(STORAGE_KEYS.CURRENCY, JSON.stringify(CURRENCIES[0]));
    localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(DEFAULT_USER_PROFILE));
    localStorage.setItem(STORAGE_KEYS.CARDS, JSON.stringify(INITIAL_CARDS));
    showToast({
      title: 'Sample data restored',
      description: 'System reloaded with default Philippine Peso (₱) sample records',
      type: 'info',
    });
  }, [showToast]);

  const addCard = useCallback(
    (cardData: Omit<WalletCard, 'id'>) => {
      const nameCheck = validateCardholderName(cardData.name);
      const numCheck = validateCardNumber(cardData.cardNumber);
      if (!nameCheck.isValid || !numCheck.isValid) {
        return false;
      }
      const cleanDigits = cardData.cardNumber.replace(/\D/g, '');
      const last4 = cleanDigits.slice(-4) || '1234';
      const newCard: WalletCard = {
        ...cardData,
        id: 'card-' + Math.random().toString(36).substring(2, 9) + '-' + Date.now(),
      };

      setCards((prev) => [newCard, ...prev]);
      return true;
    },
    []
  );

  const deleteCard = useCallback(
    (id: string) => {
      let removedCard: WalletCard | undefined;
      setCards((prev) => {
        removedCard = prev.find((c) => c.id === id);
        return prev.filter((c) => c.id !== id);
      });

      const last4 = removedCard?.cardNumber?.replace(/\D/g, '').slice(-4) || 'card';
      showToast({
        title: 'Card Removed',
        description: `Card ending in •••• ${last4} has been removed from your wallet.`,
        type: 'info',
        duration: 6000,
        undoAction: removedCard
          ? () => {
              setCards((prev) => [removedCard!, ...prev]);
              showToast({
                title: 'Card Restored',
                description: `Card ending in •••• ${last4} has been restored to your wallet.`,
                type: 'success',
              });
            }
          : undefined,
        undoLabel: 'Undo',
      });
    },
    [showToast]
  );

  const setActiveCard = useCallback(
    (id: string) => {
      setCards((prev) => {
        const index = prev.findIndex((c) => c.id === id);
        if (index <= 0) return prev;
        const target = prev[index];
        const rest = prev.filter((c) => c.id !== id);
        return [target, ...rest];
      });
    },
    []
  );

  const togglePrivacyMode = useCallback(() => {
    setIsPrivacyMode((prev) => {
      const next = !prev;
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
      return next;
    });
  }, [showToast]);

  const updateSecurityPin = useCallback((pin: string | null) => {
    setSecurityPinState(pin);
    try {
      if (pin) {
        localStorage.setItem(STORAGE_KEYS.PIN, pin);
      } else {
        localStorage.removeItem(STORAGE_KEYS.PIN);
      }
    } catch {}
  }, []);

  const exportDataJSON = useCallback(() => {
    const data = {
      version: 2,
      exportedAt: new Date().toISOString(),
      currency,
      userProfile,
      transactions,
      budgetGoals,
    };
    return JSON.stringify(data, null, 2);
  }, [currency, userProfile, transactions, budgetGoals]);

  const importDataJSON = useCallback(
    (jsonString: string) => {
      try {
        const parsed = JSON.parse(jsonString);
        if (Array.isArray(parsed.transactions)) {
          setTransactions(parsed.transactions);
        }
        if (Array.isArray(parsed.budgetGoals)) {
          setBudgetGoals(parsed.budgetGoals);
        }
        if (parsed.currency) {
          setCurrencyState(parsed.currency);
        }
        if (parsed.userProfile) {
          setUserProfileState(parsed.userProfile);
        }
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

  const contextValue = useMemo<FinanceContextType>(
    () => ({
      transactions,
      budgetGoals: liveBudgetGoals,
      currency,
      userProfile,
      searchQuery,
      setSearchQuery,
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
      undoLastDelete,
      addBudgetGoal,
      updateBudgetGoal,
      deleteBudgetGoal,
      setCurrency,
      resetToSampleData,
      exportDataJSON,
      importDataJSON,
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
      totalIncome,
      totalExpense,
      netBalance,
      categorySpentMap,
      spendingByCategory,
    }),
    [
      transactions,
      liveBudgetGoals,
      currency,
      userProfile,
      searchQuery,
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
      undoLastDelete,
      addBudgetGoal,
      updateBudgetGoal,
      deleteBudgetGoal,
      setCurrency,
      resetToSampleData,
      exportDataJSON,
      importDataJSON,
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
      totalIncome,
      totalExpense,
      netBalance,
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
