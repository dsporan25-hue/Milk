import React from 'react';
import { AlertCircle, Check, Lock, ShieldCheck, WifiOff } from 'lucide-react';
import { BRAND_ASSETS, type LanguageCode } from '../types';
import { getStrings } from '../lib/i18n';
import { MilkKhataLogo } from './BrandAvatar';

function GoogleMark() {
  return (
    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.24 0-5.99-2.19-6.97-5.13H1.02v3.14C3.05 21.21 7.21 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.03 14.04A7.18 7.18 0 0 1 4.65 12c0-.71.13-1.4.38-2.04V6.82H1.02A11.96 11.96 0 0 0 0 12c0 1.94.46 3.77 1.02 5.18l4.01-3.14z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.21 0 3.05 2.79 1.02 6.82l4.01 3.14C6.01 6.94 8.76 4.75 12 4.75z"
      />
    </svg>
  );
}

interface SignInScreenProps {
  lang: LanguageCode;
  onChangeLang: (lang: LanguageCode) => void;
  onGoogleSignIn: () => void;
  busy: boolean;
  error: string | null;
  firebaseReady: boolean;
  isOnline: boolean;
}

export function SignInScreen({
  lang,
  onChangeLang,
  onGoogleSignIn,
  busy,
  error,
  firebaseReady,
  isOnline,
}: SignInScreenProps) {
  const t = getStrings(lang);
  const isBn = lang === 'bn';

  return (
    <div className="min-h-screen bg-[#F6F9F7] dark:bg-[#09110E] grid grid-cols-1 lg:grid-cols-2 items-stretch">
      {/* Left Brand / Sign-In Column */}
      <div className="flex flex-col justify-between p-6 sm:p-10 lg:p-14">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <MilkKhataLogo size={40} />
            <span className="text-lg font-bold tracking-tight text-[#111D18] dark:text-[#ECF3EF] whitespace-nowrap">
              {t.appName}
            </span>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#E8EFEA] dark:bg-[#13221C]">
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                lang === 'en'
                  ? 'bg-white dark:bg-[#1D352B] text-[#0B5E42] dark:text-[#34D399]'
                  : 'text-[#4F6359] dark:text-[#9BB0A5]'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('bn')}
              className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                lang === 'bn'
                  ? 'bg-white dark:bg-[#1D352B] text-[#0B5E42] dark:text-[#34D399]'
                  : 'text-[#4F6359] dark:text-[#9BB0A5]'
              }`}
            >
              বাংলা
            </button>
          </div>
        </div>

        <div className="my-10 lg:my-auto max-w-md w-full mx-auto lg:mx-0">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#111D18] dark:text-[#ECF3EF] text-balance leading-tight">
            {isBn ? 'আপনার দুধ ও দৈনিক হিসাবের বিশ্বস্ত খাতা' : 'Clear, private accounting for every drop.'}
          </h1>
          <p className="mt-4 text-base text-[#4F6359] dark:text-[#9BB0A5] leading-relaxed">
            {t.tagline}
          </p>

          <div className="mt-8 space-y-3 text-sm text-[#354A40] dark:text-[#BCD0C5]">
            <div className="flex items-start gap-3">
              <Check className="w-4 h-4 text-[#0B5E42] dark:text-[#34D399] mt-0.5 shrink-0" />
              <span>
                {isBn
                  ? 'ব্যক্তিগত ক্রেতা, আয়, খরচ, জমা ও বাকি হিসাব সম্পূর্ণ আলাদা।'
                  : 'Private customer accounts, income, expenses, received & outstanding totals.'}
              </span>
            </div>
            <div className="flex items-start gap-3">
              <Lock className="w-4 h-4 text-[#0B5E42] dark:text-[#34D399] mt-0.5 shrink-0" />
              <span>
                {isBn
                  ? 'সার্ভার-সাইড হ্যাশ করা পাসওয়ার্ড দিয়ে নিরাপদ গ্রুপ তৈরি ও যোগদান।'
                  : 'Password-protected groups verified on the server — hashes never exposed.'}
              </span>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-4 h-4 text-[#0B5E42] dark:text-[#34D399] mt-0.5 shrink-0" />
              <span>
                {isBn
                  ? 'অফলাইনেও এন্ট্রি নিরাপদ থাকে এবং ইন্টারনেট এলে স্বয়ংক্রিয় সিঙ্ক হয়।'
                  : 'Offline entry storage with automatic Firebase synchronization.'}
              </span>
            </div>
          </div>

          {!isOnline && (
            <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-amber-300 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/30 p-3.5 text-sm text-amber-900 dark:text-amber-200">
              <WifiOff className="w-4 h-4 mt-0.5 shrink-0" />
              <span>
                {isBn
                  ? 'আপনি এখন অফলাইনে আছেন। প্রথমবার Google লগইনের জন্য ইন্টারনেট চালু করুন।'
                  : 'You are currently offline. Connect to the internet to sign in with Google.'}
              </span>
            </div>
          )}

          {!firebaseReady && (
            <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/30 p-3.5 text-sm text-red-800 dark:text-red-200">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>
                {isBn
                  ? 'Firebase কনফিগারেশন পাওয়া যায়নি। FIREBASE_SETUP_GUIDE.md অনুসরণ করুন।'
                  : 'Firebase configuration is missing. See FIREBASE_SETUP_GUIDE.md to connect your project.'}
              </span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-6 flex items-start gap-2.5 rounded-xl border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/30 p-3.5 text-sm text-red-800 dark:text-red-200"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-8">
            <button
              type="button"
              onClick={onGoogleSignIn}
              disabled={busy || !firebaseReady}
              className="w-full min-h-[52px] px-6 rounded-xl border border-[#CED9D2] dark:border-[#243B31] bg-white dark:bg-[#101C17] hover:bg-[#F2F6F4] dark:hover:bg-[#162720] text-[#111D18] dark:text-[#ECF3EF] font-semibold text-sm flex items-center justify-center gap-3 transition-colors cursor-pointer disabled:opacity-60"
            >
              <GoogleMark />
              <span>{busy ? t.signingIn : t.continueGoogle}</span>
            </button>
            <p className="mt-3 text-xs text-[#5E7368] dark:text-[#869E92]">
              {isBn
                ? 'আলাদা কোনো পাসওয়ার্ড রেজিস্ট্রেশন প্রয়োজন নেই। আপনার Gmail অ্যাকাউন্ট দিয়ে নিরাপদে প্রবেশ করুন।'
                : 'No separate password registration needed. Sign in securely with your Google account.'}
            </p>
          </div>
        </div>

        <p className="text-xs text-[#5E7368] dark:text-[#869E92]">
          {t.studio} · Md Saiful Islam Poran
        </p>
      </div>

      {/* Right Editorial Panel */}
      <div className="hidden lg:block relative overflow-hidden bg-[#063727]">
        <img
          src={BRAND_ASSETS.editorial}
          alt="Fresh ceramic milk pitcher beside dark green accounting ledger notebook"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#06291D]/90 via-[#06291D]/25 to-transparent" />
        <div className="relative z-10 h-full flex flex-col justify-end p-14 text-white">
          <p className="text-xl font-semibold leading-snug max-w-md text-balance">
            {isBn
              ? 'ব্যক্তিগত হিসাব ও দলবদ্ধ খাতার জন্য নির্মিত আধুনিক, নিরাপদ এবং অফলাইন-সমর্থিত অ্যাকাউন্টিং অ্যাপ।'
              : 'Built for everyday dairy suppliers, collectors, and families who want calm, accurate ledgers.'}
          </p>
          <p className="mt-3 text-sm text-emerald-100/85">
            {isBn ? 'ব্যক্তিগত · গ্রুপ · অফলাইন সিঙ্ক' : 'Personal · Group Ledgers · Offline Sync'}
          </p>
        </div>
      </div>
    </div>
  );
}
