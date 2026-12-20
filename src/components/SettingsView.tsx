import React from 'react';
import { LogOut, Moon, RefreshCw, ShieldCheck, Smartphone, Sun } from 'lucide-react';
import type { CurrencyCode, LanguageCode, ThemeMode } from '../types';
import { getStrings } from '../lib/i18n';
import { FIREBASE_PROJECT_ID } from '../lib/firebase';

interface SettingsViewProps {
  lang: LanguageCode;
  theme: ThemeMode;
  currency: CurrencyCode;
  pendingCount: number;
  isOnline: boolean;
  syncing: boolean;
  onChangeLang: (lang: LanguageCode) => void;
  onChangeTheme: (theme: ThemeMode) => void;
  onChangeCurrency: (currency: CurrencyCode) => void;
  onSyncNow: () => void;
  onLogout: () => void;
}

export function SettingsView({
  lang,
  theme,
  currency,
  pendingCount,
  isOnline,
  syncing,
  onChangeLang,
  onChangeTheme,
  onChangeCurrency,
  onSyncNow,
  onLogout,
}: SettingsViewProps) {
  const t = getStrings(lang);
  const isBn = lang === 'bn';

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#0E1B16] dark:text-[#EDF4F0]">
          {t.settings}
        </h1>
        <p className="mt-1 text-sm text-[#5A7065] dark:text-[#8CA397]">
          {isBn
            ? 'ভাষা, থিম, মুদ্রা এবং অফলাইন সিঙ্ক নিয়ন্ত্রণ করুন।'
            : 'Manage language, theme, currency, and cloud synchronization preferences.'}
        </p>
      </div>

      {/* Grouped Preferences Sheet */}
      <div className="rounded-2xl border border-[#DCE3DF] dark:border-[#1B2D26] bg-white dark:bg-[#0E1A15] divide-y divide-[#E6ECE9] dark:divide-[#182922] overflow-hidden">
        {/* Language */}
        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#0E1B16] dark:text-[#EDF4F0]">{t.language}</p>
            <p className="text-xs text-[#5A7065] dark:text-[#8CA397]">English · বাংলা</p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#E6ECE9] dark:bg-[#12211B]">
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                lang === 'en'
                  ? 'bg-[#0A4D3C] text-white dark:bg-[#1B3D30] dark:text-[#34D399]'
                  : 'text-[#4F6359] dark:text-[#8CA397]'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('bn')}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                lang === 'bn'
                  ? 'bg-[#0A4D3C] text-white dark:bg-[#1B3D30] dark:text-[#34D399]'
                  : 'text-[#4F6359] dark:text-[#8CA397]'
              }`}
            >
              বাংলা
            </button>
          </div>
        </div>

        {/* Appearance */}
        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#0E1B16] dark:text-[#EDF4F0]">{t.appearance}</p>
            <p className="text-xs text-[#5A7065] dark:text-[#8CA397]">
              {isBn ? 'লাইট অথবা ডার্ক মোড নির্বাচন করুন' : 'Choose light or dark mode'}
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#E6ECE9] dark:bg-[#12211B]">
            <button
              type="button"
              onClick={() => onChangeTheme('light')}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                theme === 'light'
                  ? 'bg-[#0A4D3C] text-white'
                  : 'text-[#4F6359] dark:text-[#8CA397]'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              {t.light}
            </button>
            <button
              type="button"
              onClick={() => onChangeTheme('dark')}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                theme === 'dark'
                  ? 'bg-[#1B3D30] text-[#34D399]'
                  : 'text-[#4F6359] dark:text-[#8CA397]'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              {t.dark}
            </button>
          </div>
        </div>

        {/* Currency */}
        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#0E1B16] dark:text-[#EDF4F0]">{t.currency}</p>
            <p className="text-xs text-[#5A7065] dark:text-[#8CA397]">৳ BDT · ₹ INR · $ USD</p>
          </div>
          <select
            value={currency}
            onChange={(e) => onChangeCurrency(e.target.value as CurrencyCode)}
            className="min-h-[42px] px-3.5 rounded-xl border border-[#DCE3DF] dark:border-[#1B2D26] bg-white dark:bg-[#0E1A15] text-sm font-medium text-[#0E1B16] dark:text-[#EDF4F0] focus:outline-none focus:border-[#0A4D3C]"
          >
            <option value="BDT">৳ BDT (Taka)</option>
            <option value="INR">₹ INR (Rupee)</option>
            <option value="USD">$ USD</option>
          </select>
        </div>

        {/* Sync */}
        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#0E1B16] dark:text-[#EDF4F0]">
              {isBn ? 'ফায়ারবেস সিঙ্ক' : 'Cloud Synchronization'}
            </p>
            <p className="text-xs text-[#5A7065] dark:text-[#8CA397]">
              {isOnline ? (isBn ? 'অনলাইন' : 'Online') : isBn ? 'অফলাইন' : 'Offline'} ·{' '}
              {pendingCount > 0 ? `${pendingCount} ${t.pending}` : t.synced}
            </p>
          </div>
          <button
            type="button"
            disabled={syncing || !isOnline}
            onClick={onSyncNow}
            className="min-h-[42px] px-4 rounded-xl bg-[#0A4D3C] hover:bg-[#073A2D] text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            {t.syncNow}
          </button>
        </div>
      </div>

      {/* Security & Studio Info */}
      <div className="rounded-2xl border border-[#DCE3DF] dark:border-[#1B2D26] bg-white dark:bg-[#0E1A15] p-5 space-y-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#0A4D3C] dark:text-[#34D399] mt-0.5 shrink-0" />
          <div className="text-sm">
            <p className="font-display font-bold text-[#0E1B16] dark:text-[#EDF4F0]">
              {isBn ? 'সুরক্ষা ও গোপনীয়তা' : 'Security & Privacy'}
            </p>
            <p className="mt-1 text-xs text-[#5A7065] dark:text-[#8CA397] leading-relaxed">
              {isBn
                ? 'সকল ব্যক্তিগত হিসাব শুধুমাত্র আপনার Google UID দিয়ে সুরক্ষিত। গ্রুপ পাসওয়ার্ড কখনোই প্লেইনটেক্সটে সংরক্ষিত হয় না।'
                : 'Personal records are strictly scoped to your verified Google account. Group passwords use salted scrypt hashing verified on the server.'}
            </p>
            {FIREBASE_PROJECT_ID && (
              <p className="mt-1.5 text-xs font-mono text-[#5A7065] dark:text-[#8CA397]">
                Project: {FIREBASE_PROJECT_ID}
              </p>
            )}
          </div>
        </div>
        <div className="flex items-start gap-3 pt-4 border-t border-[#E6ECE9] dark:border-[#182922]">
          <Smartphone className="w-5 h-5 text-[#B7791F] dark:text-[#FBBF24] mt-0.5 shrink-0" />
          <div className="text-xs text-[#5A7065] dark:text-[#8CA397] leading-relaxed">
            <p className="font-display text-sm font-bold text-[#0E1B16] dark:text-[#EDF4F0]">
              Milk Khata · Poran Studio
            </p>
            <p className="mt-0.5">
              Developer: Md Saiful Islam Poran · Android package: com.poran.milkkhata
            </p>
          </div>
        </div>
      </div>

      {/* Sign out */}
      <button
        type="button"
        onClick={onLogout}
        className="w-full min-h-[48px] rounded-xl border border-red-300 dark:border-red-900/70 text-[#B42318] dark:text-[#F87171] hover:bg-red-50 dark:hover:bg-red-950/30 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
      >
        <LogOut className="w-4 h-4" />
        {t.logout}
      </button>
    </div>
  );
}
