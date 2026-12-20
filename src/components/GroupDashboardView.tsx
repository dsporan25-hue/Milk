import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Edit2,
  Plus,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type {
  AccountingTransaction,
  CurrencyCode,
  GroupAccount,
  GroupActivityItem,
  GroupInfo,
  LanguageCode,
} from '../types';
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

interface GroupDashboardViewProps {
  lang: LanguageCode;
  currency: CurrencyCode;
  currentUid: string;
  group: GroupInfo;
  groupAccounts: GroupAccount[];
  groupTransactions: AccountingTransaction[];
  activity: GroupActivityItem[];
  onBack: () => void;
  onOpenMembers: () => void;
  onAddGroupCustomer: (customerName: string, phone: string) => Promise<void>;
  onDeleteGroupCustomer: (accountId: string) => Promise<void>;
  onAddGroupTransaction: () => void;
  onEditGroupTransaction: (tx: AccountingTransaction) => void;
  onDeleteGroupTransaction: (tx: AccountingTransaction) => Promise<void>;
}

export function GroupDashboardView({
  lang,
  currency,
  currentUid,
  group,
  groupAccounts,
  groupTransactions,
  activity,
  onBack,
  onOpenMembers,
  onAddGroupCustomer,
  onDeleteGroupCustomer,
  onAddGroupTransaction,
  onEditGroupTransaction,
  onDeleteGroupTransaction,
}: GroupDashboardViewProps) {
  const t = getStrings(lang);
  const isBn = lang === 'bn';
  const [tab, setTab] = useState<'my-ledger' | 'shared' | 'activity'>('my-ledger');
  const [copied, setCopied] = useState(false);
  const [customerModal, setCustomerModal] = useState(false);
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [deleteTxTarget, setDeleteTxTarget] = useState<AccountingTransaction | null>(null);
  const [deleteAccTarget, setDeleteAccTarget] = useState<GroupAccount | null>(null);

  const myAccounts = useMemo(
    () => groupAccounts.filter((a) => a.ownerUid === currentUid),
    [groupAccounts, currentUid]
  );
  const myTransactions = useMemo(
    () => groupTransactions.filter((tx) => tx.ownerUid === currentUid),
    [groupTransactions, currentUid]
  );
  const sharedTransactions = useMemo(
    () => groupTransactions.filter((tx) => tx.sharedWithGroup === true),
    [groupTransactions]
  );

  const myTotals = useMemo(() => computeTotals(myTransactions), [myTransactions]);
  const sharedTotals = useMemo(() => computeTotals(sharedTransactions), [sharedTransactions]);
  const accountMap = useMemo(
    () => new Map(myAccounts.map((a) => [a.accountId, a.customerName])),
    [myAccounts]
  );

  const handleCopyId = () => {
    navigator.clipboard?.writeText(group.groupId).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSaveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!custName.trim()) return;
    setBusy(true);
    try {
      await onAddGroupCustomer(custName.trim(), custPhone.trim());
      setCustName('');
      setCustPhone('');
      setCustomerModal(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl bg-[#122142] text-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ledger-grid-bg">
        <div className="flex items-start gap-3.5">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="min-w-[42px] min-h-[42px] rounded-xl border border-white/15 bg-white/10 hover:bg-white/15 flex items-center justify-center text-white cursor-pointer shrink-0 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-white">
              {group.groupName}
            </h1>
            <p className="mt-1 text-xs text-[#B4C0DE] font-mono">
              {group.groupId} · {group.myRole === 'admin' ? t.admin : t.member} ·{' '}
              {group.memberCount} {t.members}
            </p>
            {group.description && (
              <p className="mt-1.5 text-sm text-[#E0E5F4]">{group.description}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyId}
            className="min-h-[40px] px-3.5 rounded-xl border border-white/15 bg-white/10 hover:bg-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#818CF8]" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? t.copied : t.copyId}
          </button>
          <button
            type="button"
            onClick={onOpenMembers}
            className="min-h-[40px] px-3.5 rounded-xl border border-white/15 bg-white/10 hover:bg-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Users className="w-3.5 h-3.5" />
            {t.members}
          </button>
          <button
            type="button"
            onClick={onAddGroupTransaction}
            className="min-h-[40px] px-4 rounded-xl bg-[#F09A2E] hover:bg-[#D47B1A] text-[#0B0F1E] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" />
            {t.navAddEntry}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EBEEF5] dark:bg-[#18203B] w-fit max-w-full overflow-x-auto">
        {(
          [
            ['my-ledger', isBn ? 'আমার হিসাব' : 'My Private Ledger'],
            ['shared', isBn ? 'গ্রুপ রিপোর্ট (শেয়ার করা)' : 'Shared Report'],
            ['activity', t.activity],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              tab === id
                ? 'bg-[#1B2A59] text-white dark:bg-[#253159] dark:text-[#818CF8]'
                : 'text-[#475372] dark:text-[#93A0C2] hover:text-[#11182E] dark:hover:text-[#EEF0F7]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'my-ledger' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#EBEEF5] dark:divide-[#1C2440]">
            <div className="p-4 sm:p-5">
              <p className="text-xs font-medium text-[#5C6782] dark:text-[#93A0C2]">{t.totalIncome}</p>
              <p className="mt-1 text-xl font-bold font-mono tabular-nums text-[#1B2A59] dark:text-[#818CF8]">
                {formatMoney(myTotals.income, currency)}
              </p>
            </div>
            <div className="p-4 sm:p-5 border-l lg:border-l-0 border-[#EBEEF5] dark:border-[#1C2440]">
              <p className="text-xs font-medium text-[#5C6782] dark:text-[#93A0C2]">{t.totalExpenses}</p>
              <p className="mt-1 text-xl font-bold font-mono tabular-nums text-[#C0264B] dark:text-[#FB7185]">
                {formatMoney(myTotals.expense, currency)}
              </p>
            </div>
            <div className="p-4 sm:p-5">
              <p className="text-xs font-medium text-[#5C6782] dark:text-[#93A0C2]">{t.totalReceived}</p>
              <p className="mt-1 text-xl font-bold font-mono tabular-nums text-[#1B2A59] dark:text-[#818CF8]">
                {formatMoney(myTotals.received, currency)}
              </p>
            </div>
            <div className="p-4 sm:p-5 border-l lg:border-l-0 border-[#EBEEF5] dark:border-[#1C2440]">
              <p className="text-xs font-medium text-[#5C6782] dark:text-[#93A0C2]">{t.totalOutstanding}</p>
              <p className="mt-1 text-xl font-bold font-mono tabular-nums text-[#B45F06] dark:text-[#FBBF24]">
                {formatMoney(myTotals.outstanding, currency)}
              </p>
            </div>
          </div>

          {/* Member's private customers inside this group */}
          <div className="rounded-2xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EBEEF5] dark:border-[#1C2440] flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-[#11182E] dark:text-[#EEF0F7]">
                  {isBn ? 'আমার গ্রুপ ক্রেতা' : 'My Group Customers'}
                </h2>
                <p className="text-xs text-[#5C6782] dark:text-[#93A0C2]">
                  {isBn
                    ? 'অন্য কোনো সদস্য বা অ্যাডমিন এই তালিকা দেখতে পারবেন না।'
                    : 'Strictly private — other members and admins cannot see your customers.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCustomerModal(true)}
                className="min-h-[40px] px-3.5 rounded-xl bg-[#1B2A59] hover:bg-[#142147] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <UserPlus className="w-3.5 h-3.5" />
                {t.addCustomer}
              </button>
            </div>

            {myAccounts.length === 0 ? (
              <p className="px-5 py-8 text-sm text-[#5C6782] dark:text-[#93A0C2] text-center">
                {t.noCustomersDesc}
              </p>
            ) : (
              <div className="divide-y divide-[#EBEEF5] dark:divide-[#1C2440]">
                {myAccounts.map((acc) => (
                  <div key={acc.accountId} className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#F7F8FC] dark:hover:bg-[#18203B] transition-colors">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-[#EEF0F7] dark:bg-[#1A2342] text-[#1B2A59] dark:text-[#818CF8] font-display font-bold text-sm flex items-center justify-center shrink-0">
                        {(acc.customerName.trim()[0] || '?').toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#11182E] dark:text-[#EEF0F7] truncate">
                          {acc.customerName}
                        </p>
                        <p className="text-xs text-[#5C6782] dark:text-[#93A0C2]">{acc.phone || '—'}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDeleteAccTarget(acc)}
                      aria-label={t.delete}
                      className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-[#C0264B] hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Member's own group transactions */}
          <div className="rounded-2xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EBEEF5] dark:border-[#1C2440]">
              <h2 className="font-display text-base font-bold text-[#11182E] dark:text-[#EEF0F7]">
                {isBn ? 'আমার লেনদেন' : 'My Group Entries'}
              </h2>
            </div>
            {myTransactions.length === 0 ? (
              <p className="px-5 py-8 text-sm text-[#5C6782] dark:text-[#93A0C2] text-center">
                {t.noTransactionsDesc}
              </p>
            ) : (
              <div className="divide-y divide-[#EBEEF5] dark:divide-[#1C2440]">
                {myTransactions.map((tx) => (
                  <div key={tx.transactionId} className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[#F7F8FC] dark:hover:bg-[#18203B] transition-colors">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#11182E] dark:text-[#EEF0F7] truncate">
                        {accountMap.get(tx.accountId) || tx.customerName || 'Account'}
                      </p>
                      <p className="text-xs text-[#5C6782] dark:text-[#93A0C2] truncate">
                        {getTypeLabel(tx.type, lang)} · {formatDateLabel(tx.transactionDate, lang)}
                        {tx.sharedWithGroup
                          ? isBn
                            ? ' · গ্রুপে শেয়ার করা'
                            : ' · Shared'
                          : isBn
                            ? ' · ব্যক্তিগত'
                            : ' · Private'}
                        {tx.description ? ` · ${tx.description}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <p className={`text-sm font-bold font-mono tabular-nums ${getTypeTextClass(tx.type)}`}>
                        {getTypeSign(tx.type)}
                        {formatMoney(tx.amount, currency)}
                      </p>
                      <button
                        type="button"
                        onClick={() => onEditGroupTransaction(tx)}
                        className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-[#5C6782] hover:bg-[#EBEEF5] dark:hover:bg-[#222B4A] cursor-pointer"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTxTarget(tx)}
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
        </div>
      )}

      {tab === 'shared' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#EBEEF5] dark:divide-[#1C2440]">
            <div className="p-4 sm:p-5">
              <p className="text-xs font-medium text-[#5C6782] dark:text-[#93A0C2]">{t.totalIncome}</p>
              <p className="mt-1 text-xl font-bold font-mono tabular-nums text-[#1B2A59] dark:text-[#818CF8]">
                {formatMoney(sharedTotals.income, currency)}
              </p>
            </div>
            <div className="p-4 sm:p-5 border-l lg:border-l-0 border-[#EBEEF5] dark:border-[#1C2440]">
              <p className="text-xs font-medium text-[#5C6782] dark:text-[#93A0C2]">{t.totalExpenses}</p>
              <p className="mt-1 text-xl font-bold font-mono tabular-nums text-[#C0264B] dark:text-[#FB7185]">
                {formatMoney(sharedTotals.expense, currency)}
              </p>
            </div>
            <div className="p-4 sm:p-5">
              <p className="text-xs font-medium text-[#5C6782] dark:text-[#93A0C2]">{t.totalReceived}</p>
              <p className="mt-1 text-xl font-bold font-mono tabular-nums text-[#1B2A59] dark:text-[#818CF8]">
                {formatMoney(sharedTotals.received, currency)}
              </p>
            </div>
            <div className="p-4 sm:p-5 border-l lg:border-l-0 border-[#EBEEF5] dark:border-[#1C2440]">
              <p className="text-xs font-medium text-[#5C6782] dark:text-[#93A0C2]">{t.totalOutstanding}</p>
              <p className="mt-1 text-xl font-bold font-mono tabular-nums text-[#B45F06] dark:text-[#FBBF24]">
                {formatMoney(sharedTotals.outstanding, currency)}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EBEEF5] dark:border-[#1C2440]">
              <h2 className="font-display text-base font-bold text-[#11182E] dark:text-[#EEF0F7]">
                {isBn ? 'শেয়ারকৃত লেনদেন' : 'Explicitly Shared Group Entries'}
              </h2>
              <p className="text-xs text-[#5C6782] dark:text-[#93A0C2]">
                {isBn
                  ? 'শুধুমাত্র যে এন্ট্রিগুলো সদস্যরা শেয়ার করেছেন সেগুলোই এখানে দেখা যায়।'
                  : 'Only transactions members explicitly opted to share appear in this report.'}
              </p>
            </div>
            {sharedTransactions.length === 0 ? (
              <p className="px-5 py-10 text-sm text-[#5C6782] dark:text-[#93A0C2] text-center">
                {isBn ? 'এখনো কোনো এন্ট্রি শেয়ার করা হয়নি।' : 'No entries have been shared with this group yet.'}
              </p>
            ) : (
              <div className="divide-y divide-[#EBEEF5] dark:divide-[#1C2440]">
                {sharedTransactions.map((tx) => (
                  <div key={tx.transactionId} className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[#F7F8FC] dark:hover:bg-[#18203B] transition-colors">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#11182E] dark:text-[#EEF0F7] truncate">
                        {tx.ownerName || 'Member'} · {getTypeLabel(tx.type, lang)}
                      </p>
                      <p className="text-xs text-[#5C6782] dark:text-[#93A0C2] truncate">
                        {formatDateLabel(tx.transactionDate, lang)}
                        {tx.description ? ` · ${tx.description}` : ''}
                      </p>
                    </div>
                    <p className={`text-sm font-bold font-mono tabular-nums shrink-0 ${getTypeTextClass(tx.type)}`}>
                      {getTypeSign(tx.type)}
                      {formatMoney(tx.amount, currency)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'activity' && (
        <div className="rounded-2xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] divide-y divide-[#EBEEF5] dark:divide-[#1C2440] overflow-hidden">
          {activity.length === 0 ? (
            <p className="px-5 py-10 text-sm text-[#5C6782] dark:text-[#93A0C2] text-center">
              {isBn ? 'কোনো অ্যাক্টিভিটি পাওয়া যায়নি।' : 'No group activity recorded yet.'}
            </p>
          ) : (
            activity.map((item) => (
              <div key={item.activityId} className="px-5 py-3.5">
                <p className="text-sm text-[#11182E] dark:text-[#EEF0F7]">{item.summary}</p>
                <p className="mt-0.5 text-xs text-[#5C6782] dark:text-[#93A0C2]">
                  {item.actorName} · {new Date(item.createdAt).toLocaleString()}
                </p>
              </div>
            ))
          )}
        </div>
      )}

      {/* Add Group Customer Modal */}
      {customerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-bold text-[#11182E] dark:text-[#EEF0F7]">
                {t.addCustomer}
              </h2>
              <button
                type="button"
                onClick={() => setCustomerModal(false)}
                className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-[#5C6782] hover:bg-[#EEF0F7] dark:hover:bg-[#18203B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveCustomer} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#5C6782] dark:text-[#93A0C2] mb-1.5">
                  {t.customerName} *
                </label>
                <input
                  type="text"
                  required
                  value={custName}
                  onChange={(e) => setCustName(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#DFE3EE] dark:border-[#222B4A] bg-transparent text-sm text-[#11182E] dark:text-[#EEF0F7] focus:outline-none focus:border-[#1B2A59]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C6782] dark:text-[#93A0C2] mb-1.5">
                  {t.phone}
                </label>
                <input
                  type="tel"
                  value={custPhone}
                  onChange={(e) => setCustPhone(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#DFE3EE] dark:border-[#222B4A] bg-transparent text-sm text-[#11182E] dark:text-[#EEF0F7] focus:outline-none focus:border-[#1B2A59]"
                />
              </div>
              <div className="flex justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setCustomerModal(false)}
                  className="min-h-[42px] px-4 rounded-xl border border-[#DFE3EE] dark:border-[#222B4A] text-sm font-medium text-[#11182E] dark:text-[#EEF0F7] cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="min-h-[42px] px-5 rounded-xl bg-[#1B2A59] hover:bg-[#142147] text-white text-sm font-semibold cursor-pointer"
                >
                  {t.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTxTarget)}
        title={t.delete}
        message={t.confirmDelete}
        confirmLabel={t.confirmDeleteAction}
        cancelLabel={t.cancel}
        onCancel={() => setDeleteTxTarget(null)}
        onConfirm={async () => {
          if (!deleteTxTarget) return;
          await onDeleteGroupTransaction(deleteTxTarget);
          setDeleteTxTarget(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteAccTarget)}
        title={t.deleteCustomer}
        message={`${t.confirmDelete} (${deleteAccTarget?.customerName || ''})`}
        confirmLabel={t.confirmDeleteAction}
        cancelLabel={t.cancel}
        onCancel={() => setDeleteAccTarget(null)}
        onConfirm={async () => {
          if (!deleteAccTarget) return;
          await onDeleteGroupCustomer(deleteAccTarget.accountId);
          setDeleteAccTarget(null);
        }}
      />
    </div>
  );
}
