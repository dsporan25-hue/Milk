import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import type { AccountingTransaction, CurrencyCode, LanguageCode, PersonalAccount } from '../types';
import {
  computeTotals,
  exportTransactionsCsv,
  formatMoney,
  getDateRangeBounds,
} from '../lib/accounting';
import { getStrings } from '../lib/i18n';

interface ReportsViewProps {
  lang: LanguageCode;
  currency: CurrencyCode;
  accounts: PersonalAccount[];
  transactions: AccountingTransaction[];
}

export function ReportsView({ lang, currency, accounts, transactions }: ReportsViewProps) {
  const t = getStrings(lang);
  const isBn = lang === 'bn';
  const [period, setPeriod] = useState<'today' | 'week' | 'month' | 'all'>('month');

  const accountMap = useMemo(
    () => new Map(accounts.map((a) => [a.accountId, a.customerName])),
    [accounts]
  );

  const filtered = useMemo(() => {
    const { from, to } = getDateRangeBounds(period);
    return transactions.filter((tx) => tx.transactionDate >= from && tx.transactionDate <= to);
  }, [transactions, period]);

  const totals = useMemo(() => computeTotals(filtered), [filtered]);
  const totalLiters = useMemo(
    () =>
      Math.round(
        filtered.reduce((sum, tx) => sum + (Number(tx.quantityLiters) || 0), 0) * 100
      ) / 100,
    [filtered]
  );

  const maxBar = Math.max(totals.income, totals.received, totals.expense, totals.outstanding, 1);

  const bars = [
    { label: t.totalIncome, value: totals.income, color: 'bg-[#0A4D3C] dark:bg-[#10B981]' },
    { label: t.totalReceived, value: totals.received, color: 'bg-[#1D7A5E] dark:bg-[#34D399]' },
    { label: t.totalExpenses, value: totals.expense, color: 'bg-[#B42318] dark:bg-[#F87171]' },
    { label: t.totalOutstanding, value: totals.outstanding, color: 'bg-[#B7791F] dark:bg-[#FBBF24]' },
  ];

  const customerBreakdown = useMemo(() => {
    const map = new Map<string, AccountingTransaction[]>();
    for (const tx of filtered) {
      const list = map.get(tx.accountId) || [];
      list.push(tx);
      map.set(tx.accountId, list);
    }
    return Array.from(map.entries())
      .map(([accountId, txs]) => ({
        accountId,
        name: accountMap.get(accountId) || 'Account',
        totals: computeTotals(txs),
        count: txs.length,
      }))
      .sort((a, b) => b.totals.income + b.totals.received - (a.totals.income + a.totals.received));
  }, [filtered, accountMap]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0E1B16] dark:text-[#EDF4F0]">
            {t.navReports}
          </h1>
          <p className="mt-1 text-sm text-[#5A7065] dark:text-[#8CA397]">
            {isBn
              ? 'দৈনিক, সাপ্তাহিক ও মাসিক ব্যক্তিগত হিসাবের সারসংক্ষেপ।'
              : 'Daily, weekly, and monthly summary of your private accounting ledger.'}
          </p>
        </div>

        <button
          type="button"
          disabled={filtered.length === 0}
          onClick={() =>
            exportTransactionsCsv(filtered, accountMap, currency, `milk-khata-report-${period}.csv`)
          }
          className="min-h-[44px] px-4 rounded-xl border border-[#DCE3DF] dark:border-[#1B2D26] bg-white dark:bg-[#0E1A15] text-sm font-medium text-[#0E1B16] dark:text-[#EDF4F0] hover:bg-[#EDF4F0] dark:hover:bg-[#14261E] inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
        >
          <Download className="w-4 h-4" />
          {t.exportCsv}
        </button>
      </div>

      {/* Period selector */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-[#E6ECE9] dark:bg-[#12211B] w-fit">
        {(
          [
            ['today', t.daily],
            ['week', t.weekly],
            ['month', t.monthly],
            ['all', t.all],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setPeriod(id)}
            className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              period === id
                ? 'bg-[#0A4D3C] text-white dark:bg-[#1B3D30] dark:text-[#34D399]'
                : 'text-[#4F6359] dark:text-[#8CA397] hover:text-[#0E1B16] dark:hover:text-[#EDF4F0]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Unified 4-metric hairline strip */}
      <div className="rounded-2xl border border-[#DCE3DF] dark:border-[#1B2D26] bg-white dark:bg-[#0E1A15] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E6ECE9] dark:divide-[#182922]">
        <div className="p-5">
          <p className="text-xs font-medium text-[#5A7065] dark:text-[#8CA397]">
            {isBn ? 'নিট ব্যালেন্স' : 'Net Flow'}
          </p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#0A4D3C] dark:text-[#34D399]">
            {formatMoney(totals.netBalance, currency)}
          </p>
        </div>
        <div className="p-5 border-l lg:border-l-0 border-[#E6ECE9] dark:border-[#182922]">
          <p className="text-xs font-medium text-[#5A7065] dark:text-[#8CA397]">
            {t.totalOutstanding}
          </p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#A15E07] dark:text-[#FBBF24]">
            {formatMoney(totals.outstanding, currency)}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-[#5A7065] dark:text-[#8CA397]">
            {isBn ? 'মোট লিটার' : 'Milk Quantity'}
          </p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#0E1B16] dark:text-[#EDF4F0]">
            {totalLiters} L
          </p>
        </div>
        <div className="p-5 border-l lg:border-l-0 border-[#E6ECE9] dark:border-[#182922]">
          <p className="text-xs font-medium text-[#5A7065] dark:text-[#8CA397]">
            {isBn ? 'মোট এন্ট্রি' : 'Entries'}
          </p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#0E1B16] dark:text-[#EDF4F0]">
            {filtered.length}
          </p>
        </div>
      </div>

      {/* Category Breakdown Bars */}
      <div className="rounded-2xl border border-[#DCE3DF] dark:border-[#1B2D26] bg-white dark:bg-[#0E1A15] p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-[#0E1B16] dark:text-[#EDF4F0]">
            {isBn ? 'আর্থিক তুলনা' : 'Category Breakdown'}
          </h2>
          <span className="h-[2px] w-10 rounded-full bg-[#B7791F]" />
        </div>
        <div className="space-y-4">
          {bars.map((bar) => (
            <div key={bar.label}>
              <div className="flex items-center justify-between text-sm mb-1.5">
                <span className="text-[#354A40] dark:text-[#CBDCD3] font-medium">{bar.label}</span>
                <span className="font-mono tabular-nums font-semibold text-[#0E1B16] dark:text-[#EDF4F0]">
                  {formatMoney(bar.value, currency)}
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-[#EDF2EF] dark:bg-[#14261E] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${bar.color}`}
                  style={{ width: `${Math.max((bar.value / maxBar) * 100, bar.value > 0 ? 3 : 0)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Customer Breakdown */}
      <div className="rounded-2xl border border-[#DCE3DF] dark:border-[#1B2D26] bg-white dark:bg-[#0E1A15] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E6ECE9] dark:border-[#182922]">
          <h2 className="font-display text-base font-bold text-[#0E1B16] dark:text-[#EDF4F0]">
            {isBn ? 'ক্রেতাভিত্তিক হিসাব' : 'Customer Breakdown'}
          </h2>
        </div>
        {customerBreakdown.length === 0 ? (
          <p className="px-5 py-10 text-sm text-[#5A7065] dark:text-[#8CA397] text-center">
            {t.noTransactionsDesc}
          </p>
        ) : (
          <div className="divide-y divide-[#E6ECE9] dark:divide-[#182922]">
            {customerBreakdown.map((row) => (
              <div key={row.accountId} className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[#F7FAF8] dark:hover:bg-[#12211B] transition-colors">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#EDF4F0] dark:bg-[#142B22] text-[#0A4D3C] dark:text-[#34D399] font-display font-bold text-sm flex items-center justify-center shrink-0">
                    {(row.name.trim()[0] || '?').toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0E1B16] dark:text-[#EDF4F0] truncate">
                      {row.name}
                    </p>
                    <p className="text-xs text-[#5A7065] dark:text-[#8CA397] truncate">
                      {row.count} {isBn ? 'টি এন্ট্রি' : 'entries'} · {t.totalExpenses}:{' '}
                      {formatMoney(row.totals.expense, currency)} · {t.totalOutstanding}:{' '}
                      {formatMoney(row.totals.outstanding, currency)}
                    </p>
                  </div>
                </div>
                <p className="text-sm font-bold font-mono tabular-nums text-[#0A4D3C] dark:text-[#34D399] shrink-0">
                  {formatMoney(row.totals.income + row.totals.received, currency)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
