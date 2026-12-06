import {
  Account,
  AccountType,
  CategoryDefinition,
  Currency,
  QuickTemplate,
  RecurringFrequency,
  RecurringRule,
  SavingsGoal,
  Transaction,
  TransactionType,
  WalletCard,
} from './types';

export interface ValidatedBudgetGoal {
  id: string;
  category: string;
  limitAmount: number;
  currentSpent?: number;
}

export interface ValidatedUserProfileUpdate {
  name: string;
  email?: string;
  avatarUrl?: string;
  greetingSubtitle?: string;
}

export interface ValidatedBackupData {
  transactions?: Transaction[];
  budgetGoals?: ValidatedBudgetGoal[];
  accounts?: Account[];
  savingsGoals?: SavingsGoal[];
  customCategories?: CategoryDefinition[];
  recurringRules?: RecurringRule[];
  quickTemplates?: QuickTemplate[];
  currency?: Currency;
  userProfile?: ValidatedUserProfileUpdate;
  cards?: WalletCard[];
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TRANSACTION_TYPES = new Set<TransactionType>(['income', 'expense', 'transfer']);
const ACCOUNT_TYPES = new Set<AccountType>(['cash', 'bank', 'savings', 'ewallet', 'credit']);
const COLOR_SCHEMES = new Set<NonNullable<Account['colorScheme']>>([
  'sage',
  'dark',
  'emerald',
  'amber',
]);
const CATEGORY_TYPES = new Set<CategoryDefinition['type']>(['expense', 'income', 'both']);
const RECURRING_TYPES = new Set<RecurringRule['type']>(['income', 'expense']);
const RECURRING_FREQUENCIES = new Set<RecurringFrequency>([
  'weekly',
  'biweekly',
  'monthly',
  'quarterly',
  'yearly',
]);

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function isNonEmptyString(val: unknown): val is string {
  return typeof val === 'string' && val.length >= 1;
}

function isOptionalString(val: unknown): val is string | undefined {
  return val === undefined || typeof val === 'string';
}

function isFinitePositive(val: unknown): val is number {
  return typeof val === 'number' && Number.isFinite(val) && val > 0;
}

function isFiniteNonNegative(val: unknown): val is number {
  return typeof val === 'number' && Number.isFinite(val) && val >= 0;
}

function isFiniteNumber(val: unknown): val is number {
  return typeof val === 'number' && Number.isFinite(val);
}

function validateArray<T>(
  raw: unknown,
  itemValidator: (item: unknown) => T | null
): T[] | null | undefined {
  if (raw === undefined) return undefined;
  if (!Array.isArray(raw)) return null;
  const result: T[] = [];
  for (let i = 0; i < raw.length; i++) {
    const validated = itemValidator(raw[i]);
    if (!validated) return null;
    result.push(validated);
  }
  return result;
}

export function validateBackupPayload(
  raw: unknown
): { success: true; data: ValidatedBackupData } | { success: false } {
  if (!isPlainObject(raw)) {
    return { success: false };
  }

  const transactions = validateArray<Transaction>(raw.transactions, (item) => {
    if (!isPlainObject(item)) return null;
    if (
      !isNonEmptyString(item.id) ||
      typeof item.type !== 'string' ||
      !TRANSACTION_TYPES.has(item.type as TransactionType) ||
      !isFinitePositive(item.amount) ||
      !isNonEmptyString(item.category) ||
      typeof item.date !== 'string' ||
      !ISO_DATE_RE.test(item.date) ||
      !isOptionalString(item.note) ||
      !isOptionalString(item.accountId) ||
      !isOptionalString(item.toAccountId)
    ) {
      return null;
    }
    return {
      id: item.id,
      type: item.type as TransactionType,
      amount: item.amount,
      category: item.category,
      date: item.date,
      note: item.note,
      accountId: item.accountId,
      toAccountId: item.toAccountId,
    };
  });
  if (transactions === null) return { success: false };

  const budgetGoals = validateArray<ValidatedBudgetGoal>(raw.budgetGoals, (item) => {
    if (!isPlainObject(item)) return null;
    if (
      !isNonEmptyString(item.id) ||
      !isNonEmptyString(item.category) ||
      !isFinitePositive(item.limitAmount) ||
      (item.currentSpent !== undefined && !isFiniteNonNegative(item.currentSpent))
    ) {
      return null;
    }
    return {
      id: item.id,
      category: item.category,
      limitAmount: item.limitAmount,
      currentSpent: item.currentSpent as number | undefined,
    };
  });
  if (budgetGoals === null) return { success: false };

  const accounts = validateArray<Account>(raw.accounts, (item) => {
    if (!isPlainObject(item)) return null;
    if (
      !isNonEmptyString(item.id) ||
      !isNonEmptyString(item.name) ||
      typeof item.type !== 'string' ||
      !ACCOUNT_TYPES.has(item.type as AccountType) ||
      !isFiniteNumber(item.openingBalance) ||
      !isOptionalString(item.last4) ||
      (item.colorScheme !== undefined &&
        (typeof item.colorScheme !== 'string' ||
          !COLOR_SCHEMES.has(item.colorScheme as NonNullable<Account['colorScheme']>)))
    ) {
      return null;
    }
    return {
      id: item.id,
      name: item.name,
      type: item.type as AccountType,
      openingBalance: item.openingBalance,
      last4: item.last4,
      colorScheme: item.colorScheme as Account['colorScheme'],
    };
  });
  if (accounts === null) return { success: false };

  const savingsGoals = validateArray<SavingsGoal>(raw.savingsGoals, (item) => {
    if (!isPlainObject(item)) return null;
    if (
      !isNonEmptyString(item.id) ||
      !isNonEmptyString(item.name) ||
      !isFinitePositive(item.targetAmount) ||
      !isFiniteNonNegative(item.currentAmount) ||
      !isOptionalString(item.targetDate) ||
      !isOptionalString(item.accountId) ||
      !isOptionalString(item.icon) ||
      !isOptionalString(item.color)
    ) {
      return null;
    }
    return {
      id: item.id,
      name: item.name,
      targetAmount: item.targetAmount,
      currentAmount: item.currentAmount,
      targetDate: item.targetDate,
      accountId: item.accountId,
      icon: item.icon,
      color: item.color,
    };
  });
  if (savingsGoals === null) return { success: false };

  const customCategories = validateArray<CategoryDefinition>(raw.customCategories, (item) => {
    if (!isPlainObject(item)) return null;
    if (
      !isNonEmptyString(item.id) ||
      !isNonEmptyString(item.name) ||
      typeof item.type !== 'string' ||
      !CATEGORY_TYPES.has(item.type as CategoryDefinition['type']) ||
      !isNonEmptyString(item.icon) ||
      !isNonEmptyString(item.color)
    ) {
      return null;
    }
    return {
      id: item.id,
      name: item.name,
      type: item.type as CategoryDefinition['type'],
      icon: item.icon,
      color: item.color,
    };
  });
  if (customCategories === null) return { success: false };

  const recurringRules = validateArray<RecurringRule>(raw.recurringRules, (item) => {
    if (!isPlainObject(item)) return null;
    if (
      !isNonEmptyString(item.id) ||
      !isNonEmptyString(item.title) ||
      typeof item.type !== 'string' ||
      !RECURRING_TYPES.has(item.type as RecurringRule['type']) ||
      !isFinitePositive(item.amount) ||
      !isNonEmptyString(item.category) ||
      !isOptionalString(item.accountId) ||
      typeof item.frequency !== 'string' ||
      !RECURRING_FREQUENCIES.has(item.frequency as RecurringFrequency) ||
      typeof item.nextDueDate !== 'string' ||
      !ISO_DATE_RE.test(item.nextDueDate) ||
      !isOptionalString(item.note) ||
      typeof item.active !== 'boolean'
    ) {
      return null;
    }
    return {
      id: item.id,
      title: item.title,
      type: item.type as RecurringRule['type'],
      amount: item.amount,
      category: item.category,
      accountId: item.accountId,
      frequency: item.frequency as RecurringFrequency,
      nextDueDate: item.nextDueDate,
      note: item.note,
      active: item.active,
    };
  });
  if (recurringRules === null) return { success: false };

  let currency: Currency | undefined;
  if (raw.currency !== undefined) {
    if (
      !isPlainObject(raw.currency) ||
      !isNonEmptyString(raw.currency.code) ||
      !isNonEmptyString(raw.currency.symbol) ||
      !isNonEmptyString(raw.currency.name)
    ) {
      return { success: false };
    }
    currency = {
      code: raw.currency.code,
      symbol: raw.currency.symbol,
      name: raw.currency.name,
    };
  }

  let userProfile: ValidatedUserProfileUpdate | undefined;
  if (raw.userProfile !== undefined) {
    if (
      !isPlainObject(raw.userProfile) ||
      !isNonEmptyString(raw.userProfile.name) ||
      !isOptionalString(raw.userProfile.email) ||
      !isOptionalString(raw.userProfile.avatarUrl) ||
      !isOptionalString(raw.userProfile.greetingSubtitle)
    ) {
      return { success: false };
    }
    userProfile = {
      name: raw.userProfile.name,
      email: raw.userProfile.email,
      avatarUrl: raw.userProfile.avatarUrl,
      greetingSubtitle: raw.userProfile.greetingSubtitle,
    };
  }

  const cards = validateArray<WalletCard>(raw.cards, (item) => {
    if (!isPlainObject(item)) return null;
    if (
      !isNonEmptyString(item.id) ||
      !isNonEmptyString(item.name) ||
      !isNonEmptyString(item.cardNumber) ||
      !isOptionalString(item.cardType) ||
      !isOptionalString(item.expiryDate) ||
      (item.colorScheme !== undefined &&
        (typeof item.colorScheme !== 'string' ||
          !COLOR_SCHEMES.has(item.colorScheme as NonNullable<WalletCard['colorScheme']>)))
    ) {
      return null;
    }
    return {
      id: item.id,
      name: item.name,
      cardNumber: item.cardNumber,
      cardType: item.cardType,
      expiryDate: item.expiryDate,
      colorScheme: item.colorScheme as WalletCard['colorScheme'],
    };
  });
  if (cards === null) return { success: false };

  const quickTemplates = validateArray<QuickTemplate>(raw.quickTemplates, (item) => {
    if (!isPlainObject(item)) return null;
    if (
      !isNonEmptyString(item.id) ||
      !isNonEmptyString(item.label) ||
      typeof item.type !== 'string' ||
      !RECURRING_TYPES.has(item.type as QuickTemplate['type']) ||
      !isFinitePositive(item.amount) ||
      !isNonEmptyString(item.category) ||
      !isOptionalString(item.accountId) ||
      !isOptionalString(item.note)
    ) {
      return null;
    }
    return {
      id: item.id,
      label: item.label,
      type: item.type as QuickTemplate['type'],
      amount: item.amount,
      category: item.category,
      accountId: item.accountId,
      note: item.note,
    };
  });
  if (quickTemplates === null) return { success: false };

  return {
    success: true,
    data: {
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
    },
  };
}
