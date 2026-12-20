import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
  Download,
  Edit2,
  Plus,
  Search,
  Trash2,
  Wallet,
} from 'lucide-react';
import type {
  AccountingTransaction,
  CurrencyCode,
  LanguageCode,
  PersonalAccount,
  TransactionType,
} from '../types';
import {
  computeTotals,
  exportTransactionsCsv,
  formatDateLabel,
  formatMoney,
  getDateRangeBounds,
  getTypeLabel,
  getTypeSign,
  getTypeTextClass,
} from '../lib/accounting';
import { getStrings } from '../lib/i18n';
import { ConfirmDialog } from './ConfirmDialog';

interface TransactionHistoryViewProps {
  lang: LanguageCode;
  currency: CurrencyCode;
  accounts: PersonalAccount[];
  transactions: AccountingTransaction[];
  onAddNew: () => void;
  onEdit: (tx: AccountingTransaction) => void;
  onDelete: (tx: AccountingTransaction) => Promise<void>;
}

function TypeGlyph({ type }: { type: TransactionType }) {
  switch (type) {
    case 'income':
      return (
        <div className="w-9 h-9 rounded-xl bg-[#EAEEF8] dark:bg-[#1A2342] text-[#1B2A59] dark:text-[#818CF8] flex items-center justify-center shrink-0">
          <ArrowDownLeft className="w-4 h-4" />
        </div>
      );
    case 'received':
      return (
        <div className="w-9 h-9 rounded-xl bg-[#EAEEF8] dark:bg-[#1A2342] text-[#1B2A59] dark:text-[#818CF8] flex items-center justify-center shrink-0">
          <Wallet className="w-4 h-4" />
        </div>
      );
    case 'expense':
      return (
        <div className="w-9 h-9 rounded-xl bg-[#FFF1F2] dark:bg-[#2C121D] text-[#C0264B] dark:text-[#FB7185] flex items-center justify-center shrink-0">
          <ArrowUpRight className="w-4 h-4" />
        </div>
      );
    case 'outstanding':
      return (
        <div className="w-9 h-9 rounded-xl bg-[#FFF8EB] dark:bg-[#2A1D0D] text-[#B45F06] dark:text-[#FBBF24] flex items-center justify-center shrink-0">
          <Clock className="w-4 h-4" />
        </div>
      );
  }
}

