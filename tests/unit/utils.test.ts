import { describe, it, expect } from 'vitest';
import { formatCurrency, formatDate, getCategoryDetails, generateId } from '@/lib/utils';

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
