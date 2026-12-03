export type TransactionType = 'income' | 'expense';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  date: string; // ISO format (YYYY-MM-DD)
  note?: string;
}

export interface BudgetGoal {
  id: string;
  category: string;
  limitAmount: number;
  currentSpent: number;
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
  type: 'all' | 'income' | 'expense';
  category: string;
  month?: string; // 'all' or 'YYYY-MM'
  startDate?: string;
  endDate?: string;
  sortBy: SortOrder;
}
