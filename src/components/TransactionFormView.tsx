import React, { useEffect, useState } from 'react';
import { ArrowLeft, Calculator } from 'lucide-react';
import type {
  AccountingTransaction,
  CurrencyCode,
  LanguageCode,
  TransactionType,
} from '../types';
import { currencySymbol, formatMoney, getTypeLabel, todayDateString } from '../lib/accounting';
import { getStrings } from '../lib/i18n';

interface AccountOption {
  accountId: string;
  customerName: string;
  defaultRate?: number;
}

interface TransactionFormViewProps {
  lang: LanguageCode;
  currency: CurrencyCode;
  mode: 'personal' | 'group';
  groupName?: string;
  accounts: AccountOption[];
  initialAccountId?: string;
  editingTx?: AccountingTransaction | null;
  onCancel: () => void;
  onGoAddCustomer: () => void;
  onSave: (data: {
    transactionId?: string;
    accountId: string;
    type: TransactionType;
    amount: number;
    quantityLiters?: number;
    ratePerLiter?: number;
    description: string;
    transactionDate: string;
    sharedWithGroup?: boolean;
  }) => Promise<void>;
}

const TYPES: TransactionType[] = ['income', 'received', 'expense', 'outstanding'];

function activeTypeClasses(item: TransactionType): string {
  switch (item) {
    case 'income':
      return 'bg-[#0A4D3C] border-[#0A4D3C] text-white dark:bg-[#145C46] dark:border-[#1D7A5E]';
    case 'received':
      return 'bg-[#0E6A52] border-[#0E6A52] text-white dark:bg-[#176E56] dark:border-[#249172]';
    case 'expense':
      return 'bg-[#B42318] border-[#B42318] text-white dark:bg-[#991B1B] dark:border-[#DC2626]';
    case 'outstanding':
      return 'bg-[#A15E07] border-[#A15E07] text-white dark:bg-[#925406] dark:border-[#D99126]';
  }
}

