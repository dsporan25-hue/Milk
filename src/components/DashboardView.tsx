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

function getTypeDotClass(type: AccountingTransaction['type']): string {
  switch (type) {
    case 'income':
    case 'received':
      return 'bg-[#0D7A6E] dark:bg-[#2DD4BF]';
    case 'expense':
      return 'bg-[#C0264B] dark:bg-[#FB7185]';
    case 'outstanding':
      return 'bg-[#D47B1A] dark:bg-[#FBBF24]';
  }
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
      accent: 'text-[#0D7A6E] dark:text-[#2DD4BF]',
      dot: 'bg-[#0D7A6E] dark:bg-[#2DD4BF]',
    },
    {
      label: t.totalExpenses,
      value: formatMoney(totals.expense, currency),
      accent: 'text-[#C0264B] dark:text-[#FB7185]',
      dot: 'bg-[#C0264B] dark:bg-[#FB7185]',
    },
    {
      label: t.totalReceived,
      value: formatMoney(totals.received, currency),
      accent: 'text-[#0D7A6E] dark:text-[#2DD4BF]',
      dot: 'bg-[#0D7A6E] dark:bg-[#2DD4BF]',
    },
    {
      label: t.totalOutstanding,
      value: formatMoney(totals.outstanding, currency),
      accent: 'text-[#B45F06] dark:text-[#FBBF24]',
      dot: 'bg-[#D47B1A] dark:bg-[#FBBF24]',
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
      {/* Redesigned Midnight Indigo Hero Card with Warm Saffron Primary Action */}
      <section className="rounded-3xl bg-[#122142] ledger-grid-bg text-white p-6 sm:p-8 overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-6 h-0.5 rounded-full bg-[#F09A2E]" />
              <p className="text-xs font-medium text-indigo-100/80">
                {isBn ? 'মোট নিট ব্যালেন্স (আয় + জমা − খরচ)' : 'Net Balance (Income + Received − Expense)'}
              </p>
            </div>
            <p className="mt-2 font-mono text-3xl sm:text-5xl font-bold tabular-nums tracking-tight text-white">
              {formatMoney(totals.netBalance, currency)}
            </p>
            <div className="mt-3 text-xs text-indigo-100/75 tabular-nums">
              <span>{isBn ? `${accounts.length} জন ক্রেতা` : `${accounts.length} accounts`}</span>
              <span aria-hidden="true"> · </span>
              <span>{isBn ? `${transactions.length}টি লেনদেন` : `${transactions.length} entries`}</span>
              <span aria-hidden="true"> · </span>
              <span>{isBn ? `${groupCount}টি গ্রুপ` : `${groupCount} groups`}</span>
            </div>
          </div>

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
              className="min-h-[46px] px-5 rounded-xl bg-[#F09A2E] hover:bg-[#DC8720] text-[#0B1B3C] text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              {t.navAddEntry}
            </button>
          </div>
        </div>

        <div className="mt-7 pt-5 border-t border-white/12 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="flex items-center gap-3.5 text-left cursor-pointer group min-w-0"
          >
            <div className="rounded-full ring-2 ring-[#F09A2E]/45 shrink-0">
              <UserAvatar photoUrl={profile.photoUrl} name={profile.name} size={42} />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-lg font-bold tracking-tight truncate group-hover:text-[#F5B45B] transition-colors">
                {profile.name}
              </h1>
              <p className="text-xs text-indigo-100/75 truncate">{profile.email}</p>
            </div>
          </button>

          <p className="text-xs text-indigo-100/75 shrink-0 whitespace-nowrap">
            {pendingCount > 0 ? `${pendingCount} ${t.pending}` : t.synced}
          </p>
        </div>
      </section>

      {/* Unified 4-Metric Hairline Ledger Strip */}
      <section className="rounded-2xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#EBEEF5] dark:divide-[#1C2440]">
        {metrics.map((m, idx) => (
          <div
            key={m.label}
            className={`p-5 sm:p-6 ${idx % 2 === 1 ? 'border-l lg:border-l-0 border-[#EBEEF5] dark:border-[#1C2440]' : ''}`}
          >
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full shrink-0 ${m.dot}`} />
              <p className="text-xs font-medium text-[#5C6782] dark:text-[#93A0C2]">{m.label}</p>
            </div>
            <p className={`mt-2.5 text-xl sm:text-2xl font-bold font-mono tabular-nums tracking-tight ${m.accent}`}>
              {m.value}
            </p>
          </div>
        ))}
      </section>

      {/* Quick Action Cards */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {quickActions.map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.label}
              type="button"
              onClick={action.onClick}
              className="min-h-[82px] flex flex-col items-start justify-between rounded-2xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] hover:border-[#1B2A59] dark:hover:border-[#F09A2E] hover:bg-[#F7F8FC] dark:hover:bg-[#18203B] p-4 text-left transition-colors cursor-pointer group"
            >
              <div className="w-9 h-9 rounded-xl bg-[#EEF0F7] dark:bg-[#1C2545] flex items-center justify-center text-[#1B2A59] dark:text-[#A5B4FC] group-hover:bg-[#1B2A59] group-hover:text-white transition-colors">
                <Icon className="w-4 h-4" />
              </div>
              <div className="mt-3">
                <p className="text-sm font-semibold text-[#11182E] dark:text-[#EFF2FA] leading-tight">
                  {action.label}
                </p>
                {action.meta && (
                  <p className="mt-0.5 text-xs text-[#5C6782] dark:text-[#93A0C2]">{action.meta}</p>
                )}
              </div>
            </button>
          );
        })}
      </section>

      {/* Recent Transactions Ledger Sheet */}
      <section className="rounded-2xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] overflow-hidden">
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[#EBEEF5] dark:border-[#1C2440]">
          <h2 className="font-display text-lg font-semibold text-[#11182E] dark:text-[#EFF2FA]">
            {t.recentTransactions}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#1B2A59] dark:text-[#A5B4FC] hover:underline cursor-pointer whitespace-nowrap"
          >
            {t.viewAll}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {recent.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-semibold text-[#11182E] dark:text-[#EFF2FA]">
              {t.noTransactionsTitle}
            </p>
            <p className="mt-1 text-sm text-[#5C6782] dark:text-[#93A0C2] max-w-md mx-auto">
              {t.noTransactionsDesc}
            </p>
            <button
              type="button"
              onClick={onQuickAddTransaction}
              className="mt-5 min-h-[44px] px-5 rounded-xl bg-[#1B2A59] hover:bg-[#142147] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {t.navAddEntry}
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#EBEEF5] dark:divide-[#1C2440]">
            {recent.map((tx) => {
              const name = accountMap.get(tx.accountId) || tx.customerName || 'Account';
              return (
                <div
                  key={tx.transactionId}
                  className="px-5 sm:px-6 py-4 flex items-center justify-between gap-4 hover:bg-[#F7F8FC] dark:hover:bg-[#18203B] transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${getTypeDotClass(tx.type)}`} />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#11182E] dark:text-[#EFF2FA] truncate">
                        {name}
                      </p>
                      <p className="mt-0.5 text-xs text-[#5C6782] dark:text-[#93A0C2] truncate">
                        {getTypeLabel(tx.type, lang)}
                        {' · '}
                        {formatDateLabel(tx.transactionDate, lang)}
                        {tx.description ? ` · ${tx.description}` : ''}
                        {tx.syncState === 'pending' ? ` · ${t.pending}` : ''}
                      </p>
                    </div>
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
