import { CategoryDefinition, Currency, Transaction, BudgetGoal, WalletCard } from './types';

export const CATEGORIES: CategoryDefinition[] = [
  // Expense Categories (Nature-inspired, warm sage & earth tones)
  { id: 'housing', name: 'Housing & Rent', type: 'expense', icon: 'Home', color: '#264638' },
  { id: 'groceries', name: 'Groceries', type: 'expense', icon: 'ShoppingBasket', color: '#3D6657' },
  { id: 'utilities', name: 'Utilities & Bills', type: 'expense', icon: 'Zap', color: '#C88A2E' },
  { id: 'dining', name: 'Dining Out', type: 'expense', icon: 'Utensils', color: '#C45A38' },
  { id: 'transportation', name: 'Transportation', type: 'expense', icon: 'Car', color: '#3D7068' },
  { id: 'shopping', name: 'Shopping', type: 'expense', icon: 'ShoppingBag', color: '#8F7E4F' },
  { id: 'entertainment', name: 'Entertainment', type: 'expense', icon: 'Film', color: '#7E5265' },
  { id: 'healthcare', name: 'Healthcare', type: 'expense', icon: 'HeartPulse', color: '#A84343' },
  { id: 'education', name: 'Education', type: 'expense', icon: 'GraduationCap', color: '#476579' },
  { id: 'other-expense', name: 'Other Expense', type: 'expense', icon: 'CircleEllipsis', color: '#55635C' },

  // Income Categories
  { id: 'salary', name: 'Salary', type: 'income', icon: 'Briefcase', color: '#247040' },
  { id: 'freelance', name: 'Freelance & Side Gig', type: 'income', icon: 'Laptop', color: '#3A7563' },
  { id: 'investments', name: 'Investments', type: 'income', icon: 'TrendingUp', color: '#4E8752' },
  { id: 'gifts', name: 'Gifts & Awards', type: 'income', icon: 'Gift', color: '#7A5E7B' },
  { id: 'refunds', name: 'Refunds', type: 'income', icon: 'RefreshCw', color: '#4A6D7C' },
  { id: 'other-income', name: 'Other Income', type: 'income', icon: 'Coins', color: '#5C7D68' },
];

export const CURRENCIES: Currency[] = [
  { code: 'PHP', symbol: '₱', name: 'Philippine Peso (PHP)' },
  { code: 'USD', symbol: '$', name: 'US Dollar (USD)' },
  { code: 'EUR', symbol: '€', name: 'Euro (EUR)' },
  { code: 'GBP', symbol: '£', name: 'British Pound (GBP)' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen (JPY)' },
  { code: 'CAD', symbol: 'CA$', name: 'Canadian Dollar (CAD)' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar (AUD)' },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee (INR)' },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar (SGD)' },
];

export const INITIAL_BUDGET_GOALS: BudgetGoal[] = [
  { id: 'b-1', category: 'Groceries', limitAmount: 12000, currentSpent: 8500 },
  { id: 'b-2', category: 'Dining Out', limitAmount: 6000, currentSpent: 4800 },
  { id: 'b-3', category: 'Transportation', limitAmount: 4500, currentSpent: 2800 },
  { id: 'b-4', category: 'Utilities & Bills', limitAmount: 6500, currentSpent: 6900 }, // Over budget demo
  { id: 'b-5', category: 'Entertainment', limitAmount: 3500, currentSpent: 1900 },
  { id: 'b-6', category: 'Shopping', limitAmount: 7000, currentSpent: 3200 },
];

export const INITIAL_CARDS: WalletCard[] = [
  {
    id: 'card-1',
    name: 'JEFFREY MONGAYA',
    cardNumber: '5412 7512 3412 1234',
    cardType: 'Master Card',
    expiryDate: '06/28',
    colorScheme: 'sage',
  },
  {
    id: 'card-2',
    name: 'JEFFREY MONGAYA',
    cardNumber: '4111 2222 3333 4444',
    cardType: 'Platinum Card',
    expiryDate: '11/29',
    colorScheme: 'emerald',
  },
  {
    id: 'card-3',
    name: 'JEFFREY MONGAYA',
    cardNumber: '4000 1234 5678 9010',
    cardType: 'Debit Card',
    expiryDate: '03/27',
    colorScheme: 'dark',
  },
];

// Helper to generate current-month dates
const now = new Date();
const year = now.getFullYear();
const month = String(now.getMonth() + 1).padStart(2, '0');

export const INITIAL_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx-1',
    type: 'income',
    amount: 65000,
    category: 'Salary',
    date: `${year}-${month}-01`,
    note: 'Monthly salary direct deposit',
  },
  {
    id: 'tx-2',
    type: 'income',
    amount: 18500,
    category: 'Freelance & Side Gig',
    date: `${year}-${month}-05`,
    note: 'Web design consulting payout',
  },
  {
    id: 'tx-3',
    type: 'expense',
    amount: 22000,
    category: 'Housing & Rent',
    date: `${year}-${month}-02`,
    note: 'Monthly condominium rent',
  },
  {
    id: 'tx-4',
    type: 'expense',
    amount: 3850.50,
    category: 'Groceries',
    date: `${year}-${month}-03`,
    note: 'Supermarket weekly grocery supplies',
  },
  {
    id: 'tx-5',
    type: 'expense',
    amount: 2650.00,
    category: 'Groceries',
    date: `${year}-${month}-10`,
    note: 'Fresh market produce and fruit',
  },
  {
    id: 'tx-6',
    type: 'expense',
    amount: 2000.00,
    category: 'Groceries',
    date: `${year}-${month}-18`,
    note: 'Pantry staples and household essentials',
  },
  {
    id: 'tx-7',
    type: 'expense',
    amount: 2850.00,
    category: 'Dining Out',
    date: `${year}-${month}-08`,
    note: 'Team celebration dinner',
  },
  {
    id: 'tx-8',
    type: 'expense',
    amount: 1950.00,
    category: 'Dining Out',
    date: `${year}-${month}-16`,
    note: 'Weekend family buffet',
  },
  {
    id: 'tx-9',
    type: 'expense',
    amount: 6900.00,
    category: 'Utilities & Bills',
    date: `${year}-${month}-12`,
    note: 'Meralco electricity, water & fiber internet',
  },
  {
    id: 'tx-10',
    type: 'expense',
    amount: 2800.00,
    category: 'Transportation',
    date: `${year}-${month}-14`,
    note: 'Beep card reloads & Grab car rides',
  },
  {
    id: 'tx-11',
    type: 'expense',
    amount: 1900.00,
    category: 'Entertainment',
    date: `${year}-${month}-20`,
    note: 'Cinema tickets and streaming renewals',
  },
  {
    id: 'tx-12',
    type: 'expense',
    amount: 3200.00,
    category: 'Shopping',
    date: `${year}-${month}-22`,
    note: 'Apparel and desk organizers',
  },
  {
    id: 'tx-13',
    type: 'income',
    amount: 4500.00,
    category: 'Investments',
    date: `${year}-${month}-15`,
    note: 'Quarterly dividend yield',
  },
];
