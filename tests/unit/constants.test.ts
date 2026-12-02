import { describe, it, expect } from 'vitest';
import { CURRENCIES, CATEGORIES, INITIAL_TRANSACTIONS, INITIAL_BUDGET_GOALS } from '@/lib/constants';

describe('constants: CURRENCIES', () => {
  it('has Philippine Peso (PHP) as the default first currency', () => {
    expect(CURRENCIES[0]).toBeDefined();
    expect(CURRENCIES[0].code).toBe('PHP');
    expect(CURRENCIES[0].symbol).toBe('₱');
    expect(CURRENCIES[0].name).toContain('Philippine Peso');
  });

  it('contains other global currencies', () => {
    const codes = CURRENCIES.map((c) => c.code);
    expect(codes).toContain('USD');
    expect(codes).toContain('EUR');
    expect(codes).toContain('CAD');
    expect(codes).toContain('GBP');
  });
});

describe('constants: CATEGORIES', () => {
  it('defines valid expense and income categories with icons and colors', () => {
    expect(CATEGORIES.length).toBeGreaterThan(5);
    for (const cat of CATEGORIES) {
      expect(cat.id).toBeTruthy();
      expect(cat.name).toBeTruthy();
      expect(['expense', 'income', 'both']).toContain(cat.type);
      expect(cat.icon).toBeTruthy();
      expect(cat.color).toMatch(/^#[0-9a-fA-F]{6}$/);
    }
  });
});

describe('constants: Seed Data', () => {
  it('has valid initial transactions with positive amounts and valid dates', () => {
    expect(INITIAL_TRANSACTIONS.length).toBeGreaterThan(0);
    for (const tx of INITIAL_TRANSACTIONS) {
      expect(tx.id).toBeTruthy();
      expect(['income', 'expense']).toContain(tx.type);
      expect(tx.amount).toBeGreaterThan(0);
      expect(tx.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('has valid initial budget goals with positive limits', () => {
    expect(INITIAL_BUDGET_GOALS.length).toBeGreaterThan(0);
    for (const bg of INITIAL_BUDGET_GOALS) {
      expect(bg.id).toBeTruthy();
      expect(bg.category).toBeTruthy();
      expect(bg.limitAmount).toBeGreaterThan(0);
    }
  });
});