export function TransactionHistoryView({
  lang,
  currency,
  accounts,
  transactions,
  onAddNew,
  onEdit,
  onDelete,
}: TransactionHistoryViewProps) {
  const t = getStrings(lang);
  const [search, setSearch] = useState('');
  const [period, setPeriod] = useState<'all' | 'today' | 'week' | 'month'>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [deleteTarget, setDeleteTarget] = useState<AccountingTransaction | null>(null);

  const accountMap = useMemo(
    () => new Map(accounts.map((a) => [a.accountId, a.customerName])),
    [accounts]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const { from, to } = getDateRangeBounds(period);
    return transactions.filter((tx) => {
      if (tx.transactionDate < from || tx.transactionDate > to) return false;
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (q) {
        const cust = (accountMap.get(tx.accountId) || '').toLowerCase();
        const desc = tx.description.toLowerCase();
        return cust.includes(q) || desc.includes(q);
      }
      return true;
    });
  }, [transactions, search, period, typeFilter, accountMap]);

  const totals = useMemo(() => computeTotals(filtered), [filtered]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#11182E] dark:text-[#EEF0F7]">
            {t.navHistory}
          </h1>
          <p className="mt-1 text-sm text-[#5C6782] dark:text-[#93A0C2] tabular-nums">
            {filtered.length} · {t.totalIncome}: {formatMoney(totals.income, currency)} ·{' '}
            {t.totalExpenses}: {formatMoney(totals.expense, currency)}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() =>
              exportTransactionsCsv(filtered, accountMap, currency, `milk-khata-${period}.csv`)
            }
            className="min-h-[44px] px-4 rounded-xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] text-sm font-medium text-[#11182E] dark:text-[#EEF0F7] hover:bg-[#EEF0F7] dark:hover:bg-[#18203B] inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            {t.exportCsv}
          </button>
          <button
            type="button"
            onClick={onAddNew}
            className="min-h-[44px] px-5 rounded-xl bg-[#1B2A59] hover:bg-[#142147] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t.navAddEntry}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#5C6782] dark:text-[#93A0C2] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchTransactions}
            className="w-full min-h-[46px] pl-11 pr-4 rounded-xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] text-sm text-[#11182E] dark:text-[#EEF0F7] placeholder:text-[#7C88A8] focus:outline-none focus:ring-2 focus:ring-[#1B2A59]/20 focus:border-[#1B2A59]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EBEEF5] dark:bg-[#18203B]">
            {(
              [
                ['all', t.all],
                ['today', t.daily],
                ['week', t.weekly],
                ['month', t.monthly],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setPeriod(id)}
                className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  period === id
                    ? 'bg-[#1B2A59] text-white dark:bg-[#253159] dark:text-[#818CF8]'
                    : 'text-[#475372] dark:text-[#93A0C2] hover:text-[#11182E] dark:hover:text-[#EEF0F7]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | TransactionType)}
            className="min-h-[40px] px-3.5 rounded-xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] text-xs font-semibold text-[#11182E] dark:text-[#EEF0F7] focus:outline-none focus:border-[#1B2A59]"
          >
            <option value="all">{t.all}</option>
            <option value="income">{getTypeLabel('income', lang)}</option>
            <option value="received">{getTypeLabel('received', lang)}</option>
            <option value="expense">{getTypeLabel('expense', lang)}</option>
            <option value="outstanding">{getTypeLabel('outstanding', lang)}</option>
          </select>
        </div>
      </div>

      {/* Ledger Sheet */}
      <div className="rounded-2xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] divide-y divide-[#EBEEF5] dark:divide-[#1C2440] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="font-display text-base font-semibold text-[#11182E] dark:text-[#EEF0F7]">
              {t.noTransactionsTitle}
            </p>
            <p className="mt-1 text-sm text-[#5C6782] dark:text-[#93A0C2]">{t.noTransactionsDesc}</p>
          </div>
        ) : (
          filtered.map((tx) => (
            <div
              key={tx.transactionId}
              className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#F7F8FC] dark:hover:bg-[#18203B] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <TypeGlyph type={tx.type} />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#11182E] dark:text-[#EEF0F7] truncate">
                    {accountMap.get(tx.accountId) || tx.customerName || 'Account'}
                  </p>
                  <p className="text-xs text-[#5C6782] dark:text-[#93A0C2] truncate">
                    {getTypeLabel(tx.type, lang)}
                    {' · '}
                    {formatDateLabel(tx.transactionDate, lang)}
                    {tx.quantityLiters ? ` · ${tx.quantityLiters} L` : ''}
                    {tx.description ? ` · ${tx.description}` : ''}
                    {tx.syncState === 'pending' ? ` · ${t.pending}` : ''}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <p className={`text-sm font-bold font-mono tabular-nums ${getTypeTextClass(tx.type)}`}>
                  {getTypeSign(tx.type)}
                  {formatMoney(tx.amount, currency)}
                </p>
                <button
                  type="button"
                  onClick={() => onEdit(tx)}
                  aria-label={t.edit}
                  className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-[#5C6782] hover:bg-[#EBEEF5] dark:hover:bg-[#222B4A] cursor-pointer"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(tx)}
                  aria-label={t.delete}
                  className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-[#C0264B] hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={t.delete}
        message={t.confirmDelete}
        confirmLabel={t.confirmDeleteAction}
        cancelLabel={t.cancel}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await onDelete(deleteTarget);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
