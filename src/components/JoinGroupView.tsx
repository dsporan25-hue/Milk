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
      <div className="max-w-lg mx-auto rounded-2xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] p-8 text-center">
        <div className="w-12 h-12 rounded-2xl bg-[#EAEEF8] dark:bg-[#1A2342] text-[#1B2A59] dark:text-[#818CF8] flex items-center justify-center mx-auto">
          <Check className="w-6 h-6" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold text-[#11182E] dark:text-[#EEF0F7]">
          {isBn ? 'গ্রুপে যোগদান সফল হয়েছে' : 'Joined Successfully'}
        </h1>
        <p className="mt-2 text-sm text-[#5C6782] dark:text-[#93A0C2]">
          {joinedGroup.groupName} ({joinedGroup.groupId})
        </p>
        <button
          type="button"
          onClick={() => onOpenGroup(joinedGroup)}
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
            {t.joinGroup}
          </h1>
          <p className="text-xs text-[#5C6782] dark:text-[#93A0C2]">
            {isBn
              ? 'অ্যাডমিনের দেওয়া গ্রুপ আইডি ও পাসওয়ার্ড দিয়ে যুক্ত হন।'
              : 'Enter the Group ID and password provided by your group administrator.'}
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
              {t.groupId} *
            </label>
            <input
              type="text"
              required
              value={groupId}
              onChange={(e) => setGroupId(e.target.value.toUpperCase())}
              placeholder="MK-7X4K2P"
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#DFE3EE] dark:border-[#222B4A] bg-transparent text-sm font-mono uppercase tracking-wider text-[#11182E] dark:text-[#EEF0F7] focus:outline-none focus:border-[#1B2A59]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C6782] dark:text-[#93A0C2] mb-1.5">
              {t.groupPassword} *
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isBn ? 'গ্রুপ পাসওয়ার্ড লিখুন' : 'Enter group password'}
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#DFE3EE] dark:border-[#222B4A] bg-transparent text-sm text-[#11182E] dark:text-[#EEF0F7] focus:outline-none focus:border-[#1B2A59]"
            />
          </div>

          <div className="flex items-start gap-2.5 text-xs text-[#5C6782] dark:text-[#93A0C2] pt-1">
            <ShieldCheck className="w-4 h-4 text-[#1B2A59] dark:text-[#818CF8] mt-0.5 shrink-0" />
            <span>
              {isBn
                ? 'যোগ দিলেও আপনার ব্যক্তিগত হিসাব সবসময় সম্পূর্ণ গোপন থাকবে।'
                : 'Credentials are verified on the server. Your personal ledger stays private even after joining.'}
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
            {busy ? '...' : t.joinGroup}
          </button>
        </div>
      </form>
    </div>
  );
}
