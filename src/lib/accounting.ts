import type { CurrencyCode, LanguageCode, LedgerTotals, TransactionType, AccountingTransaction } from '../types';

export function todayDateString(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function generateId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function currencySymbol(currency: CurrencyCode): string {
  switch (currency) {
    case 'INR':
      return '₹';
    case 'USD':
      return '$';
    default:
      return '৳';
  }
}

export function formatMoney(amount: number, currency: CurrencyCode = 'BDT'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(safe));
  return `${safe < 0 ? '-' : ''}${currencySymbol(currency)}${formatted}`;
}

export function formatDateLabel(isoDate: string, lang: LanguageCode): string {
  if (!isoDate || isoDate.length < 10) return isoDate;
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const dt = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(dt);
}

export function computeTotals(transactions: AccountingTransaction[]): LedgerTotals {
  let income = 0;
  let expense = 0;
  let received = 0;
  let outstanding = 0;
  for (const tx of transactions) {
    const amt = Number(tx.amount) || 0;
    if (amt <= 0) continue;
    switch (tx.type) {
      case 'income':
        income += amt;
        break;
      case 'expense':
        expense += amt;
        break;
      case 'received':
        received += amt;
        break;
      case 'outstanding':
        outstanding += amt;
        break;
    }
  }
  const round = (n: number) => Math.round(n * 100) / 100;
  return {
    income: round(income),
    expense: round(expense),
    received: round(received),
    outstanding: round(outstanding),
    netBalance: round(income + received - expense),
  };
}

export function getTypeLabel(type: TransactionType, lang: LanguageCode): string {
  const map: Record<TransactionType, { en: string; bn: string }> = {
    income: { en: 'Income', bn: 'আয়' },
    expense: { en: 'Expense', bn: 'খরচ' },
    received: { en: 'Received', bn: 'জমা / প্রাপ্তি' },
    outstanding: { en: 'Outstanding', bn: 'বাকি' },
  };
  return map[type][lang];
}

export function getTypeTextClass(type: TransactionType): string {
  switch (type) {
    case 'income':
    case 'received':
      return 'text-[#0D7A6E] dark:text-[#2DD4BF]';
    case 'expense':
      return 'text-[#C0264B] dark:text-[#FB7185]';
    case 'outstanding':
      return 'text-[#B45F06] dark:text-[#FBBF24]';
  }
}

export function getTypeSign(type: TransactionType): string {
  return type === 'expense' ? '-' : type === 'outstanding' ? '' : '+';
}

export function getDateRangeBounds(period: 'today' | 'week' | 'month' | 'all'): {
  from: string;
  to: string;
} {
  const now = new Date();
  const to = todayDateString();
  if (period === 'all') return { from: '0000-01-01', to: '9999-12-31' };
  if (period === 'today') return { from: to, to };
  if (period === 'week') {
    const start = new Date(now);
    start.setDate(now.getDate() - 6);
    const from = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`;
    return { from, to };
  }
  const from = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  return { from, to };
}

export function exportTransactionsCsv(
  rows: AccountingTransaction[],
  accountMap: Map<string, string>,
  currency: CurrencyCode,
  fileName: string
): void {
  const header = ['Date', 'Customer', 'Type', 'Amount', 'Currency', 'Liters', 'Rate', 'Description', 'Sync'];
  const escape = (v: string | number | undefined) => {
    const s = String(v ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const lines = [
    header.join(','),
    ...rows.map((r) =>
      [
        r.transactionDate,
        accountMap.get(r.accountId) || r.customerName || 'Account',
        r.type,
        r.amount,
        currency,
        r.quantityLiters ?? '',
        r.ratePerLiter ?? '',
        r.description,
        r.syncState,
      ]
        .map(escape)
        .join(',')
    ),
  ];
  const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
