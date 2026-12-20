import React, { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import type {
  AccountingTransaction,
  CurrencyCode,
  LanguageCode,
  TransactionType,
} from '../types';
import { currencySymbol, getTypeLabel, todayDateString } from '../lib/accounting';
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

  // Auto-calculate amount when both quantity and rate are filled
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

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onCancel}
          aria-label="Back"
          className="min-w-[44px] min-h-[44px] rounded-xl border border-[#D4DFD9] dark:border-[#243B31] bg-white dark:bg-[#101C17] flex items-center justify-center text-[#111D18] dark:text-[#ECF3EF] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-[#111D18] dark:text-[#ECF3EF]">
            {editingTx
              ? isBn
                ? 'লেনদেন সম্পাদনা'
                : 'Edit Transaction'
              : isBn
                ? 'নতুন লেনদেন যোগ করুন'
                : 'Add Transaction'}
          </h1>
          <p className="text-xs text-[#546A5F] dark:text-[#92A89C]">
            {mode === 'group' && groupName
              ? `${isBn ? 'গ্রুপ খাতা' : 'Group ledger'} · ${groupName}`
              : isBn
                ? 'ব্যক্তিগত খাতা (সম্পূর্ণ গোপন)'
                : 'Personal ledger (private)'}
          </p>
        </div>
      </div>

      {accounts.length === 0 ? (
        <div className="rounded-2xl border border-[#E0E8E3] dark:border-[#1C2F27] bg-white dark:bg-[#101C17] p-8 text-center">
          <p className="text-base font-semibold text-[#111D18] dark:text-[#ECF3EF]">
            {t.noCustomersTitle}
          </p>
          <p className="mt-2 text-sm text-[#546A5F] dark:text-[#92A89C]">
            {isBn
              ? 'লেনদেন যোগ করার আগে অন্তত একটি ক্রেতা বা অ্যাকাউন্ট তৈরি করুন।'
              : 'Create a customer account first before logging a transaction.'}
          </p>
          <button
            type="button"
            onClick={onGoAddCustomer}
            className="mt-5 min-h-[44px] px-5 rounded-xl bg-[#0B5E42] hover:bg-[#084732] text-white text-sm font-semibold cursor-pointer"
          >
            {t.addCustomer}
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[#E0E8E3] dark:border-[#1C2F27] bg-white dark:bg-[#101C17] p-6 space-y-5"
        >
          {/* Transaction Type Segmented Control */}
          <div>
            <label className="block text-xs font-medium text-[#4F6359] dark:text-[#9BB0A5] mb-2">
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
                    className={`min-h-[44px] px-3 rounded-xl text-sm font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'border-[#0B5E42] bg-[#0B5E42] text-white'
                        : 'border-[#D4DFD9] dark:border-[#243B31] text-[#263830] dark:text-[#CBDCD3] hover:bg-[#F2F6F4] dark:hover:bg-[#162720]'
                    }`}
                  >
                    {getTypeLabel(item, lang)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Account Picker */}
          <div>
            <label className="block text-xs font-medium text-[#4F6359] dark:text-[#9BB0A5] mb-1.5">
              {t.customerName} *
            </label>
            <select
              value={accountId}
              disabled={Boolean(editingTx)}
              onChange={(e) => handleAccountChange(e.target.value)}
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#D4DFD9] dark:border-[#243B31] bg-white dark:bg-[#101C17] text-sm text-[#111D18] dark:text-[#ECF3EF] focus:outline-none focus:border-[#0B5E42] disabled:opacity-70"
            >
              {accounts.map((acc) => (
                <option key={acc.accountId} value={acc.accountId}>
                  {acc.customerName}
                </option>
              ))}
            </select>
          </div>

          {/* Optional Milk Calculator */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4F6359] dark:text-[#9BB0A5] mb-1.5">
                {t.quantityLiters}
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={quantityLiters}
                onChange={(e) => setQuantityLiters(e.target.value)}
                placeholder="0.0"
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#D4DFD9] dark:border-[#243B31] bg-transparent text-sm font-mono text-[#111D18] dark:text-[#ECF3EF] focus:outline-none focus:border-[#0B5E42]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4F6359] dark:text-[#9BB0A5] mb-1.5">
                {t.ratePerLiter} ({currencySymbol(currency)})
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={ratePerLiter}
                onChange={(e) => setRatePerLiter(e.target.value)}
                placeholder="80"
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#D4DFD9] dark:border-[#243B31] bg-transparent text-sm font-mono text-[#111D18] dark:text-[#ECF3EF] focus:outline-none focus:border-[#0B5E42]"
              />
            </div>
          </div>

          {/* Amount & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4F6359] dark:text-[#9BB0A5] mb-1.5">
                {t.amount} ({currencySymbol(currency)}) *
              </label>
              <input
                type="number"
                step="any"
                min="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#D4DFD9] dark:border-[#243B31] bg-transparent text-base font-bold font-mono text-[#111D18] dark:text-[#ECF3EF] focus:outline-none focus:border-[#0B5E42]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4F6359] dark:text-[#9BB0A5] mb-1.5">
                {t.date} *
              </label>
              <input
                type="date"
                required
                value={transactionDate}
                onChange={(e) => setTransactionDate(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#D4DFD9] dark:border-[#243B31] bg-white dark:bg-[#101C17] text-sm text-[#111D18] dark:text-[#ECF3EF] focus:outline-none focus:border-[#0B5E42]"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-medium text-[#4F6359] dark:text-[#9BB0A5] mb-1.5">
              {t.description}
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={isBn ? 'সকালের দুধ / নগদ পরিশোধ...' : 'Morning milk delivery / cash settlement...'}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4DFD9] dark:border-[#243B31] bg-transparent text-sm text-[#111D18] dark:text-[#ECF3EF] focus:outline-none focus:border-[#0B5E42]"
            />
          </div>

          {/* Explicit Group Share Toggle */}
          {mode === 'group' && (
            <label className="flex items-start gap-3 p-3.5 rounded-xl border border-[#D4DFD9] dark:border-[#243B31] cursor-pointer">
              <input
                type="checkbox"
                checked={sharedWithGroup}
                onChange={(e) => setSharedWithGroup(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#0B5E42]"
              />
              <div>
                <p className="text-sm font-medium text-[#111D18] dark:text-[#ECF3EF]">
                  {t.shareWithGroup}
                </p>
                <p className="text-xs text-[#5E7368] dark:text-[#869E92]">
                  {isBn
                    ? 'বন্ধ রাখলে এই এন্ট্রিটি শুধুমাত্র আপনি দেখতে পারবেন।'
                    : 'When unchecked, this entry remains strictly private to you.'}
                </p>
              </div>
            </label>
          )}

          {error && <p className="text-sm text-[#B42318] dark:text-[#F87171]">{error}</p>}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="min-h-[44px] px-5 rounded-xl border border-[#D4DFD9] dark:border-[#243B31] text-sm font-medium text-[#111D18] dark:text-[#ECF3EF] cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[44px] px-6 rounded-xl bg-[#0B5E42] hover:bg-[#084732] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {busy ? '...' : t.save}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
