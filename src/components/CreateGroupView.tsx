import React, { useState } from 'react';
import { ArrowLeft, Check, Copy, Lock } from 'lucide-react';
import type { GroupInfo, LanguageCode } from '../types';
import { getStrings } from '../lib/i18n';
import { createGroupSecureApi } from '../lib/groupApi';

interface CreateGroupViewProps {
  lang: LanguageCode;
  defaultAdminName: string;
  onBack: () => void;
  onCreated: (group: GroupInfo) => void;
  onOpenGroup: (group: GroupInfo) => void;
}

export function CreateGroupView({
  lang,
  defaultAdminName,
  onBack,
  onCreated,
  onOpenGroup,
}: CreateGroupViewProps) {
  const t = getStrings(lang);
  const isBn = lang === 'bn';

  const [groupName, setGroupName] = useState('');
  const [description, setDescription] = useState('');
  const [adminName, setAdminName] = useState(defaultAdminName);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdGroup, setCreatedGroup] = useState<GroupInfo | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (groupName.trim().length < 2) {
      setError(isBn ? 'গ্রুপের নাম অন্তত ২ অক্ষরের হতে হবে।' : 'Group name must be at least 2 characters.');
      return;
    }
    if (password.length < 6) {
      setError(isBn ? 'পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।' : 'Group password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError(isBn ? 'পাসওয়ার্ড দুটি মেলেনি।' : 'Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const { group } = await createGroupSecureApi({
        groupName: groupName.trim(),
        description: description.trim(),
        adminName: adminName.trim() || defaultAdminName,
        password,
        confirmPassword,
      });
      setCreatedGroup(group);
      setPassword('');
      setConfirmPassword('');
      onCreated(group);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create group.');
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = () => {
    if (!createdGroup) return;
    navigator.clipboard?.writeText(createdGroup.groupId).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (createdGroup) {
    return (
      <div className="max-w-lg mx-auto rounded-2xl border border-[#E0E8E3] dark:border-[#1C2F27] bg-white dark:bg-[#101C17] p-8 text-center">
        <div className="w-12 h-12 rounded-full bg-[#E8F5EF] dark:bg-[#133326] text-[#0B5E42] dark:text-[#34D399] flex items-center justify-center mx-auto">
          <Check className="w-6 h-6" />
        </div>
        <h1 className="mt-4 text-2xl font-bold text-[#111D18] dark:text-[#ECF3EF]">
          {isBn ? 'গ্রুপ তৈরি সফল হয়েছে' : 'Group Created'}
        </h1>
        <p className="mt-2 text-sm text-[#546A5F] dark:text-[#92A89C]">
          {isBn
            ? 'নতুন সদস্য যোগ করতে এই গ্রুপ আইডি এবং আপনার নির্ধারিত পাসওয়ার্ড শেয়ার করুন।'
            : 'Share this Group ID along with the group password so invited members can join.'}
        </p>

        <div className="mt-6 rounded-xl border border-[#D4DFD9] dark:border-[#243B31] bg-[#F6F9F7] dark:bg-[#09110E] p-4 flex items-center justify-between gap-3">
          <div className="text-left">
            <p className="text-xs text-[#5E7368] dark:text-[#869E92]">{t.groupId}</p>
            <p className="text-xl font-bold font-mono tracking-wider text-[#0B5E42] dark:text-[#34D399]">
              {createdGroup.groupId}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[42px] px-4 rounded-xl border border-[#CED9D2] dark:border-[#243B31] bg-white dark:bg-[#101C17] text-sm font-medium text-[#111D18] dark:text-[#ECF3EF] inline-flex items-center gap-2 cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied ? t.copied : t.copyId}
          </button>
        </div>

        <button
          type="button"
          onClick={() => onOpenGroup(createdGroup)}
          className="mt-6 w-full min-h-[46px] rounded-xl bg-[#0B5E42] hover:bg-[#084732] text-white text-sm font-semibold cursor-pointer"
        >
          {isBn ? 'গ্রুপ ড্যাশবোর্ড খুলুন' : 'Open Group Dashboard'}
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="min-w-[44px] min-h-[44px] rounded-xl border border-[#D4DFD9] dark:border-[#243B31] bg-white dark:bg-[#101C17] flex items-center justify-center text-[#111D18] dark:text-[#ECF3EF] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-[#111D18] dark:text-[#ECF3EF]">
            {t.createGroup}
          </h1>
          <p className="text-xs text-[#546A5F] dark:text-[#92A89C]">
            {isBn
              ? 'পাসওয়ার্ড সার্ভারে সুরক্ষিতভাবে হ্যাশ করা হয়, প্লেইনটেক্সটে সংরক্ষিত হয় না।'
              : 'Passwords are salted and hashed on the server — never stored as plain text.'}
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[#E0E8E3] dark:border-[#1C2F27] bg-white dark:bg-[#101C17] p-6 space-y-4"
      >
        <div>
          <label className="block text-xs font-medium text-[#4F6359] dark:text-[#9BB0A5] mb-1.5">
            {t.groupName} *
          </label>
          <input
            type="text"
            required
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            placeholder={isBn ? 'যেমন: সাভার ডেইরি সমবায়' : 'e.g. Savar Dairy Cooperative'}
            className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#D4DFD9] dark:border-[#243B31] bg-transparent text-sm text-[#111D18] dark:text-[#ECF3EF] focus:outline-none focus:border-[#0B5E42]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#4F6359] dark:text-[#9BB0A5] mb-1.5">
            {t.groupDescription}
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={isBn ? 'গ্রুপের সংক্ষিপ্ত বিবরণ...' : 'Brief description of this accounting group...'}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4DFD9] dark:border-[#243B31] bg-transparent text-sm text-[#111D18] dark:text-[#ECF3EF] focus:outline-none focus:border-[#0B5E42]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#4F6359] dark:text-[#9BB0A5] mb-1.5">
            {t.adminName} *
          </label>
          <input
            type="text"
            required
            value={adminName}
            onChange={(e) => setAdminName(e.target.value)}
            className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#D4DFD9] dark:border-[#243B31] bg-transparent text-sm text-[#111D18] dark:text-[#ECF3EF] focus:outline-none focus:border-[#0B5E42]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#4F6359] dark:text-[#9BB0A5] mb-1.5">
              {t.groupPassword} *
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 6 chars"
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#D4DFD9] dark:border-[#243B31] bg-transparent text-sm text-[#111D18] dark:text-[#ECF3EF] focus:outline-none focus:border-[#0B5E42]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4F6359] dark:text-[#9BB0A5] mb-1.5">
              {t.confirmPassword} *
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat password"
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#D4DFD9] dark:border-[#243B31] bg-transparent text-sm text-[#111D18] dark:text-[#ECF3EF] focus:outline-none focus:border-[#0B5E42]"
            />
          </div>
        </div>

        <div className="flex items-start gap-2.5 text-xs text-[#546A5F] dark:text-[#92A89C] pt-1">
          <Lock className="w-4 h-4 text-[#0B5E42] dark:text-[#34D399] mt-0.5 shrink-0" />
          <span>
            {isBn
              ? 'তৈরি করার পর আপনি স্বয়ংক্রিয়ভাবে অ্যাডমিন হবেন এবং সদস্য পরিচালনা করতে পারবেন।'
              : 'You automatically become the group administrator and can manage members or change the password anytime.'}
          </span>
        </div>

        {error && <p role="alert" className="text-sm text-[#B42318] dark:text-[#F87171]">{error}</p>}

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] px-5 rounded-xl border border-[#D4DFD9] dark:border-[#243B31] text-sm font-medium text-[#111D18] dark:text-[#ECF3EF] cursor-pointer"
          >
            {t.cancel}
          </button>
          <button
            type="submit"
            disabled={busy}
            className="min-h-[44px] px-6 rounded-xl bg-[#0B5E42] hover:bg-[#084732] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
          >
            {busy ? '...' : t.createGroup}
          </button>
        </div>
      </form>
    </div>
  );
}
