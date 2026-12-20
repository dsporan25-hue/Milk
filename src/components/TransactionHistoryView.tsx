import React, { useMemo, useState } from 'react';
import { Download, Edit2, Plus, Search, Trash2 } from 'lucide-react';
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
          <h1 className="text-2xl font-bold text-[#111D18] dark:text-[#ECF3EF]">{t.navHistory}</h1>
          <p className="mt-1 text-sm text-[#546A5F] dark:text-[#92A89C] tabular-nums">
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
            className="min-h-[44px] px-4 rounded-xl border border-[#D4DFD9] dark:border-[#243B31] bg-white dark:bg-[#101C17] text-sm font-medium text-[#111D18] dark:text-[#ECF3EF] inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            {t.exportCsv}
          </button>
          <button
            type="button"
            onClick={onAddNew}
            className="min-h-[44px] px-5 rounded-xl bg-[#0B5E42] hover:bg-[#084732] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t.navAddEntry}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#6B8075] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchTransactions}
            className="w-full min-h-[46px] pl-11 pr-4 rounded-xl border border-[#D4DFD9] dark:border-[#243B31] bg-white dark:bg-[#101C17] text-sm text-[#111D18] dark:text-[#ECF3EF] focus:outline-none focus:border-[#0B5E42]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#E8EFEA] dark:bg-[#13221C]">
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
                className={`min-h-[36px] px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  period === id
                    ? 'bg-white dark:bg-[#1D352B] text-[#0B5E42] dark:text-[#34D399]'
                    : 'text-[#4F6359] dark:text-[#9BB0A5]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | TransactionType)}
            className="min-h-[40px] px-3 rounded-xl border border-[#D4DFD9] dark:border-[#243B31] bg-white dark:bg-[#101C17] text-xs font-medium text-[#111D18] dark:text-[#ECF3EF]"
          >
            <option value="all">{t.all}</option>
            <option value="income">{getTypeLabel('income', lang)}</option>
            <option value="received">{getTypeLabel('received', lang)}</option>
            <option value="expense">{getTypeLabel('expense', lang)}</option>
            <option value="outstanding">{getTypeLabel('outstanding', lang)}</option>
          </select>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="rounded-2xl border border-[#E0E8E3] dark:border-[#1C2F27] bg-white dark:bg-[#101C17] divide-y divide-[#E9EFEA] dark:divide-[#182821]">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-[#111D18] dark:text-[#ECF3EF]">
              {t.noTransactionsTitle}
            </p>
            <p className="mt-1 text-sm text-[#5A7065] dark:text-[#8CA397]">{t.noTransactionsDesc}</p>
          </div>
        ) : (
          filtered.map((tx) => (
            <div
              key={tx.transactionId}
              className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[#F7FAF8] dark:hover:bg-[#13221C] transition-colors"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#111D18] dark:text-[#ECF3EF] truncate">
                  {accountMap.get(tx.accountId) || tx.customerName || 'Account'}
                </p>
                <p className="text-xs text-[#5E7368] dark:text-[#869E92] truncate">
                  {getTypeLabel(tx.type, lang)}
                  {' · '}
                  {formatDateLabel(tx.transactionDate, lang)}
                  {tx.quantityLiters ? ` · ${tx.quantityLiters} L` : ''}
                  {tx.description ? ` · ${tx.description}` : ''}
                  {tx.syncState === 'pending' ? ` · ${t.pending}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <p className={`text-sm font-semibold font-mono tabular-nums ${getTypeTextClass(tx.type)}`}>
                  {getTypeSign(tx.type)}
                  {formatMoney(tx.amount, currency)}
                </p>
                <button
                  type="button"
                  onClick={() => onEdit(tx)}
                  aria-label={t.edit}
                  className="min-w-[38px] min-h-[38px] rounded-lg flex items-center justify-center text-[#546A5F] hover:bg-[#E8EFEA] dark:hover:bg-[#1B2E26] cursor-pointer"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(tx)}
                  aria-label={t.delete}
                  className="min-w-[38px] min-h-[38px] rounded-lg flex items-center justify-center text-[#B42318] hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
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
