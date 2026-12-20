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
      return 'bg-[#1B2A59] border-[#1B2A59] text-white dark:bg-[#1B2A59] dark:border-[#0D7A6E]';
    case 'received':
      return 'bg-[#1B2A59] border-[#1B2A59] text-white dark:bg-[#142147] dark:border-[#0D7A6E]';
    case 'expense':
      return 'bg-[#C0264B] border-[#C0264B] text-white dark:bg-[#991B1B] dark:border-[#DC2626]';
    case 'outstanding':
      return 'bg-[#B45F06] border-[#B45F06] text-white dark:bg-[#9A4F04] dark:border-[#F09A2E]';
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
          className="min-w-[44px] min-h-[44px] rounded-xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] flex items-center justify-center text-[#11182E] dark:text-[#EEF0F7] hover:bg-[#EEF0F7] dark:hover:bg-[#18203B] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#11182E] dark:text-[#EEF0F7]">
            {editingTx
              ? isBn
                ? 'লেনদেন সম্পাদনা'
                : 'Edit Transaction'
              : isBn
                ? 'নতুন লেনদেন যোগ করুন'
                : 'Add Transaction'}
          </h1>
          <p className="text-xs text-[#5C6782] dark:text-[#93A0C2]">
            {mode === 'group' && groupName
              ? `${isBn ? 'গ্রুপ খাতা' : 'Group ledger'} · ${groupName}`
              : isBn
                ? 'ব্যক্তিগত খাতা (সম্পূর্ণ গোপন)'
                : 'Personal ledger · Private'}
          </p>
        </div>
      </div>

      {accounts.length === 0 ? (
        <div className="rounded-2xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] p-8 text-center">
          <p className="font-display text-lg font-semibold text-[#11182E] dark:text-[#EEF0F7]">
            {t.noCustomersTitle}
          </p>
          <p className="mt-2 text-sm text-[#5C6782] dark:text-[#93A0C2]">
            {isBn
              ? 'লেনদেন যোগ করার আগে অন্তত একটি ক্রেতা বা অ্যাকাউন্ট তৈরি করুন।'
              : 'Create a customer account first before logging a transaction.'}
          </p>
          <button
            type="button"
            onClick={onGoAddCustomer}
            className="mt-5 min-h-[44px] px-5 rounded-xl bg-[#1B2A59] hover:bg-[#142147] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            {t.addCustomer}
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] overflow-hidden"
        >
          <div className="p-5 sm:p-6 space-y-5">
            {/* Transaction Type Segmented Control */}
            <div>
              <label className="block text-xs font-medium text-[#5C6782] dark:text-[#93A0C2] mb-2">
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
                          : 'border-[#DFE3EE] dark:border-[#222B4A] bg-[#F5F6FA]/60 dark:bg-[#0B0F1E]/50 text-[#26314E] dark:text-[#CBD4EC] hover:bg-[#EEF0F7] dark:hover:bg-[#18203B]'
                      }`}
                    >
                      {getTypeLabel(item, lang)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Amount Highlight Input */}
            <div className="rounded-2xl border border-[#DFE3EE] dark:border-[#222B4A] bg-[#F5F6FA]/80 dark:bg-[#0B0F1E] p-4 sm:p-5">
              <label className="block text-xs font-medium text-[#5C6782] dark:text-[#93A0C2] mb-1">
                {t.amount} ({currencySymbol(currency)}) *
              </label>
              <div className="flex items-baseline gap-2">
                <span className="font-display text-2xl font-bold text-[#1B2A59] dark:text-[#818CF8]">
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
                  className="w-full bg-transparent text-3xl font-bold font-mono tabular-nums text-[#11182E] dark:text-[#EEF0F7] placeholder:text-[#93A0C2] dark:placeholder:text-[#3A4563] focus:outline-none"
                />
              </div>
              {hasCalc && (
                <p className="mt-2 text-xs text-[#5C6782] dark:text-[#93A0C2] font-mono tabular-nums">
                  {qtyNum} L × {formatMoney(rateNum, currency)} = {formatMoney(Math.round(qtyNum * rateNum * 100) / 100, currency)}
                </p>
              )}
            </div>

            {/* Account Picker & Date */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#5C6782] dark:text-[#93A0C2] mb-1.5">
                  {t.customerName} *
                </label>
                <select
                  value={accountId}
                  disabled={Boolean(editingTx)}
                  onChange={(e) => handleAccountChange(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] text-sm text-[#11182E] dark:text-[#EEF0F7] focus:outline-none focus:border-[#1B2A59] disabled:opacity-70"
                >
                  {accounts.map((acc) => (
                    <option key={acc.accountId} value={acc.accountId}>
                      {acc.customerName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C6782] dark:text-[#93A0C2] mb-1.5">
                  {t.date} *
                </label>
                <input
                  type="date"
                  required
                  value={transactionDate}
                  onChange={(e) => setTransactionDate(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] text-sm text-[#11182E] dark:text-[#EEF0F7] focus:outline-none focus:border-[#1B2A59]"
                />
              </div>
            </div>

            {/* Optional Milk Calculator Strip */}
            <div className="rounded-xl border border-[#EBEEF5] dark:border-[#1C2440] p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#1B2A59] dark:text-[#818CF8]">
                <Calculator className="w-3.5 h-3.5" />
                <span>{isBn ? 'দুধের হিসাব (ঐচ্ছিক)' : 'Milk Calculator (Optional)'}</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#5C6782] dark:text-[#93A0C2] mb-1.5">
                    {t.quantityLiters}
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={quantityLiters}
                    onChange={(e) => setQuantityLiters(e.target.value)}
                    placeholder="0.0"
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#DFE3EE] dark:border-[#222B4A] bg-transparent text-sm font-mono tabular-nums text-[#11182E] dark:text-[#EEF0F7] focus:outline-none focus:border-[#1B2A59]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5C6782] dark:text-[#93A0C2] mb-1.5">
                    {t.ratePerLiter} ({currencySymbol(currency)})
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={ratePerLiter}
                    onChange={(e) => setRatePerLiter(e.target.value)}
                    placeholder="80"
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#DFE3EE] dark:border-[#222B4A] bg-transparent text-sm font-mono tabular-nums text-[#11182E] dark:text-[#EEF0F7] focus:outline-none focus:border-[#1B2A59]"
                  />
                </div>
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-medium text-[#5C6782] dark:text-[#93A0C2] mb-1.5">
                {t.description}
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={isBn ? 'সকালের দুধ / নগদ পরিশোধ...' : 'Morning milk delivery / cash settlement...'}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFE3EE] dark:border-[#222B4A] bg-transparent text-sm text-[#11182E] dark:text-[#EEF0F7] focus:outline-none focus:border-[#1B2A59]"
              />
            </div>

            {/* Explicit Group Share Toggle */}
            {mode === 'group' && (
              <label className="flex items-start gap-3 p-4 rounded-xl border border-[#DFE3EE] dark:border-[#222B4A] bg-[#F5F6FA]/60 dark:bg-[#0B0F1E]/60 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sharedWithGroup}
                  onChange={(e) => setSharedWithGroup(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#1B2A59]"
                />
                <div>
                  <p className="text-sm font-semibold text-[#11182E] dark:text-[#EEF0F7]">
                    {t.shareWithGroup}
                  </p>
                  <p className="text-xs text-[#5C6782] dark:text-[#93A0C2] mt-0.5">
                    {isBn
                      ? 'বন্ধ রাখলে এই এন্ট্রিটি শুধুমাত্র আপনি দেখতে পারবেন।'
                      : 'When unchecked, this entry remains strictly private to you.'}
                  </p>
                </div>
              </label>
            )}

            {error && <p className="text-sm text-[#C0264B] dark:text-[#FB7185]">{error}</p>}
          </div>

          <div className="px-5 sm:px-6 py-4 border-t border-[#EBEEF5] dark:border-[#1C2440] bg-[#F7F8FC] dark:bg-[#0E1326] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="min-h-[44px] px-5 rounded-xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] text-sm font-medium text-[#11182E] dark:text-[#EEF0F7] hover:bg-[#EEF0F7] dark:hover:bg-[#18203B] transition-colors cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[44px] px-6 rounded-xl bg-[#1B2A59] hover:bg-[#142147] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {busy ? '...' : t.save}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
