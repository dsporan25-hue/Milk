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
      accent: 'text-[#0B6B47] dark:text-[#34D399]',
    },
    {
      label: t.totalExpenses,
      value: formatMoney(totals.expense, currency),
      accent: 'text-[#B42318] dark:text-[#F87171]',
    },
    {
      label: t.totalReceived,
      value: formatMoney(totals.received, currency),
      accent: 'text-[#0B6B47] dark:text-[#34D399]',
    },
    {
      label: t.totalOutstanding,
      value: formatMoney(totals.outstanding, currency),
      accent: 'text-[#A14D08] dark:text-[#FBBF24]',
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
      {/* Account Summary Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[#E0E8E3] dark:border-[#1C2F27] bg-white dark:bg-[#101C17] p-5 sm:p-6">
        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className="flex items-center gap-4 text-left cursor-pointer group"
        >
          <UserAvatar photoUrl={profile.photoUrl} name={profile.name} size={52} />
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-[#111D18] dark:text-[#ECF3EF] truncate group-hover:text-[#0B5E42] dark:group-hover:text-[#34D399] transition-colors">
              {profile.name}
            </h1>
            <p className="text-sm text-[#546A5F] dark:text-[#92A89C] truncate">{profile.email}</p>
            <p className="mt-0.5 text-xs text-[#6B8075] dark:text-[#7A9185]">
              {pendingCount > 0
                ? `${pendingCount} ${t.pending}`
                : t.synced}
              {' · '}
              {isBn ? 'ব্যক্তিগত খাতা সুরক্ষিত' : 'Private ledger'}
            </p>
          </div>
        </button>

        <div className="flex items-center gap-2.5 shrink-0">
          {pendingCount > 0 && (
            <button
              type="button"
              onClick={onSyncNow}
              disabled={syncing}
              className="min-h-[44px] px-4 rounded-xl border border-[#CED9D2] dark:border-[#243B31] text-sm font-medium text-[#111D18] dark:text-[#ECF3EF] hover:bg-[#F2F6F4] dark:hover:bg-[#162720] inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
              {t.syncNow}
            </button>
          )}
          <button
            type="button"
            onClick={onQuickAddTransaction}
            className="min-h-[44px] px-5 rounded-xl bg-[#0B5E42] hover:bg-[#084732] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            {t.navAddEntry}
          </button>
        </div>
      </div>

      {/* 4 Key Accounting Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map((m) => (
          <div
            key={m.label}
            className="rounded-2xl border border-[#E0E8E3] dark:border-[#1C2F27] bg-white dark:bg-[#101C17] p-5"
          >
            <p className="text-xs font-medium text-[#5A7065] dark:text-[#8CA397]">{m.label}</p>
            <p className={`mt-2 text-2xl sm:text-3xl font-bold font-mono tabular-nums tracking-tight ${m.accent}`}>
              {m.value}
            </p>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {quickActions.map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.label}
              type="button"
              onClick={action.onClick}
              className="min-h-[84px] flex flex-col items-start justify-between rounded-2xl border border-[#E0E8E3] dark:border-[#1C2F27] bg-white dark:bg-[#101C17] hover:border-[#0B5E42] dark:hover:border-[#10B981] p-4 text-left transition-colors cursor-pointer"
            >
              <Icon className="w-5 h-5 text-[#0B5E42] dark:text-[#34D399]" />
              <div className="mt-3">
                <p className="text-sm font-semibold text-[#111D18] dark:text-[#ECF3EF] leading-tight">
                  {action.label}
                </p>
                {action.meta && (
                  <p className="mt-0.5 text-xs text-[#647A6F] dark:text-[#869E92]">{action.meta}</p>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Recent Transactions */}
      <div className="rounded-2xl border border-[#E0E8E3] dark:border-[#1C2F27] bg-white dark:bg-[#101C17]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E9EFEA] dark:border-[#182821]">
          <h2 className="text-base font-semibold text-[#111D18] dark:text-[#ECF3EF]">
            {t.recentTransactions}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="inline-flex items-center gap-1 text-sm font-medium text-[#0B5E42] dark:text-[#34D399] hover:underline cursor-pointer whitespace-nowrap"
          >
            {t.viewAll}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {recent.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-[#1C2E26] dark:text-[#DCE8E1]">
              {t.noTransactionsTitle}
            </p>
            <p className="mt-1 text-sm text-[#5A7065] dark:text-[#8CA397] max-w-md mx-auto">
              {t.noTransactionsDesc}
            </p>
            <button
              type="button"
              onClick={onQuickAddTransaction}
              className="mt-5 min-h-[44px] px-5 rounded-xl bg-[#0B5E42] hover:bg-[#084732] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {t.navAddEntry}
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#E9EFEA] dark:divide-[#182821]">
            {recent.map((tx) => {
              const name = accountMap.get(tx.accountId) || tx.customerName || 'Account';
              return (
                <div
                  key={tx.transactionId}
                  className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[#F7FAF8] dark:hover:bg-[#13221C] transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#111D18] dark:text-[#ECF3EF] truncate">
                      {name}
                    </p>
                    <p className="text-xs text-[#5E7368] dark:text-[#869E92] truncate">
                      {getTypeLabel(tx.type, lang)}
                      {' · '}
                      {formatDateLabel(tx.transactionDate, lang)}
                      {tx.description ? ` · ${tx.description}` : ''}
                      {tx.syncState === 'pending' ? ` · ${t.pending}` : ''}
                    </p>
                  </div>
                  <p className={`text-sm font-semibold font-mono tabular-nums shrink-0 ${getTypeTextClass(tx.type)}`}>
                    {getTypeSign(tx.type)}
                    {formatMoney(tx.amount, currency)}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
