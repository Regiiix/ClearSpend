import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { CATEGORIES } from './constants';
import { CategoryDefinition } from './types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getLocalTodayISO(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isValidCalendarDate(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const [y, m, d] = iso.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

const NUMBER_FORMATTERS = new Map<number, Intl.NumberFormat>();
const DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});
const FORMATTED_DATE_CACHE = new Map<string, string>();
const DATE_CACHE_LIMIT = 1000;

const BUILTIN_CATEGORY_MAP = new Map<string, CategoryDefinition>();
for (const cat of CATEGORIES) {
  BUILTIN_CATEGORY_MAP.set(cat.name.toLowerCase(), cat);
  BUILTIN_CATEGORY_MAP.set(cat.id.toLowerCase(), cat);
}

export function formatCurrency(
  amount: number,
  currencySymbol = '₱',
  decimals = 2
): string {
  let formatter = NUMBER_FORMATTERS.get(decimals);
  if (!formatter) {
    formatter = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    NUMBER_FORMATTERS.set(decimals, formatter);
  }

  return `${currencySymbol}${formatter.format(Math.abs(amount))}`;
}

export function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  const cached = FORMATTED_DATE_CACHE.get(dateStr);
  if (cached !== undefined) return cached;

  const [year, month, day] = dateStr.split('-').map(Number);
  if (!year || !month || !day) return dateStr;

  const date = new Date(year, month - 1, day);
  const formatted = DATE_FORMATTER.format(date);

  if (FORMATTED_DATE_CACHE.size >= DATE_CACHE_LIMIT) {
    FORMATTED_DATE_CACHE.clear();
  }
  FORMATTED_DATE_CACHE.set(dateStr, formatted);
  return formatted;
}

export function getCategoryDetails(
  name: string,
  extraCategories: CategoryDefinition[] = []
): CategoryDefinition {
  const lower = name.toLowerCase();
  const builtIn = BUILTIN_CATEGORY_MAP.get(lower);
  if (builtIn) return builtIn;

  if (extraCategories.length > 0) {
    const custom = extraCategories.find(
      (c) => c.name.toLowerCase() === lower || c.id.toLowerCase() === lower
    );
    if (custom) return custom;
  }

  return {
    id: 'other',
    name,
    type: 'both',
    icon: 'CircleEllipsis',
    color: '#64748b',
  };
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'id-' + Math.random().toString(36).substring(2, 9) + '-' + Date.now();
}

/**
 * Safely evaluates simple arithmetic amount expressions (e.g. "120+45", "(100+50)/2")
 * using a pure recursive-descent parser without eval or Function.
 * Returns null if the expression is malformed, divides by zero, or resolves <= 0.
 */
export function evaluateAmountExpression(raw: string): number | null {
  const input = raw.trim();
  if (!input || !/^[0-9.+\-*/()\s]+$/.test(input)) {
    return null;
  }

  let idx = 0;

  const skipWhitespace = () => {
    while (idx < input.length && /\s/.test(input[idx])) {
      idx++;
    }
  };

  const parseNumber = (): number | null => {
    skipWhitespace();
    const start = idx;
    let hasDigit = false;
    let hasDot = false;

    while (idx < input.length) {
      const ch = input[idx];
      if (ch >= '0' && ch <= '9') {
        hasDigit = true;
        idx++;
      } else if (ch === '.' && !hasDot) {
        hasDot = true;
        idx++;
      } else {
        break;
      }
    }

    if (!hasDigit) return null;
    const num = Number(input.slice(start, idx));
    return Number.isFinite(num) ? num : null;
  };

  let parseExpr: () => number | null;

  const parseFactor = (): number | null => {
    skipWhitespace();
    const ch = input[idx];
    if (ch === '+' || ch === '-') {
      idx++;
      const val = parseFactor();
      if (val === null) return null;
      return ch === '-' ? -val : val;
    }
    if (ch === '(') {
      idx++;
      const inner = parseExpr();
      if (inner === null) return null;
      skipWhitespace();
      if (input[idx] !== ')') return null;
      idx++;
      return inner;
    }
    return parseNumber();
  };

  const parseTerm = (): number | null => {
    let left = parseFactor();
    if (left === null) return null;

    while (true) {
      skipWhitespace();
      const op = input[idx];
      if (op !== '*' && op !== '/') break;
      idx++;
      const right = parseFactor();
      if (right === null) return null;
      if (op === '*') {
        left *= right;
      } else {
        if (right === 0) return null;
        left /= right;
      }
    }
    return left;
  };

  parseExpr = (): number | null => {
    let left = parseTerm();
    if (left === null) return null;

    while (true) {
      skipWhitespace();
      const op = input[idx];
      if (op !== '+' && op !== '-') break;
      idx++;
      const right = parseTerm();
      if (right === null) return null;
      left = op === '+' ? left + right : left - right;
    }
    return left;
  };

  const result = parseExpr();
  skipWhitespace();
  if (result === null || idx !== input.length || !Number.isFinite(result) || result <= 0) {
    return null;
  }

  const rounded = Math.round(result * 100) / 100;
  return rounded > 0 ? rounded : null;
}
