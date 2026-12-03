import { Transaction } from './types';

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function normalizeDate(raw: string): string | null {
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;

  // Handle MM/DD/YYYY or YYYY/MM/DD
  const slashMatch = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (slashMatch) {
    const [, m, d, y] = slashMatch;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  const isoSlash = trimmed.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
  if (isoSlash) {
    const [, y, m, d] = isoSlash;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }

  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().split('T')[0];
  }
  return null;
}

export interface CsvImportResult {
  transactions: Omit<Transaction, 'id'>[];
  skippedRows: number;
  error?: string;
}

export function parseTransactionsCSV(csvText: string): CsvImportResult {
  const lines = csvText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return {
      transactions: [],
      skippedRows: 0,
      error: 'CSV file must contain a header row and at least one transaction row.',
    };
  }

  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const dateIdx = headers.findIndex((h) => h.includes('date'));
  const typeIdx = headers.findIndex((h) => h.includes('type') || h.includes('flow'));
  const categoryIdx = headers.findIndex((h) => h.includes('category'));
  const amountIdx = headers.findIndex((h) => h.includes('amount') || h.includes('value'));
  const noteIdx = headers.findIndex(
    (h) => h.includes('note') || h.includes('desc') || h.includes('memo')
  );

  if (dateIdx === -1 || amountIdx === -1) {
    return {
      transactions: [],
      skippedRows: 0,
      error: 'CSV header must include at least Date and Amount columns.',
    };
  }

  const imported: Omit<Transaction, 'id'>[] = [];
  let skippedRows = 0;

  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    const dateVal = normalizeDate(cols[dateIdx] || '');
    const rawAmountStr = (cols[amountIdx] || '').replace(/[^0-9.\-]/g, '');
    const parsedNum = parseFloat(rawAmountStr);

    if (!dateVal || Number.isNaN(parsedNum) || parsedNum === 0) {
      skippedRows++;
      continue;
    }

    const rawType = typeIdx !== -1 ? (cols[typeIdx] || '').toLowerCase() : '';
    let txType: 'income' | 'expense' | 'transfer' = 'expense';

    if (rawType.includes('transfer')) {
      txType = 'transfer';
    } else if (
      rawType.includes('in') ||
      rawType.includes('credit') ||
      rawType.includes('deposit') ||
      (!rawType && parsedNum > 0 && typeIdx === -1)
    ) {
      txType = 'income';
    } else if (rawType.includes('out') || rawType.includes('exp') || rawType.includes('debit') || parsedNum < 0) {
      txType = 'expense';
    }

    const amount = Math.abs(parsedNum);
    const category =
      (categoryIdx !== -1 && cols[categoryIdx]?.trim()) ||
      (txType === 'income' ? 'Other Income' : txType === 'transfer' ? 'Transfer' : 'Other Expense');
    const note = noteIdx !== -1 ? cols[noteIdx]?.trim() || undefined : undefined;

    imported.push({
      type: txType,
      amount,
      category,
      date: dateVal,
      note,
    });
  }

  return { transactions: imported, skippedRows };
}
