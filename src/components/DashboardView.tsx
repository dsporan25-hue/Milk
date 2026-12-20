import React from 'react';
import {
  ArrowRight,
  FolderPlus,
  LogIn,
  Plus,
  RefreshCw,
  Settings,
  Users,
  Wallet,
} from 'lucide-react';
import type {
  AccountingTransaction,
  CurrencyCode,
  LanguageCode,
  LedgerTotals,
  PersonalAccount,
  ScreenId,
  UserProfile,
} from '../types';
import {
  formatDateLabel,
  formatMoney,
  getTypeLabel,
  getTypeSign,
  getTypeTextClass,
} from '../lib/accounting';
import { getStrings } from '../lib/i18n';
import { UserAvatar } from './BrandAvatar';

interface DashboardViewProps {
  profile: UserProfile;
  lang: LanguageCode;
  currency: CurrencyCode;
  totals: LedgerTotals;
  transactions: AccountingTransaction[];
  accounts: PersonalAccount[];
  groupCount: number;
  pendingCount: number;
  syncing: boolean;
  onSyncNow: () => void;
  onNavigate: (screen: ScreenId) => void;
  onQuickAddTransaction: () => void;
}

export function DashboardView({
  profile,
  lang,
  currency,
  totals,
  transactions,
  accounts,
  groupCount,
  pendingCount,
  syncing,
  onSyncNow,
  onNavigate,
  onQuickAddTransaction,
}: DashboardViewProps) {
  const t = getStrings(lang);
  const isBn = lang === 'bn';
  const accountMap = new Map(accounts.map((a) => [a.accountId, a.customerName]));
  const recent = transactions.slice(0, 6);

  const metrics = [
    {
      label: t.totalIncome,
      value: formatMoney(totals.income, currency),
      accent: 'text-[#0A5A42] dark:text-[#34D399]',
    },
    {
      label: t.totalExpenses,
      value: formatMoney(totals.expense, currency),
      accent: 'text-[#B42318] dark:text-[#F87171]',
    },
    {
      label: t.totalReceived,
      value: formatMoney(totals.received, currency),
      accent: 'text-[#0A5A42] dark:text-[#34D399]',
    },
    {
      label: t.totalOutstanding,
      value: formatMoney(totals.outstanding, currency),
      accent: 'text-[#A15E07] dark:text-[#FBBF24]',
    },
  ];

  const quickActions: Array<{
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    onClick: () => void;
    meta?: string;
  }> = [
    {
      label: t.personalAccounting,
      icon: Wallet,
      onClick: () => onNavigate('personal-accounts'),
      meta: isBn ? `${accounts.length} জন` : `${accounts.length} accounts`,
    },
    {
      label: t.createGroup,
      icon: FolderPlus,
      onClick: () => onNavigate('create-group'),
    },
    {
      label: t.joinGroup,
      icon: LogIn,
      onClick: () => onNavigate('join-group'),
    },
    {
      label: t.myGroups,
      icon: Users,
      onClick: () => onNavigate('my-groups'),
      meta: isBn ? `${groupCount}টি গ্রুপ` : `${groupCount} groups`,
    },
    {
      label: t.settings,
      icon: Settings,
      onClick: () => onNavigate('settings'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Signature Deep Pine Ledger Hero + Net Balance */}
      <section className="rounded-3xl bg-[#0A4D3C] ledger-grid-bg text-white p-6 sm:p-8 overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="flex items-center gap-4 text-left cursor-pointer group min-w-0"
          >
            <div className="rounded-full ring-2 ring-white/25 shrink-0">
              <UserAvatar photoUrl={profile.photoUrl} name={profile.name} size={52} />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight truncate group-hover:text-emerald-200 transition-colors">
                {profile.name}
              </h1>
              <p className="text-sm text-emerald-100/80 truncate">{profile.email}</p>
              <p className="mt-1 text-xs text-emerald-100/70">
                {pendingCount > 0 ? `${pendingCount} ${t.pending}` : t.synced}
                {' · '}
                {isBn ? 'ব্যক্তিগত খাতা সুরক্ষিত' : 'Private ledger'}
              </p>
            </div>
          </button>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {pendingCount > 0 && (
              <button
                type="button"
                onClick={onSyncNow}
                disabled={syncing}
                className="min-h-[44px] px-4 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
                {t.syncNow}
              </button>
            )}
            <button
              type="button"
              onClick={onQuickAddTransaction}
              className="min-h-[46px] px-5 rounded-xl bg-white hover:bg-emerald-50 text-[#0A4D3C] text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              {t.navAddEntry}
            </button>
          </div>
        </div>

        <div className="mt-7 pt-6 border-t border-white/15 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-emerald-100/75">
              {isBn ? 'মোট নিট ব্যালেন্স (আয় + জমা − খরচ)' : 'Net Balance (Income + Received − Expense)'}
            </p>
            <p className="mt-1.5 font-mono text-3xl sm:text-4xl font-bold tabular-nums tracking-tight text-white">
              {formatMoney(totals.netBalance, currency)}
            </p>
          </div>
          <div className="text-xs text-emerald-100/80 tabular-nums">
            <span>
              {isBn ? `${accounts.length} জন ক্রেতা` : `${accounts.length} accounts`}
            </span>
            <span aria-hidden="true"> · </span>
            <span>
              {isBn ? `${transactions.length}টি লেনদেন` : `${transactions.length} entries`}
            </span>
            <span aria-hidden="true"> · </span>
            <span>
              {isBn ? `${groupCount}টি গ্রুপ` : `${groupCount} groups`}
            </span>
          </div>
        </div>
      </section>

      {/* Unified 4-Metric Hairline Ledger Strip (Single Elevation) */}
      <section className="rounded-2xl border border-[#DCE3DF] dark:border-[#1B2D26] bg-white dark:bg-[#0E1A15] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E6ECE9] dark:divide-[#182922]">
        {metrics.map((m, idx) => (
          <div
            key={m.label}
            className={`p-5 sm:p-6 ${idx % 2 === 1 ? 'border-l lg:border-l-0 border-[#E6ECE9] dark:border-[#182922]' : ''}`}
          >
            <p className="text-xs font-medium text-[#5A7065] dark:text-[#8CA397]">{m.label}</p>
            <p className={`mt-2 text-xl sm:text-2xl font-bold font-mono tabular-nums tracking-tight ${m.accent}`}>
              {m.value}
            </p>
          </div>
        ))}
      </section>

      {/* Clean Quick Actions Row */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {quickActions.map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.label}
              type="button"
              onClick={action.onClick}
              className="min-h-[82px] flex flex-col items-start justify-between rounded-2xl border border-[#DCE3DF] dark:border-[#1B2D26] bg-white dark:bg-[#0E1A15] hover:border-[#0A4D3C] dark:hover:border-[#34D399] hover:bg-[#F9FBFA] dark:hover:bg-[#13241D] p-4 text-left transition-colors cursor-pointer group"
            >
              <div className="w-9 h-9 rounded-xl bg-[#EDF4F0] dark:bg-[#142C22] flex items-center justify-center text-[#0A4D3C] dark:text-[#34D399] group-hover:bg-[#0A4D3C] group-hover:text-white transition-colors">
                <Icon className="w-4 h-4" />
              </div>
              <div className="mt-3">
                <p className="text-sm font-semibold text-[#0E1B16] dark:text-[#EDF4F0] leading-tight">
                  {action.label}
                </p>
                {action.meta && (
                  <p className="mt-0.5 text-xs text-[#647A6F] dark:text-[#869E92]">{action.meta}</p>
                )}
              </div>
            </button>
          );
        })}
      </section>

      {/* Recent Transactions Ledger Sheet */}
      <section className="rounded-2xl border border-[#DCE3DF] dark:border-[#1B2D26] bg-white dark:bg-[#0E1A15] overflow-hidden">
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[#E6ECE9] dark:border-[#182922]">
          <h2 className="font-display text-lg font-semibold text-[#0E1B16] dark:text-[#EDF4F0]">
            {t.recentTransactions}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#0A4D3C] dark:text-[#34D399] hover:underline cursor-pointer whitespace-nowrap"
          >
            {t.viewAll}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {recent.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-semibold text-[#0E1B16] dark:text-[#EDF4F0]">
              {t.noTransactionsTitle}
            </p>
            <p className="mt-1 text-sm text-[#5A7065] dark:text-[#8CA397] max-w-md mx-auto">
              {t.noTransactionsDesc}
            </p>
            <button
              type="button"
              onClick={onQuickAddTransaction}
              className="mt-5 min-h-[44px] px-5 rounded-xl bg-[#0A4D3C] hover:bg-[#073A2D] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {t.navAddEntry}
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#E6ECE9] dark:divide-[#182922]">
            {recent.map((tx) => {
              const name = accountMap.get(tx.accountId) || tx.customerName || 'Account';
              return (
                <div
                  key={tx.transactionId}
                  className="px-5 sm:px-6 py-4 flex items-center justify-between gap-4 hover:bg-[#F7FAF8] dark:hover:bg-[#12211B] transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0E1B16] dark:text-[#EDF4F0] truncate">
                      {name}
                    </p>
                    <p className="mt-0.5 text-xs text-[#5E7368] dark:text-[#869E92] truncate">
                      {getTypeLabel(tx.type, lang)}
                      {' · '}
                      {formatDateLabel(tx.transactionDate, lang)}
                      {tx.description ? ` · ${tx.description}` : ''}
                      {tx.syncState === 'pending' ? ` · ${t.pending}` : ''}
                    </p>
                  </div>
                  <p className={`text-sm sm:text-base font-semibold font-mono tabular-nums shrink-0 ${getTypeTextClass(tx.type)}`}>
                    {getTypeSign(tx.type)}
                    {formatMoney(tx.amount, currency)}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
