import React, { useState } from 'react';
import { ArrowLeft, Check, ShieldCheck } from 'lucide-react';
import type { GroupInfo, LanguageCode } from '../types';
import { getStrings } from '../lib/i18n';
import { joinGroupSecureApi } from '../lib/groupApi';

interface JoinGroupViewProps {
  lang: LanguageCode;
  onBack: () => void;
  onJoined: (group: GroupInfo) => void;
  onOpenGroup: (group: GroupInfo) => void;
}

export function JoinGroupView({ lang, onBack, onJoined, onOpenGroup }: JoinGroupViewProps) {
  const t = getStrings(lang);
  const isBn = lang === 'bn';

  const [groupId, setGroupId] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [joinedGroup, setJoinedGroup] = useState<GroupInfo | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!groupId.trim() || !password) {
      setError(
        isBn
          ? 'গ্রুপ আইডি এবং পাসওয়ার্ড দুটিই প্রদান করুন।'
          : 'Enter both the Group ID and group password.'
      );
      return;
    }
    setBusy(true);
    try {
      const { group } = await joinGroupSecureApi({
        groupId: groupId.trim().toUpperCase(),
        password,
      });
      setJoinedGroup(group);
      setPassword('');
      onJoined(group);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to join group.');
    } finally {
      setBusy(false);
    }
  };

  if (joinedGroup) {
    return (
      <div className="max-w-lg mx-auto rounded-2xl border border-[#E0E8E3] dark:border-[#1C2F27] bg-white dark:bg-[#101C17] p-8 text-center">
        <div className="w-12 h-12 rounded-full bg-[#E8F5EF] dark:bg-[#133326] text-[#0B5E42] dark:text-[#34D399] flex items-center justify-center mx-auto">
          <Check className="w-6 h-6" />
        </div>
        <h1 className="mt-4 text-2xl font-bold text-[#111D18] dark:text-[#ECF3EF]">
          {isBn ? 'গ্রুপে যোগদান সফল হয়েছে' : 'Joined Successfully'}
        </h1>
        <p className="mt-2 text-sm text-[#546A5F] dark:text-[#92A89C]">
          {joinedGroup.groupName} ({joinedGroup.groupId})
        </p>
        <button
          type="button"
          onClick={() => onOpenGroup(joinedGroup)}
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
          <h1 className="text-2xl font-bold text-[#111D18] dark:text-[#ECF3EF]">{t.joinGroup}</h1>
          <p className="text-xs text-[#546A5F] dark:text-[#92A89C]">
            {isBn
              ? 'অ্যাডমিনের দেওয়া গ্রুপ আইডি ও পাসওয়ার্ড দিয়ে যুক্ত হন।'
              : 'Enter the Group ID and password provided by your group administrator.'}
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[#E0E8E3] dark:border-[#1C2F27] bg-white dark:bg-[#101C17] p-6 space-y-4"
      >
        <div>
          <label className="block text-xs font-medium text-[#4F6359] dark:text-[#9BB0A5] mb-1.5">
            {t.groupId} *
          </label>
          <input
            type="text"
            required
            value={groupId}
            onChange={(e) => setGroupId(e.target.value.toUpperCase())}
            placeholder="MK-7X4K2P"
            className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#D4DFD9] dark:border-[#243B31] bg-transparent text-sm font-mono uppercase tracking-wider text-[#111D18] dark:text-[#ECF3EF] focus:outline-none focus:border-[#0B5E42]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#4F6359] dark:text-[#9BB0A5] mb-1.5">
            {t.groupPassword} *
          </label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={isBn ? 'গ্রুপ পাসওয়ার্ড লিখুন' : 'Enter group password'}
            className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#D4DFD9] dark:border-[#243B31] bg-transparent text-sm text-[#111D18] dark:text-[#ECF3EF] focus:outline-none focus:border-[#0B5E42]"
          />
        </div>

        <div className="flex items-start gap-2.5 text-xs text-[#546A5F] dark:text-[#92A89C] pt-1">
          <ShieldCheck className="w-4 h-4 text-[#0B5E42] dark:text-[#34D399] mt-0.5 shrink-0" />
          <span>
            {isBn
              ? 'যোগ দিলেও আপনার ব্যক্তিগত হিসাব সবসময় সম্পূর্ণ গোপন থাকবে।'
              : 'Credentials are verified on the server. Your personal ledger stays private even after joining.'}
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
            {busy ? '...' : t.joinGroup}
          </button>
        </div>
      </form>
    </div>
  );
}
