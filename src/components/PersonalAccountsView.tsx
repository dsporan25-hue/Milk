import React, { useMemo, useState } from 'react';
import { ChevronRight, Edit2, Plus, Search, Trash2, UserPlus, X } from 'lucide-react';
import type { AccountingTransaction, CurrencyCode, LanguageCode, PersonalAccount } from '../types';
import { computeTotals, formatMoney } from '../lib/accounting';
import { getStrings } from '../lib/i18n';
import { ConfirmDialog } from './ConfirmDialog';

interface PersonalAccountsViewProps {
  lang: LanguageCode;
  currency: CurrencyCode;
  accounts: PersonalAccount[];
  transactions: AccountingTransaction[];
  onSaveAccount: (data: {
    accountId?: string;
    customerName: string;
    phone: string;
    address: string;
    note: string;
    defaultRate?: number;
  }) => Promise<void>;
  onDeleteAccount: (accountId: string) => Promise<void>;
  onOpenCustomer: (accountId: string) => void;
}

export function PersonalAccountsView({
  lang,
  currency,
  accounts,
  transactions,
  onSaveAccount,
  onDeleteAccount,
  onOpenCustomer,
}: PersonalAccountsViewProps) {
  const t = getStrings(lang);
  const isBn = lang === 'bn';
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PersonalAccount | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PersonalAccount | null>(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [defaultRate, setDefaultRate] = useState('');

  const txByAccount = useMemo(() => {
    const map = new Map<string, AccountingTransaction[]>();
    for (const tx of transactions) {
      const list = map.get(tx.accountId) || [];
      list.push(tx);
      map.set(tx.accountId, list);
    }
    return map;
  }, [transactions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return accounts;
    return accounts.filter(
      (a) =>
        a.customerName.toLowerCase().includes(q) ||
        a.phone.toLowerCase().includes(q)
    );
  }, [accounts, search]);

  const openAdd = () => {
    setEditing(null);
    setCustomerName('');
    setPhone('');
    setNote('');
    setDefaultRate('');
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (acc: PersonalAccount) => {
    setEditing(acc);
    setCustomerName(acc.customerName);
    setPhone(acc.phone);
    setNote(acc.note);
    setDefaultRate(acc.defaultRate ? String(acc.defaultRate) : '');
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      setFormError(isBn ? 'ক্রেতার নাম আবশ্যক।' : 'Customer name is required.');
      return;
    }
    const parsedRate = defaultRate.trim() ? Number(defaultRate) : undefined;
    if (parsedRate !== undefined && (!Number.isFinite(parsedRate) || parsedRate < 0)) {
      setFormError(isBn ? 'সঠিক লিটার দর দিন।' : 'Enter a valid rate per liter.');
      return;
    }
    setBusy(true);
    setFormError(null);
    try {
      await onSaveAccount({
        accountId: editing?.accountId,
        customerName: customerName.trim(),
        phone: phone.trim(),
        address: editing?.address || '',
        note: note.trim(),
        defaultRate: parsedRate,
      });
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save customer.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#11182E] dark:text-[#EEF0F7]">
            {t.personalAccounting}
          </h1>
          <p className="mt-1 text-sm text-[#5C6782] dark:text-[#93A0C2]">{t.privateNote}</p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="min-h-[44px] px-5 rounded-xl bg-[#1B2A59] hover:bg-[#142147] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          {t.addCustomer}
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="w-4 h-4 text-[#5C6782] dark:text-[#93A0C2] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t.searchCustomers}
          className="w-full min-h-[46px] pl-11 pr-4 rounded-xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] text-sm text-[#11182E] dark:text-[#EEF0F7] placeholder:text-[#7C88A8] focus:outline-none focus:ring-2 focus:ring-[#1B2A59]/20 focus:border-[#1B2A59]"
        />
      </div>

      {/* Customer List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] px-6 py-14 text-center">
          <p className="font-display text-lg font-semibold text-[#11182E] dark:text-[#EEF0F7]">
            {t.noCustomersTitle}
          </p>
          <p className="mt-1.5 text-sm text-[#5C6782] dark:text-[#93A0C2] max-w-md mx-auto">
            {t.noCustomersDesc}
          </p>
          <button
            type="button"
            onClick={openAdd}
            className="mt-5 min-h-[44px] px-5 rounded-xl bg-[#1B2A59] hover:bg-[#142147] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t.addCustomer}
          </button>
        </div>
      ) : (
        <div className="rounded-2xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] divide-y divide-[#EBEEF5] dark:divide-[#1C2440] overflow-hidden">
          {filtered.map((acc) => {
            const accTxs = txByAccount.get(acc.accountId) || [];
            const totals = computeTotals(accTxs);
            const initial = (acc.customerName.trim()[0] || '?').toUpperCase();
            return (
              <div
                key={acc.accountId}
                className="px-5 py-4 flex items-center justify-between gap-4 hover:bg-[#F7F8FC] dark:hover:bg-[#18203B] transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onOpenCustomer(acc.accountId)}
                  className="flex-1 min-w-0 flex items-center gap-3.5 text-left cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#EEF0F7] dark:bg-[#1C2545] text-[#1B2A59] dark:text-[#818CF8] font-display font-bold text-sm flex items-center justify-center shrink-0">
                    {initial}
                  </div>
                  <div className="min-w-0">
                    <p className="text-base font-semibold text-[#11182E] dark:text-[#EEF0F7] truncate">
                      {acc.customerName}
                    </p>
                    <p className="mt-0.5 text-xs text-[#5C6782] dark:text-[#8996B8] truncate">
                      {acc.phone || (isBn ? 'ফোন নম্বর নেই' : 'No phone')}
                      {' · '}
                      {isBn ? `${accTxs.length}টি এন্ট্রি` : `${accTxs.length} entries`}
                      {acc.defaultRate ? ` · ${formatMoney(acc.defaultRate, currency)}/L` : ''}
                      {acc.syncState === 'pending' ? ` · ${t.pending}` : ''}
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right hidden sm:block mr-1">
                    <p className="text-sm font-semibold font-mono tabular-nums text-[#0D7A6E] dark:text-[#818CF8]">
                      {formatMoney(totals.income + totals.received - totals.expense, currency)}
                    </p>
                    {totals.outstanding > 0 && (
                      <p className="text-xs font-mono tabular-nums text-[#B45F06] dark:text-[#FBBF24]">
                        {isBn ? 'বাকি ' : 'Due '}
                        {formatMoney(totals.outstanding, currency)}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => openEdit(acc)}
                    aria-label={t.edit}
                    className="min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-[#55607A] hover:bg-[#E8ECF6] dark:hover:bg-[#222B4A] cursor-pointer"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(acc)}
                    aria-label={t.delete}
                    className="min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-[#C0264B] hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenCustomer(acc.accountId)}
                    aria-label="Open details"
                    className="min-w-[36px] min-h-[40px] rounded-lg flex items-center justify-center text-[#55607A] cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add/Edit Customer Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-display text-lg font-bold text-[#11182E] dark:text-[#EEF0F7]">
                {editing ? t.editCustomer : t.addCustomer}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-[#5C6782] hover:bg-[#EEF0F7] dark:hover:bg-[#18203B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#5C6782] dark:text-[#93A0C2] mb-1.5">
                  {t.customerName} *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder={isBn ? 'যেমন: রহিম ডেইরি' : 'e.g. Rahim Dairy'}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#DFE3EE] dark:border-[#222B4A] bg-transparent text-sm text-[#11182E] dark:text-[#EEF0F7] focus:outline-none focus:border-[#1B2A59]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#5C6782] dark:text-[#93A0C2] mb-1.5">
                    {t.phone}
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#DFE3EE] dark:border-[#222B4A] bg-transparent text-sm text-[#11182E] dark:text-[#EEF0F7] focus:outline-none focus:border-[#1B2A59]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5C6782] dark:text-[#93A0C2] mb-1.5">
                    {t.defaultRate}
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={defaultRate}
                    onChange={(e) => setDefaultRate(e.target.value)}
                    placeholder="80"
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#DFE3EE] dark:border-[#222B4A] bg-transparent text-sm font-mono text-[#11182E] dark:text-[#EEF0F7] focus:outline-none focus:border-[#1B2A59]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C6782] dark:text-[#93A0C2] mb-1.5">
                  {t.note}
                </label>
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFE3EE] dark:border-[#222B4A] bg-transparent text-sm text-[#11182E] dark:text-[#EEF0F7] focus:outline-none focus:border-[#1B2A59]"
                />
              </div>
              {formError && <p className="text-xs text-[#C0264B] dark:text-[#FB7185]">{formError}</p>}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[44px] px-4 rounded-xl border border-[#DFE3EE] dark:border-[#222B4A] text-sm font-medium text-[#11182E] dark:text-[#EEF0F7] cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="min-h-[44px] px-5 rounded-xl bg-[#1B2A59] hover:bg-[#142147] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  {busy ? '...' : t.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={t.deleteCustomer}
        message={`${t.confirmDelete} (${deleteTarget?.customerName || ''})`}
        confirmLabel={t.confirmDeleteAction}
        cancelLabel={t.cancel}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await onDeleteAccount(deleteTarget.accountId);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
