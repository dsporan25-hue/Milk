import React, { useState } from 'react';
import { LogOut } from 'lucide-react';
import type { LanguageCode, UserProfile } from '../types';
import { getStrings } from '../lib/i18n';
import { UserAvatar } from './BrandAvatar';

interface ProfileViewProps {
  profile: UserProfile;
  lang: LanguageCode;
  accountCount: number;
  transactionCount: number;
  groupCount: number;
  onUpdateName: (name: string) => Promise<void>;
  onLogout: () => void;
}

export function ProfileView({
  profile,
  lang,
  accountCount,
  transactionCount,
  groupCount,
  onUpdateName,
  onLogout,
}: ProfileViewProps) {
  const t = getStrings(lang);
  const isBn = lang === 'bn';
  const [name, setName] = useState(profile.name);
  const [busy, setBusy] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      await onUpdateName(name.trim());
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-[#111D18] dark:text-[#ECF3EF]">{t.navProfile}</h1>

      <div className="rounded-2xl border border-[#E0E8E3] dark:border-[#1C2F27] bg-white dark:bg-[#101C17] p-6">
        <div className="flex items-center gap-4">
          <UserAvatar photoUrl={profile.photoUrl} name={profile.name} size={68} />
          <div className="min-w-0">
            <h2 className="text-xl font-bold text-[#111D18] dark:text-[#ECF3EF] truncate">
              {profile.name}
            </h2>
            <p className="text-sm text-[#546A5F] dark:text-[#92A89C] truncate">{profile.email}</p>
            <p className="mt-1 text-xs font-mono text-[#6B8075] truncate">UID: {profile.uid}</p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-3 pt-5 border-t border-[#E9EFEA] dark:border-[#182821] text-center">
          <div>
            <p className="text-xl font-bold font-mono tabular-nums text-[#111D18] dark:text-[#ECF3EF]">
              {accountCount}
            </p>
            <p className="text-xs text-[#5E7368] dark:text-[#869E92]">
              {isBn ? 'ক্রেতা' : 'Accounts'}
            </p>
          </div>
          <div>
            <p className="text-xl font-bold font-mono tabular-nums text-[#111D18] dark:text-[#ECF3EF]">
              {transactionCount}
            </p>
            <p className="text-xs text-[#5E7368] dark:text-[#869E92]">
              {isBn ? 'লেনদেন' : 'Entries'}
            </p>
          </div>
          <div>
            <p className="text-xl font-bold font-mono tabular-nums text-[#111D18] dark:text-[#ECF3EF]">
              {groupCount}
            </p>
            <p className="text-xs text-[#5E7368] dark:text-[#869E92]">{t.myGroups}</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="mt-6 pt-5 border-t border-[#E9EFEA] dark:border-[#182821] space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#4F6359] dark:text-[#9BB0A5] mb-1.5">
              {isBn ? 'প্রদর্শিত নাম' : 'Display Name'}
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#D4DFD9] dark:border-[#243B31] bg-transparent text-sm text-[#111D18] dark:text-[#ECF3EF]"
            />
          </div>
          <div className="flex items-center justify-between gap-3">
            <button
              type="submit"
              disabled={busy}
              className="min-h-[44px] px-5 rounded-xl bg-[#0B5E42] hover:bg-[#084732] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {busy ? '...' : t.save}
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="min-h-[44px] px-4 rounded-xl border border-red-300 dark:border-red-900 text-[#B42318] dark:text-[#F87171] text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              {t.logout}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