export function TransactionFormView({
  lang,
  currency,
  mode,
  groupName,
  accounts,
  initialAccountId,
  editingTx,
  onCancel,
  onGoAddCustomer,
  onSave,
}: TransactionFormViewProps) {
  const t = getStrings(lang);
  const isBn = lang === 'bn';

  const [accountId, setAccountId] = useState(
    editingTx?.accountId || initialAccountId || accounts[0]?.accountId || ''
  );
  const [type, setType] = useState<TransactionType>(editingTx?.type || 'income');
  const [quantityLiters, setQuantityLiters] = useState(
    editingTx?.quantityLiters ? String(editingTx.quantityLiters) : ''
  );
  const [ratePerLiter, setRatePerLiter] = useState(
    editingTx?.ratePerLiter
      ? String(editingTx.ratePerLiter)
      : (() => {
          const found = accounts.find((a) => a.accountId === (editingTx?.accountId || initialAccountId));
          return found?.defaultRate ? String(found.defaultRate) : '';
        })()
  );
  const [amount, setAmount] = useState(editingTx?.amount ? String(editingTx.amount) : '');
  const [transactionDate, setTransactionDate] = useState(
    editingTx?.transactionDate || todayDateString()
  );
  const [description, setDescription] = useState(editingTx?.description || '');
  const [sharedWithGroup, setSharedWithGroup] = useState(Boolean(editingTx?.sharedWithGroup));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const q = Number(quantityLiters);
    const r = Number(ratePerLiter);
    if (quantityLiters.trim() && ratePerLiter.trim() && Number.isFinite(q) && Number.isFinite(r) && q > 0 && r > 0) {
      setAmount(String(Math.round(q * r * 100) / 100));
    }
  }, [quantityLiters, ratePerLiter]);

  const handleAccountChange = (newId: string) => {
    setAccountId(newId);
    const found = accounts.find((a) => a.accountId === newId);
    if (found?.defaultRate && !ratePerLiter.trim()) {
      setRatePerLiter(String(found.defaultRate));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountId) {
      setError(isBn ? 'অনুগ্রহ করে একজন ক্রেতা নির্বাচন করুন।' : 'Please select a customer account.');
      return;
    }
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setError(isBn ? 'শূন্যের চেয়ে বড় সঠিক টাকার পরিমাণ দিন।' : 'Enter a valid amount greater than zero.');
      return;
    }
    const qty = quantityLiters.trim() ? Number(quantityLiters) : undefined;
    const rate = ratePerLiter.trim() ? Number(ratePerLiter) : undefined;

    setBusy(true);
    setError(null);
    try {
      await onSave({
        transactionId: editingTx?.transactionId,
        accountId,
        type,
        amount: Math.round(amt * 100) / 100,
        quantityLiters: qty && Number.isFinite(qty) && qty > 0 ? qty : undefined,
        ratePerLiter: rate && Number.isFinite(rate) && rate > 0 ? rate : undefined,
        description: description.trim(),
        transactionDate: transactionDate || todayDateString(),
        sharedWithGroup: mode === 'group' ? sharedWithGroup : undefined,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save transaction.');
    } finally {
      setBusy(false);
    }
  };

  const qtyNum = Number(quantityLiters);
  const rateNum = Number(ratePerLiter);
  const hasCalc = Number.isFinite(qtyNum) && Number.isFinite(rateNum) && qtyNum > 0 && rateNum > 0;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3.5">
        <button
          type="button"
          onClick={onCancel}
          aria-label="Back"
          className="min-w-[44px] min-h-[44px] rounded-xl border border-[#DCE3DF] dark:border-[#1B2D26] bg-white dark:bg-[#0E1A15] flex items-center justify-center text-[#0E1B16] dark:text-[#EDF4F0] hover:bg-[#EDF4F0] dark:hover:bg-[#14261E] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0E1B16] dark:text-[#EDF4F0]">
            {editingTx
              ? isBn
                ? 'লেনদেন সম্পাদনা'
                : 'Edit Transaction'
              : isBn
                ? 'নতুন লেনদেন যোগ করুন'
                : 'Add Transaction'}
          </h1>
          <p className="text-xs text-[#5A7065] dark:text-[#8CA397]">
            {mode === 'group' && groupName
              ? `${isBn ? 'গ্রুপ খাতা' : 'Group ledger'} · ${groupName}`
              : isBn
                ? 'ব্যক্তিগত খাতা (সম্পূর্ণ গোপন)'
                : 'Personal ledger · Private'}
          </p>
        </div>
      </div>

      {accounts.length === 0 ? (
        <div className="rounded-2xl border border-[#DCE3DF] dark:border-[#1B2D26] bg-white dark:bg-[#0E1A15] p-8 text-center">
          <p className="font-display text-lg font-semibold text-[#0E1B16] dark:text-[#EDF4F0]">
            {t.noCustomersTitle}
          </p>
          <p className="mt-2 text-sm text-[#5A7065] dark:text-[#8CA397]">
            {isBn
              ? 'লেনদেন যোগ করার আগে অন্তত একটি ক্রেতা বা অ্যাকাউন্ট তৈরি করুন।'
              : 'Create a customer account first before logging a transaction.'}
          </p>
          <button
            type="button"
            onClick={onGoAddCustomer}
            className="mt-5 min-h-[44px] px-5 rounded-xl bg-[#0A4D3C] hover:bg-[#073A2D] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            {t.addCustomer}
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[#DCE3DF] dark:border-[#1B2D26] bg-white dark:bg-[#0E1A15] overflow-hidden"
        >
          <div className="p-5 sm:p-6 space-y-5">
            {/* Transaction Type Segmented Control */}
            <div>
              <label className="block text-xs font-medium text-[#5A7065] dark:text-[#8CA397] mb-2">
                {t.type}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {TYPES.map((item) => {
                  const active = type === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setType(item)}
                      className={`min-h-[44px] px-3 rounded-xl text-sm font-semibold border transition-colors cursor-pointer ${
                        active
                          ? activeTypeClasses(item)
                          : 'border-[#DCE3DF] dark:border-[#1B2D26] bg-[#F4F6F5]/60 dark:bg-[#08100D]/50 text-[#263830] dark:text-[#CBDCD3] hover:bg-[#EDF4F0] dark:hover:bg-[#14261E]'
                      }`}
                    >
                      {getTypeLabel(item, lang)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Amount Highlight Input */}
            <div className="rounded-2xl border border-[#DCE3DF] dark:border-[#1B2D26] bg-[#F4F6F5]/80 dark:bg-[#08100D] p-4 sm:p-5">
              <label className="block text-xs font-medium text-[#5A7065] dark:text-[#8CA397] mb-1">
                {t.amount} ({currencySymbol(currency)}) *
              </label>
              <div className="flex items-baseline gap-2">
                <span className="font-display text-2xl font-bold text-[#0A4D3C] dark:text-[#34D399]">
                  {currencySymbol(currency)}
                </span>
                <input
                  type="number"
                  step="any"
                  min="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0"
                  className="w-full bg-transparent text-3xl font-bold font-mono tabular-nums text-[#0E1B16] dark:text-[#EDF4F0] placeholder:text-[#9CB0A5] dark:placeholder:text-[#3A5247] focus:outline-none"
                />
              </div>
              {hasCalc && (
                <p className="mt-2 text-xs text-[#5A7065] dark:text-[#8CA397] font-mono tabular-nums">
                  {qtyNum} L × {formatMoney(rateNum, currency)} = {formatMoney(Math.round(qtyNum * rateNum * 100) / 100, currency)}
                </p>
              )}
            </div>

            {/* Account Picker & Date */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#5A7065] dark:text-[#8CA397] mb-1.5">
                  {t.customerName} *
                </label>
                <select
                  value={accountId}
                  disabled={Boolean(editingTx)}
                  onChange={(e) => handleAccountChange(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#DCE3DF] dark:border-[#1B2D26] bg-white dark:bg-[#0E1A15] text-sm text-[#0E1B16] dark:text-[#EDF4F0] focus:outline-none focus:border-[#0A4D3C] disabled:opacity-70"
                >
                  {accounts.map((acc) => (
                    <option key={acc.accountId} value={acc.accountId}>
                      {acc.customerName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5A7065] dark:text-[#8CA397] mb-1.5">
                  {t.date} *
                </label>
                <input
                  type="date"
                  required
                  value={transactionDate}
                  onChange={(e) => setTransactionDate(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#DCE3DF] dark:border-[#1B2D26] bg-white dark:bg-[#0E1A15] text-sm text-[#0E1B16] dark:text-[#EDF4F0] focus:outline-none focus:border-[#0A4D3C]"
                />
              </div>
            </div>

            {/* Optional Milk Calculator Strip */}
            <div className="rounded-xl border border-[#E6ECE9] dark:border-[#182922] p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0A4D3C] dark:text-[#34D399]">
                <Calculator className="w-3.5 h-3.5" />
                <span>{isBn ? 'দুধের হিসাব (ঐচ্ছিক)' : 'Milk Calculator (Optional)'}</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#5A7065] dark:text-[#8CA397] mb-1.5">
                    {t.quantityLiters}
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={quantityLiters}
                    onChange={(e) => setQuantityLiters(e.target.value)}
                    placeholder="0.0"
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#DCE3DF] dark:border-[#1B2D26] bg-transparent text-sm font-mono tabular-nums text-[#0E1B16] dark:text-[#EDF4F0] focus:outline-none focus:border-[#0A4D3C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A7065] dark:text-[#8CA397] mb-1.5">
                    {t.ratePerLiter} ({currencySymbol(currency)})
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={ratePerLiter}
                    onChange={(e) => setRatePerLiter(e.target.value)}
                    placeholder="80"
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#DCE3DF] dark:border-[#1B2D26] bg-transparent text-sm font-mono tabular-nums text-[#0E1B16] dark:text-[#EDF4F0] focus:outline-none focus:border-[#0A4D3C]"
                  />
                </div>
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-medium text-[#5A7065] dark:text-[#8CA397] mb-1.5">
                {t.description}
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={isBn ? 'সকালের দুধ / নগদ পরিশোধ...' : 'Morning milk delivery / cash settlement...'}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE3DF] dark:border-[#1B2D26] bg-transparent text-sm text-[#0E1B16] dark:text-[#EDF4F0] focus:outline-none focus:border-[#0A4D3C]"
              />
            </div>

            {/* Explicit Group Share Toggle */}
            {mode === 'group' && (
              <label className="flex items-start gap-3 p-4 rounded-xl border border-[#DCE3DF] dark:border-[#1B2D26] bg-[#F4F6F5]/60 dark:bg-[#08100D]/60 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sharedWithGroup}
                  onChange={(e) => setSharedWithGroup(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#0A4D3C]"
                />
                <div>
                  <p className="text-sm font-semibold text-[#0E1B16] dark:text-[#EDF4F0]">
                    {t.shareWithGroup}
                  </p>
                  <p className="text-xs text-[#5A7065] dark:text-[#8CA397] mt-0.5">
                    {isBn
                      ? 'বন্ধ রাখলে এই এন্ট্রিটি শুধুমাত্র আপনি দেখতে পারবেন।'
                      : 'When unchecked, this entry remains strictly private to you.'}
                  </p>
                </div>
              </label>
            )}

            {error && <p className="text-sm text-[#B42318] dark:text-[#F87171]">{error}</p>}
          </div>

          <div className="px-5 sm:px-6 py-4 border-t border-[#E6ECE9] dark:border-[#182922] bg-[#F8FAF9] dark:bg-[#0B1511] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="min-h-[44px] px-5 rounded-xl border border-[#DCE3DF] dark:border-[#1B2D26] bg-white dark:bg-[#0E1A15] text-sm font-medium text-[#0E1B16] dark:text-[#EDF4F0] hover:bg-[#EDF4F0] dark:hover:bg-[#14261E] transition-colors cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[44px] px-6 rounded-xl bg-[#0A4D3C] hover:bg-[#073A2D] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {busy ? '...' : t.save}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
