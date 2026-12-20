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
      <div className="max-w-lg mx-auto rounded-2xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] p-8 text-center">
        <div className="w-12 h-12 rounded-2xl bg-[#EAEEF8] dark:bg-[#1A2342] text-[#1B2A59] dark:text-[#818CF8] flex items-center justify-center mx-auto">
          <Check className="w-6 h-6" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold text-[#11182E] dark:text-[#EEF0F7]">
          {isBn ? 'গ্রুপ তৈরি সফল হয়েছে' : 'Group Created'}
        </h1>
        <p className="mt-2 text-sm text-[#5C6782] dark:text-[#93A0C2]">
          {isBn
            ? 'নতুন সদস্য যোগ করতে এই গ্রুপ আইডি এবং আপনার নির্ধারিত পাসওয়ার্ড শেয়ার করুন।'
            : 'Share this Group ID along with the group password so invited members can join.'}
        </p>

        <div className="mt-6 rounded-xl border border-[#DFE3EE] dark:border-[#222B4A] bg-[#F5F6FA] dark:bg-[#0B0F1E] p-4 flex items-center justify-between gap-3">
          <div className="text-left">
            <p className="text-xs text-[#5C6782] dark:text-[#93A0C2]">{t.groupId}</p>
            <p className="text-xl font-bold font-mono tracking-wider text-[#1B2A59] dark:text-[#818CF8]">
              {createdGroup.groupId}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[42px] px-4 rounded-xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] text-sm font-medium text-[#11182E] dark:text-[#EEF0F7] inline-flex items-center gap-2 cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-[#1B2A59] dark:text-[#818CF8]" /> : <Copy className="w-4 h-4" />}
            {copied ? t.copied : t.copyId}
          </button>
        </div>

        <button
          type="button"
          onClick={() => onOpenGroup(createdGroup)}
          className="mt-6 w-full min-h-[46px] rounded-xl bg-[#1B2A59] hover:bg-[#142147] text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          {isBn ? 'গ্রুপ ড্যাশবোর্ড খুলুন' : 'Open Group Dashboard'}
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div className="flex items-center gap-3.5">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="min-w-[44px] min-h-[44px] rounded-xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] flex items-center justify-center text-[#11182E] dark:text-[#EEF0F7] hover:bg-[#EEF0F7] dark:hover:bg-[#18203B] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#11182E] dark:text-[#EEF0F7]">
            {t.createGroup}
          </h1>
          <p className="text-xs text-[#5C6782] dark:text-[#93A0C2]">
            {isBn
              ? 'পাসওয়ার্ড সার্ভারে সুরক্ষিতভাবে হ্যাশ করা হয়, প্লেইনটেক্সটে সংরক্ষিত হয় না।'
              : 'Passwords are salted and hashed on the server — never stored as plain text.'}
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] overflow-hidden"
      >
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#5C6782] dark:text-[#93A0C2] mb-1.5">
              {t.groupName} *
            </label>
            <input
              type="text"
              required
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder={isBn ? 'যেমন: সাভার ডেইরি সমবায়' : 'e.g. Savar Dairy Cooperative'}
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#DFE3EE] dark:border-[#222B4A] bg-transparent text-sm text-[#11182E] dark:text-[#EEF0F7] focus:outline-none focus:border-[#1B2A59]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C6782] dark:text-[#93A0C2] mb-1.5">
              {t.groupDescription}
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={isBn ? 'গ্রুপের সংক্ষিপ্ত বিবরণ...' : 'Brief description of this accounting group...'}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFE3EE] dark:border-[#222B4A] bg-transparent text-sm text-[#11182E] dark:text-[#EEF0F7] focus:outline-none focus:border-[#1B2A59]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C6782] dark:text-[#93A0C2] mb-1.5">
              {t.adminName} *
            </label>
            <input
              type="text"
              required
              value={adminName}
              onChange={(e) => setAdminName(e.target.value)}
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#DFE3EE] dark:border-[#222B4A] bg-transparent text-sm text-[#11182E] dark:text-[#EEF0F7] focus:outline-none focus:border-[#1B2A59]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5C6782] dark:text-[#93A0C2] mb-1.5">
                {t.groupPassword} *
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 6 chars"
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#DFE3EE] dark:border-[#222B4A] bg-transparent text-sm text-[#11182E] dark:text-[#EEF0F7] focus:outline-none focus:border-[#1B2A59]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C6782] dark:text-[#93A0C2] mb-1.5">
                {t.confirmPassword} *
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat password"
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#DFE3EE] dark:border-[#222B4A] bg-transparent text-sm text-[#11182E] dark:text-[#EEF0F7] focus:outline-none focus:border-[#1B2A59]"
              />
            </div>
          </div>

          <div className="flex items-start gap-2.5 text-xs text-[#5C6782] dark:text-[#93A0C2] pt-1">
            <Lock className="w-4 h-4 text-[#1B2A59] dark:text-[#818CF8] mt-0.5 shrink-0" />
            <span>
              {isBn
                ? 'তৈরি করার পর আপনি স্বয়ংক্রিয়ভাবে অ্যাডমিন হবেন এবং সদস্য পরিচালনা করতে পারবেন।'
                : 'You automatically become the group administrator and can manage members or change the password anytime.'}
            </span>
          </div>

          {error && <p role="alert" className="text-sm text-[#C0264B] dark:text-[#FB7185]">{error}</p>}
        </div>

        <div className="px-6 py-4 border-t border-[#EBEEF5] dark:border-[#1C2440] bg-[#F7F8FC] dark:bg-[#0E1326] flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] px-5 rounded-xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] text-sm font-medium text-[#11182E] dark:text-[#EEF0F7] cursor-pointer"
          >
            {t.cancel}
          </button>
          <button
            type="submit"
            disabled={busy}
            className="min-h-[44px] px-6 rounded-xl bg-[#1B2A59] hover:bg-[#142147] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
          >
            {busy ? '...' : t.createGroup}
          </button>
        </div>
      </form>
    </div>
  );
}
