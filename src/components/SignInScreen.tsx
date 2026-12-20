import React, { useState } from 'react';
import { Check, Copy, Lock, ShieldCheck, AlertCircle, WifiOff } from 'lucide-react';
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
  unauthorizedHost?: string | null;
  firebaseReady: boolean;
  isOnline: boolean;
}

export function SignInScreen({
  lang,
  onChangeLang,
  onGoogleSignIn,
  busy,
  error,
  unauthorizedHost,
  firebaseReady,
  isOnline,
}: SignInScreenProps) {
  const t = getStrings(lang);
  const isBn = lang === 'bn';
  const [hostCopied, setHostCopied] = useState(false);

  const handleCopyHost = () => {
    if (!unauthorizedHost) return;
    navigator.clipboard?.writeText(unauthorizedHost).catch(() => {});
    setHostCopied(true);
    setTimeout(() => setHostCopied(false), 1800);
  };

  return (
    <div className="min-h-screen bg-[#F4F6F5] dark:bg-[#08100D] grid grid-cols-1 lg:grid-cols-12 items-stretch">
      {/* Left Sign-In Editorial Panel */}
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col justify-between p-6 sm:p-10 lg:p-14 bg-white dark:bg-[#0C1712] border-r border-[#DCE3DF] dark:border-[#1B2D26]">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <MilkKhataLogo size={42} className="rounded-xl" />
            <span className="font-display text-xl font-bold tracking-tight text-[#0E1B16] dark:text-[#EDF4F0] whitespace-nowrap">
              {t.appName}
            </span>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#EFF3F1] dark:bg-[#14241D]">
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              className={`px-3 py-1.5 min-h-[34px] text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                lang === 'en'
                  ? 'bg-[#0A4D3C] text-white'
                  : 'text-[#4F6359] dark:text-[#9BB0A5] hover:text-[#0E1B16] dark:hover:text-white'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('bn')}
              className={`px-3 py-1.5 min-h-[34px] text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                lang === 'bn'
                  ? 'bg-[#0A4D3C] text-white'
                  : 'text-[#4F6359] dark:text-[#9BB0A5] hover:text-[#0E1B16] dark:hover:text-white'
              }`}
            >
              বাংলা
            </button>
          </div>
        </div>

        <div className="my-12 lg:my-auto max-w-md w-full mx-auto lg:mx-0">
          <p className="text-xs font-semibold tracking-wider text-[#0A4D3C] dark:text-[#34D399] mb-3">
            {isBn ? 'ব্যক্তিগত ও গ্রুপ ডিজিটাল খাতা' : 'Private & Group Digital Ledger'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0E1B16] dark:text-[#EDF4F0] text-balance leading-[1.12]">
            {isBn
              ? 'প্রতিদিনের দুধ ও হিসাব রাখুন নির্ভুলভাবে'
              : 'Every liter, payment, and balance in one calm ledger.'}
          </h1>
          <p className="mt-4 text-[15px] text-[#4C6056] dark:text-[#97ADA2] leading-relaxed">
            {t.tagline}
          </p>

          <div className="mt-8 pt-6 border-t border-[#E6ECE9] dark:border-[#182922] space-y-3.5 text-sm text-[#2B3E35] dark:text-[#C4D6CD]">
            <div className="flex items-start gap-3">
              <Check className="w-4 h-4 text-[#0A4D3C] dark:text-[#34D399] mt-0.5 shrink-0" />
              <span>
                {isBn
                  ? 'ব্যক্তিগত ক্রেতা, আয়, খরচ, জমা ও বাকি হিসাব সম্পূর্ণ আলাদা ও সুরক্ষিত।'
                  : 'Separate private accounts for income, expenses, received, and dues.'}
              </span>
            </div>
            <div className="flex items-start gap-3">
              <Lock className="w-4 h-4 text-[#0A4D3C] dark:text-[#34D399] mt-0.5 shrink-0" />
              <span>
                {isBn
                  ? 'পাসওয়ার্ড-সুরক্ষিত গ্রুপ খাতা—অ্যাডমিনও আপনার ব্যক্তিগত এন্ট্রি দেখতে পারবেন না।'
                  : 'Password-protected group spaces with private member accounting.'}
              </span>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-4 h-4 text-[#0A4D3C] dark:text-[#34D399] mt-0.5 shrink-0" />
              <span>
                {isBn
                  ? 'অফলাইনেও হিসাব সংরক্ষিত থাকে এবং ইন্টারনেট পেলেই স্বয়ংক্রিয় সিঙ্ক হয়।'
                  : 'Works offline and syncs automatically to Firebase when connected.'}
              </span>
            </div>
          </div>

          {!isOnline && (
            <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-amber-300 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/30 p-3.5 text-sm text-amber-900 dark:text-amber-200">
              <WifiOff className="w-4 h-4 mt-0.5 shrink-0" />
              <span>
                {isBn
                  ? 'আপনি এখন অফলাইনে আছেন। প্রথমবার Gmail সাইন-ইনের জন্য ইন্টারনেট চালু করুন।'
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
              className="mt-6 rounded-xl border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/30 p-3.5 text-sm text-red-800 dark:text-red-200 space-y-2.5"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
              {unauthorizedHost && (
                <div className="flex items-center justify-between gap-2 rounded-lg bg-white/80 dark:bg-black/25 border border-red-200 dark:border-red-800/60 px-3 py-2">
                  <code className="text-xs font-mono text-red-900 dark:text-red-100 break-all">
                    {unauthorizedHost}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyHost}
                    className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-red-100 hover:bg-red-200 dark:bg-red-900/50 dark:hover:bg-red-900 text-red-900 dark:text-red-100 cursor-pointer"
                  >
                    {hostCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {hostCopied ? (isBn ? 'কপি হয়েছে' : 'Copied') : isBn ? 'কপি' : 'Copy'}
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="mt-8">
            <button
              type="button"
              onClick={onGoogleSignIn}
              disabled={busy || !firebaseReady}
              className="w-full min-h-[54px] px-6 rounded-xl bg-[#0A4D3C] hover:bg-[#073A2D] text-white font-semibold text-sm flex items-center justify-center gap-3 transition-colors cursor-pointer disabled:opacity-60"
            >
              <span className="w-7 h-7 rounded-lg bg-white flex items-center justify-center shrink-0">
                <GoogleMark />
              </span>
              <span className="whitespace-nowrap">{busy ? t.signingIn : t.continueGoogle}</span>
            </button>
            <p className="mt-3 text-xs text-[#5E7368] dark:text-[#869E92]">
              {isBn
                ? 'কোনো আলাদা পাসওয়ার্ড লাগবে না—সরাসরি আপনার ভেরিফাইড Gmail দিয়ে প্রবেশ করুন।'
                : 'No separate password required. Sign in directly with your verified Gmail account.'}
            </p>
          </div>
        </div>

        <p className="text-xs text-[#5E7368] dark:text-[#869E92]">
          {t.studio} · Md Saiful Islam Poran
        </p>
      </div>

      {/* Right Full-Bleed Editorial Showcase */}
      <div className="hidden lg:flex lg:col-span-6 xl:col-span-7 relative overflow-hidden bg-[#062B22]">
        <img
          src={BRAND_ASSETS.editorial}
          alt="Fresh ceramic milk pitcher beside dark green accounting ledger notebook"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#041E17]/95 via-[#062B22]/35 to-transparent" />
        <div className="relative z-10 mt-auto p-12 xl:p-16 text-white max-w-2xl">
          <div className="w-12 h-0.5 bg-[#D99126] mb-5" />
          <p className="font-display text-2xl xl:text-3xl font-semibold leading-snug text-balance">
            {isBn
              ? 'দুধ সরবরাহকারী, সংগ্রহকারী ও পরিবারের প্রতিদিনের হিসাব রাখার আধুনিক, শান্ত এবং নির্ভরযোগ্য খাতা।'
              : 'Crafted for dairy suppliers, collectors, and families who want calm, unmistakable accuracy.'}
          </p>
          <p className="mt-4 text-sm text-emerald-100/80">
            {isBn ? 'ব্যক্তিগত খাতা · গ্রুপ হিসাব · অফলাইন সিঙ্ক' : 'Personal Ledgers · Group Spaces · Automatic Cloud Sync'}
          </p>
        </div>
      </div>
    </div>
  );
}
