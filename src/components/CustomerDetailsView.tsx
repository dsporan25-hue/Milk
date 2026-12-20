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
            className="min-w-[44px] min-h-[44px] rounded-xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] flex items-center justify-center text-[#11182E] dark:text-[#EEF0F7] hover:bg-[#EEF0F7] dark:hover:bg-[#18203B] cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#11182E] dark:text-[#EEF0F7]">
              {account.customerName}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5C6782] dark:text-[#93A0C2]">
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
              <p className="mt-1.5 text-sm text-[#475372] dark:text-[#93A0C2]">{account.note}</p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onAddEntry(account.accountId)}
          className="min-h-[44px] px-5 rounded-xl bg-[#1B2A59] hover:bg-[#142147] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          {t.navAddEntry}
        </button>
      </div>

      {/* Per-customer unified hairline totals */}
      <div className="rounded-2xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#EBEEF5] dark:divide-[#1C2440]">
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-[#5C6782] dark:text-[#93A0C2]">{t.totalIncome}</p>
          <p className="mt-1.5 text-xl font-bold font-mono tabular-nums text-[#0D7A6E] dark:text-[#818CF8]">
            {formatMoney(totals.income, currency)}
          </p>
        </div>
        <div className="p-4 sm:p-5 border-l lg:border-l-0 border-[#EBEEF5] dark:border-[#1C2440]">
          <p className="text-xs font-medium text-[#5C6782] dark:text-[#93A0C2]">{t.totalReceived}</p>
          <p className="mt-1.5 text-xl font-bold font-mono tabular-nums text-[#0D7A6E] dark:text-[#818CF8]">
            {formatMoney(totals.received, currency)}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-[#5C6782] dark:text-[#93A0C2]">{t.totalExpenses}</p>
          <p className="mt-1.5 text-xl font-bold font-mono tabular-nums text-[#C0264B] dark:text-[#FB7185]">
            {formatMoney(totals.expense, currency)}
          </p>
        </div>
        <div className="p-4 sm:p-5 border-l lg:border-l-0 border-[#EBEEF5] dark:border-[#1C2440]">
          <p className="text-xs font-medium text-[#5C6782] dark:text-[#93A0C2]">{t.totalOutstanding}</p>
          <p className="mt-1.5 text-xl font-bold font-mono tabular-nums text-[#B45F06] dark:text-[#FBBF24]">
            {formatMoney(totals.outstanding, currency)}
          </p>
        </div>
      </div>

      {/* Customer Transactions */}
      <div className="rounded-2xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#EBEEF5] dark:border-[#1C2440]">
          <h2 className="font-display text-base font-bold text-[#11182E] dark:text-[#EEF0F7]">
            {isBn ? 'লেনদেনের বিবরণী' : 'Customer Ledger'}
          </h2>
        </div>

        {transactions.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm text-[#5C6782] dark:text-[#93A0C2]">{t.noTransactionsDesc}</p>
          </div>
        ) : (
          <div className="divide-y divide-[#EBEEF5] dark:divide-[#1C2440]">
            {transactions.map((tx) => (
              <div key={tx.transactionId} className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[#F7F8FC] dark:hover:bg-[#18203B] transition-colors">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#11182E] dark:text-[#EEF0F7]">
                    {getTypeLabel(tx.type, lang)}
                    {tx.quantityLiters ? ` · ${tx.quantityLiters} L` : ''}
                    {tx.ratePerLiter ? ` @ ${formatMoney(tx.ratePerLiter, currency)}` : ''}
                  </p>
                  <p className="text-xs text-[#5C6782] dark:text-[#93A0C2] truncate">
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
