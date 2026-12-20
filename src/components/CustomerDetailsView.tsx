import React, { useState } from 'react';
import { ArrowLeft, Edit2, Phone, Plus, Trash2 } from 'lucide-react';
import type { AccountingTransaction, CurrencyCode, LanguageCode, PersonalAccount } from '../types';
import {
  computeTotals,
  formatDateLabel,
  formatMoney,
  getTypeLabel,
  getTypeSign,
  getTypeTextClass,
} from '../lib/accounting';
import { getStrings } from '../lib/i18n';
import { ConfirmDialog } from './ConfirmDialog';

interface CustomerDetailsViewProps {
  lang: LanguageCode;
  currency: CurrencyCode;
  account: PersonalAccount;
  transactions: AccountingTransaction[];
  onBack: () => void;
  onAddEntry: (accountId: string) => void;
  onEditTx: (tx: AccountingTransaction) => void;
  onDeleteTx: (tx: AccountingTransaction) => Promise<void>;
}

export function CustomerDetailsView({
  lang,
  currency,
  account,
  transactions,
  onBack,
  onAddEntry,
  onEditTx,
  onDeleteTx,
}: CustomerDetailsViewProps) {
  const t = getStrings(lang);
  const isBn = lang === 'bn';
  const [deleteTarget, setDeleteTarget] = useState<AccountingTransaction | null>(null);
  const totals = computeTotals(transactions);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="min-w-[44px] min-h-[44px] rounded-xl border border-[#DCE3DF] dark:border-[#1B2D26] bg-white dark:bg-[#0E1A15] flex items-center justify-center text-[#0E1B16] dark:text-[#EDF4F0] hover:bg-[#EDF4F0] dark:hover:bg-[#14261E] cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#0E1B16] dark:text-[#EDF4F0]">
              {account.customerName}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5A7065] dark:text-[#8CA397]">
              {account.phone && (
                <span className="inline-flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5" />
                  {account.phone}
                </span>
              )}
              {account.defaultRate ? (
                <span>
                  {isBn ? 'দর' : 'Rate'}: {formatMoney(account.defaultRate, currency)}/L
                </span>
              ) : null}
            </div>
            {account.note && (
              <p className="mt-1.5 text-sm text-[#4F6359] dark:text-[#9BB0A5]">{account.note}</p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onAddEntry(account.accountId)}
          className="min-h-[44px] px-5 rounded-xl bg-[#0A4D3C] hover:bg-[#073A2D] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          {t.navAddEntry}
        </button>
      </div>

      {/* Per-customer unified hairline totals */}
      <div className="rounded-2xl border border-[#DCE3DF] dark:border-[#1B2D26] bg-white dark:bg-[#0E1A15] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E6ECE9] dark:divide-[#182922]">
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-[#5A7065] dark:text-[#8CA397]">{t.totalIncome}</p>
          <p className="mt-1.5 text-xl font-bold font-mono tabular-nums text-[#0A5A42] dark:text-[#34D399]">
            {formatMoney(totals.income, currency)}
          </p>
        </div>
        <div className="p-4 sm:p-5 border-l lg:border-l-0 border-[#E6ECE9] dark:border-[#182922]">
          <p className="text-xs font-medium text-[#5A7065] dark:text-[#8CA397]">{t.totalReceived}</p>
          <p className="mt-1.5 text-xl font-bold font-mono tabular-nums text-[#0A5A42] dark:text-[#34D399]">
            {formatMoney(totals.received, currency)}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-[#5A7065] dark:text-[#8CA397]">{t.totalExpenses}</p>
          <p className="mt-1.5 text-xl font-bold font-mono tabular-nums text-[#B42318] dark:text-[#F87171]">
            {formatMoney(totals.expense, currency)}
          </p>
        </div>
        <div className="p-4 sm:p-5 border-l lg:border-l-0 border-[#E6ECE9] dark:border-[#182922]">
          <p className="text-xs font-medium text-[#5A7065] dark:text-[#8CA397]">{t.totalOutstanding}</p>
          <p className="mt-1.5 text-xl font-bold font-mono tabular-nums text-[#A15E07] dark:text-[#FBBF24]">
            {formatMoney(totals.outstanding, currency)}
          </p>
        </div>
      </div>

      {/* Customer Transactions */}
      <div className="rounded-2xl border border-[#DCE3DF] dark:border-[#1B2D26] bg-white dark:bg-[#0E1A15] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E6ECE9] dark:border-[#182922]">
          <h2 className="font-display text-base font-bold text-[#0E1B16] dark:text-[#EDF4F0]">
            {isBn ? 'লেনদেনের বিবরণী' : 'Customer Ledger'}
          </h2>
        </div>

        {transactions.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm text-[#5A7065] dark:text-[#8CA397]">{t.noTransactionsDesc}</p>
          </div>
        ) : (
          <div className="divide-y divide-[#E6ECE9] dark:divide-[#182922]">
            {transactions.map((tx) => (
              <div key={tx.transactionId} className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[#F7FAF8] dark:hover:bg-[#12211B] transition-colors">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0E1B16] dark:text-[#EDF4F0]">
                    {getTypeLabel(tx.type, lang)}
                    {tx.quantityLiters ? ` · ${tx.quantityLiters} L` : ''}
                    {tx.ratePerLiter ? ` @ ${formatMoney(tx.ratePerLiter, currency)}` : ''}
                  </p>
                  <p className="text-xs text-[#5A7065] dark:text-[#8CA397] truncate">
                    {formatDateLabel(tx.transactionDate, lang)}
                    {tx.description ? ` · ${tx.description}` : ''}
                    {tx.syncState === 'pending' ? ` · ${t.pending}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <p className={`text-sm font-bold font-mono tabular-nums ${getTypeTextClass(tx.type)}`}>
                    {getTypeSign(tx.type)}
                    {formatMoney(tx.amount, currency)}
                  </p>
                  <button
                    type="button"
                    onClick={() => onEditTx(tx)}
                    aria-label={t.edit}
                    className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-[#5A7065] hover:bg-[#E6ECE9] dark:hover:bg-[#1B2E26] cursor-pointer"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(tx)}
                    aria-label={t.delete}
                    className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-[#B42318] hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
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
          await onDeleteTx(deleteTarget);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
