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
      <h1 className="font-display text-2xl font-bold tracking-tight text-[#11182E] dark:text-[#EEF0F7]">
        {t.navProfile}
      </h1>

      <div className="rounded-2xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] overflow-hidden">
        {/* Signature Deep Pine Profile Banner */}
        <div className="bg-[#122142] text-white p-6 ledger-grid-bg">
          <div className="flex items-center gap-4">
            <div className="rounded-full ring-2 ring-[#F09A2E]/60 p-0.5 shrink-0">
              <UserAvatar photoUrl={profile.photoUrl} name={profile.name} size={64} />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-xl font-bold text-white truncate">
                {profile.name}
              </h2>
              <p className="text-sm text-[#C1CBE4] truncate">{profile.email}</p>
              <p className="mt-1 text-xs font-mono text-[#7F8EB5] truncate">UID: {profile.uid}</p>
            </div>
          </div>
        </div>

        {/* Hairline stats strip */}
        <div className="grid grid-cols-3 divide-x divide-[#EBEEF5] dark:divide-[#1C2440] border-b border-[#EBEEF5] dark:border-[#1C2440] text-center">
          <div className="py-4 px-2">
            <p className="text-2xl font-bold font-mono tabular-nums text-[#11182E] dark:text-[#EEF0F7]">
              {accountCount}
            </p>
            <p className="text-xs text-[#5C6782] dark:text-[#93A0C2] mt-0.5">
              {isBn ? 'ক্রেতা' : 'Accounts'}
            </p>
          </div>
          <div className="py-4 px-2">
            <p className="text-2xl font-bold font-mono tabular-nums text-[#11182E] dark:text-[#EEF0F7]">
              {transactionCount}
            </p>
            <p className="text-xs text-[#5C6782] dark:text-[#93A0C2] mt-0.5">
              {isBn ? 'লেনদেন' : 'Entries'}
            </p>
          </div>
          <div className="py-4 px-2">
            <p className="text-2xl font-bold font-mono tabular-nums text-[#11182E] dark:text-[#EEF0F7]">
              {groupCount}
            </p>
            <p className="text-xs text-[#5C6782] dark:text-[#93A0C2] mt-0.5">{t.myGroups}</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#5C6782] dark:text-[#93A0C2] mb-1.5">
              {isBn ? 'প্রদর্শিত নাম' : 'Display Name'}
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#DFE3EE] dark:border-[#222B4A] bg-transparent text-sm text-[#11182E] dark:text-[#EEF0F7] focus:outline-none focus:border-[#1B2A59]"
            />
          </div>
          <div className="flex items-center justify-between gap-3 pt-1">
            <button
              type="submit"
              disabled={busy}
              className="min-h-[44px] px-5 rounded-xl bg-[#1B2A59] hover:bg-[#142147] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {busy ? '...' : t.save}
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="min-h-[44px] px-4 rounded-xl border border-red-300 dark:border-red-900/70 text-[#C0264B] dark:text-[#FB7185] hover:bg-red-50 dark:hover:bg-red-950/30 text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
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
