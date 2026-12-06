import { describe, it, expect } from 'vitest';
import { formatCurrency, formatDate, getCategoryDetails, generateId, evaluateAmountExpression } from '@/lib/utils';
import { validateBackupPayload } from '@/lib/backupValidation';

describe('utils: formatCurrency', () => {
  it('formats amount with default Philippine Peso symbol', () => {
    expect(formatCurrency(1500)).toBe('₱1,500.00');
    expect(formatCurrency(45000)).toBe('₱45,000.00');
  });

  it('formats custom currency symbols correctly without spacing issues', () => {
    expect(formatCurrency(100, '$')).toBe('$100.00');
    expect(formatCurrency(50.5, 'CA$')).toBe('CA$50.50');
    expect(formatCurrency(1200, '€')).toBe('€1,200.00');
  });

  it('handles negative and zero values gracefully', () => {
    expect(formatCurrency(0)).toBe('₱0.00');
    expect(formatCurrency(-250)).toBe('₱250.00'); // formatCurrency uses Math.abs
  });
});

describe('utils: formatDate', () => {
  it('formats YYYY-MM-DD to readable date', () => {
    const formatted = formatDate('2026-11-03');
    expect(formatted).toContain('Nov');
    expect(formatted).toContain('3');
    expect(formatted).toContain('2026');
  });

  it('handles empty or invalid date strings safely', () => {
    expect(formatDate('')).toBe('');
    expect(formatDate('invalid')).toBe('invalid');
  });
});

describe('utils: getCategoryDetails', () => {
  it('finds details for existing category regardless of case', () => {
    const groceries = getCategoryDetails('Groceries');
    expect(groceries.name).toBe('Groceries');
    expect(groceries.icon).toBe('ShoppingBasket');

    const salary = getCategoryDetails('salary');
    expect(salary.name).toBe('Salary');
  });

  it('returns fallback category definition for unknown category', () => {
    const custom = getCategoryDetails('Cryptocurrency Mining');
    expect(custom.name).toBe('Cryptocurrency Mining');
    expect(custom.icon).toBe('CircleEllipsis');
  });
});

describe('utils: generateId', () => {
  it('generates non-empty unique IDs', () => {
    const id1 = generateId();
    const id2 = generateId();
    expect(id1).toBeTruthy();
    expect(id2).toBeTruthy();
    expect(id1).not.toBe(id2);
  });
});

describe('utils: cached formatters and custom categories', () => {
  it('returns consistent cached dates and respects decimal precision', () => {
    expect(formatCurrency(1234.5, '$', 0)).toBe('$1,235');
    expect(formatCurrency(1234.5, '$', 2)).toBe('$1,234.50');
    const first = formatDate('2026-12-03');
    const second = formatDate('2026-12-03');
    expect(first).toBe(second);
  });

  it('resolves custom categories case-insensitively by name or id', () => {
    const custom = [
      { id: 'pet-care', name: 'Pet Care', type: 'expense' as const, icon: 'PawPrint', color: '#315446' },
    ];
    expect(getCategoryDetails('pet care', custom).icon).toBe('PawPrint');
    expect(getCategoryDetails('pet-care', custom).name).toBe('Pet Care');
  });
});

describe('backupValidation: validateBackupPayload', () => {
  it('accepts valid backup payloads across all slices', () => {
    const result = validateBackupPayload({
      transactions: [
        {
          id: 'tx-1',
          type: 'expense',
          amount: 250,
          category: 'Groceries',
          date: '2026-12-03',
          note: 'Market',
        },
      ],
      budgetGoals: [{ id: 'b-1', category: 'Groceries', limitAmount: 5000 }],
      accounts: [{ id: 'acc-1', name: 'Cash', type: 'cash', openingBalance: 1000 }],
      savingsGoals: [{ id: 's-1', name: 'Emergency', targetAmount: 10000, currentAmount: 500 }],
      customCategories: [
        { id: 'c-1', name: 'Pets', type: 'expense', icon: 'PawPrint', color: '#315446' },
      ],
      recurringRules: [
        {
          id: 'r-1',
          title: 'Rent',
          type: 'expense',
          amount: 8000,
          category: 'Housing & Rent',
          frequency: 'quarterly',
          nextDueDate: '2026-12-01',
          active: true,
        },
        {
          id: 'r-2',
          title: 'Annual Insurance',
          type: 'expense',
          amount: 12000,
          category: 'Utilities & Bills',
          frequency: 'yearly',
          nextDueDate: '2027-01-01',
          active: true,
        },
      ],
      quickTemplates: [
        {
          id: 'tpl-1',
          label: 'Commute',
          type: 'expense',
          amount: 50,
          category: 'Transportation',
        },
      ],
      currency: { code: 'PHP', symbol: '₱', name: 'Philippine Peso' },
      userProfile: { name: 'Alex' },
      cards: [{ id: 'card-1', name: 'ALEX', cardNumber: '4532 1122 3344 5566', colorScheme: 'sage' }],
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.transactions).toHaveLength(1);
      expect(result.data.quickTemplates).toHaveLength(1);
      expect(result.data.currency?.code).toBe('PHP');
    }
  });

  it('rejects non-objects, invalid amounts, and malformed dates', () => {
    expect(validateBackupPayload(null).success).toBe(false);
    expect(validateBackupPayload([]).success).toBe(false);
    expect(
      validateBackupPayload({
        transactions: [
          { id: 'tx-1', type: 'expense', amount: -10, category: 'Groceries', date: '2026-12-03' },
        ],
      }).success
    ).toBe(false);
    expect(
      validateBackupPayload({
        transactions: [
          { id: 'tx-1', type: 'expense', amount: 10, category: 'Groceries', date: '12/03/2026' },
        ],
      }).success
    ).toBe(false);
    expect(
      validateBackupPayload({
        quickTemplates: [
          { id: 'tpl-1', label: 'Bad', type: 'expense', amount: -5, category: 'Groceries' },
        ],
      }).success
    ).toBe(false);
  });
});

describe('utils: evaluateAmountExpression', () => {
  it('evaluates plain numbers and arithmetic expressions with rounding', () => {
    expect(evaluateAmountExpression('250')).toBe(250);
    expect(evaluateAmountExpression('120+45')).toBe(165);
    expect(evaluateAmountExpression('650/2')).toBe(325);
    expect(evaluateAmountExpression('(100+50)*2')).toBe(300);
    expect(evaluateAmountExpression('100/3')).toBe(33.33);
    expect(evaluateAmountExpression(' 45.50 + 14.25 ')).toBe(59.75);
  });

  it('returns null for invalid, zero, negative, or division-by-zero inputs', () => {
    expect(evaluateAmountExpression('')).toBeNull();
    expect(evaluateAmountExpression('0')).toBeNull();
    expect(evaluateAmountExpression('50-100')).toBeNull();
    expect(evaluateAmountExpression('100/0')).toBeNull();
    expect(evaluateAmountExpression('120+')).toBeNull();
    expect(evaluateAmountExpression('alert(1)')).toBeNull();
  });
});
