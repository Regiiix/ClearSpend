import { Transaction } from './types';
import { getLocalTodayISO, isValidCalendarDate } from './utils';

function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  const cleaned = csvText.replace(/^\uFEFF/, '');
  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (ch === '"') {
      if (inQuotes && cleaned[i + 1] === '"') {
        cell += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      row.push(cell.trim());
      cell = '';
    } else if ((ch === '\r' || ch === '\n') && !inQuotes) {
      if (ch === '\r' && cleaned[i + 1] === '\n') i++;
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) {
        rows.push(row);
      }
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  row.push(cell.trim());
  if (row.some((c) => c.length > 0)) {
    rows.push(row);
  }
  return rows;
}

function normalizeDate(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return isValidCalendarDate(trimmed) ? trimmed : null;
  }

  // Handle MM/DD/YYYY or DD/MM/YYYY
  const slashMatch = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (slashMatch) {
    const p1 = Number(slashMatch[1]);
    const p2 = Number(slashMatch[2]);
    const y = slashMatch[3];
    // If first part > 12, interpret as DD/MM/YYYY
    const m = p1 > 12 ? p2 : p1;
    const d = p1 > 12 ? p1 : p2;
    const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    return isValidCalendarDate(iso) ? iso : null;
  }

  const isoSlash = trimmed.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
  if (isoSlash) {
    const [, y, m, d] = isoSlash;
    const iso = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
    return isValidCalendarDate(iso) ? iso : null;
  }

  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return getLocalTodayISO(parsed);
  }
  return null;
}

export interface CsvImportRow extends Omit<Transaction, 'id'> {
  accountName?: string;
  toAccountName?: string;
}

export interface CsvImportResult {
  transactions: CsvImportRow[];
  skippedRows: number;
  error?: string;
}

export function parseTransactionsCSV(csvText: string): CsvImportResult {
  const rows = parseCsvRows(csvText);

  if (rows.length < 2) {
    return {
      transactions: [],
      skippedRows: 0,
      error: 'CSV file must contain a header row and at least one transaction row.',
    };
  }

  const headers = rows[0].map((h) => h.toLowerCase());
  const dateIdx = headers.findIndex((h) => h.includes('date'));
  const typeIdx = headers.findIndex((h) => h.includes('type') || h.includes('flow'));
  const categoryIdx = headers.findIndex((h) => h.includes('category'));
  const amountIdx = headers.findIndex((h) => h.includes('amount') || h.includes('value'));
  const noteIdx = headers.findIndex(
    (h) => h.includes('note') || h.includes('desc') || h.includes('memo')
  );
  const toAccountIdx = headers.findIndex(
    (h) => h.includes('to account') || h.includes('destination') || h.includes('to_account')
  );
  const accountIdx = headers.findIndex(
    (h, idx) =>
      idx !== toAccountIdx &&
      (h === 'account' || h.includes('from account') || h.includes('account'))
  );

  if (dateIdx === -1 || amountIdx === -1) {
    return {
      transactions: [],
      skippedRows: 0,
      error: 'CSV header must include at least Date and Amount columns.',
    };
  }

  const imported: CsvImportRow[] = [];
  let skippedRows = 0;

  for (let i = 1; i < rows.length; i++) {
    const cols = rows[i];
    const dateVal = normalizeDate(cols[dateIdx] || '');
    const rawAmountCell = (cols[amountIdx] || '').trim();
    const isAccountingNeg = /^\(.*\)$/.test(rawAmountCell);
    const cleanedNumStr = rawAmountCell.replace(/[^0-9.\-]/g, '');
    let parsedNum = parseFloat(cleanedNumStr);
    if (isAccountingNeg && parsedNum > 0) {
      parsedNum = -parsedNum;
    }

    if (!dateVal || !Number.isFinite(parsedNum) || parsedNum === 0) {
      skippedRows++;
      continue;
    }

    const rawType = typeIdx !== -1 ? (cols[typeIdx] || '').toLowerCase().trim() : '';
    let txType: 'income' | 'expense' | 'transfer' = 'expense';

    if (rawType.includes('transfer')) {
      txType = 'transfer';
    } else if (
      /(out|exp|debit|spend|withdraw|payment)/.test(rawType) ||
      parsedNum < 0
    ) {
      txType = 'expense';
    } else if (
      /(^|\b)(in|income|money in|credit|deposit|salary)(\b|$)/.test(rawType) ||
      (!rawType && parsedNum > 0 && typeIdx === -1)
    ) {
      txType = 'income';
    }

    const amount = Math.abs(parsedNum);
    const category =
      (categoryIdx !== -1 && cols[categoryIdx]?.trim()) ||
      (txType === 'income' ? 'Other Income' : txType === 'transfer' ? 'Account Transfer' : 'Other Expense');
    const note = noteIdx !== -1 ? cols[noteIdx]?.trim() || undefined : undefined;
    const accountName = accountIdx !== -1 ? cols[accountIdx]?.trim() || undefined : undefined;
    const toAccountName = toAccountIdx !== -1 ? cols[toAccountIdx]?.trim() || undefined : undefined;

    imported.push({
      type: txType,
      amount,
      category,
      date: dateVal,
      note,
      accountName,
      toAccountName,
    });
  }

  return { transactions: imported, skippedRows };
}
