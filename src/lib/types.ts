export type TransactionType = 'income' | 'expense' | 'transfer';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  date: string; // ISO format (YYYY-MM-DD)
  note?: string;
  accountId?: string;
  toAccountId?: string;
}

export interface BudgetGoal {
  id: string;
  category: string;
  limitAmount: number;
  currentSpent: number;
}

export type AccountType = 'cash' | 'bank' | 'savings' | 'ewallet' | 'credit';

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  openingBalance: number;
  last4?: string;
  colorScheme?: 'sage' | 'emerald' | 'dark' | 'amber';
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate?: string;
  accountId?: string;
  icon?: string;
  color?: string;
}

export type RecurringFrequency = 'weekly' | 'biweekly' | 'monthly' | 'quarterly' | 'yearly';

export interface QuickTemplate {
  id: string;
  label: string;
  type: 'expense' | 'income';
  amount: number;
  category: string;
  accountId?: string;
  note?: string;
}

export interface RecurringRule {
  id: string;
  title: string;
  type: 'income' | 'expense';
  amount: number;
  category: string;
  accountId?: string;
  frequency: RecurringFrequency;
  nextDueDate: string; // YYYY-MM-DD
  note?: string;
  active: boolean;
}

export interface Currency {
  code: string;
  symbol: string;
  name: string;
}

export interface UserProfile {
  name: string;
  email: string;
  avatarUrl?: string;
  greetingSubtitle: string;
  projectsCount?: number;
  followersCount?: number;
  followingCount?: number;
}

export interface WalletCard {
  id: string;
  name: string;
  cardNumber: string;
  cardType?: string;
  expiryDate?: string;
  colorScheme?: 'sage' | 'dark' | 'emerald' | 'amber';
}

export interface CategoryDefinition {
  id: string;
  name: string;
  type: 'expense' | 'income' | 'both';
  icon: string;
  color: string;
}

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  type?: 'success' | 'error' | 'info';
  duration?: number;
  undoAction?: () => void;
  undoLabel?: string;
}

export type SortOrder = 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc';

export interface FilterOptions {
  search: string;
  type: 'all' | 'income' | 'expense' | 'transfer';
  category: string;
  accountId?: string;
  month?: string; // 'all' or 'YYYY-MM'
  startDate?: string;
  endDate?: string;
  sortBy: SortOrder;
}
