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
    <div className="min-h-screen bg-[#F5F6FA] dark:bg-[#0B0F1E] grid grid-cols-1 lg:grid-cols-12 items-stretch">
      {/* Left Full-Bleed Editorial Showcase (Inverted Layout!) */}
      <div className="hidden lg:flex lg:col-span-6 xl:col-span-6 relative overflow-hidden bg-[#0B1B3C]">
        <img
          src={BRAND_ASSETS.editorial}
          alt="Porcelain milk pitcher beside midnight indigo accounting ledger notebook and copper pen"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B1B3C]/95 via-[#122142]/35 to-[#0B1B3C]/20" />
        <div className="relative z-10 flex flex-col justify-between p-12 xl:p-16 text-white w-full">
          <div className="flex items-center gap-3">
            <MilkKhataLogo size={40} className="rounded-xl ring-1 ring-white/25" />
            <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap">
              {t.appName}
            </span>
          </div>

          <div className="max-w-lg">
            <div className="w-12 h-0.5 bg-[#F09A2E] mb-5 rounded-full" />
            <p className="font-display text-2xl xl:text-3xl font-semibold leading-snug text-balance">
              {isBn
                ? 'দুধ সরবরাহকারী, সংগ্রহকারী ও পরিবারের প্রতিদিনের হিসাব রাখার আধুনিক, পরিষ্কার ও নির্ভরযোগ্য ডিজিটাল খাতা।'
                : 'Built for dairy suppliers, collectors, and families who want unmistakable accuracy every day.'}
            </p>
            <p className="mt-4 text-sm text-indigo-100/80">
              {isBn
                ? 'ব্যক্তিগত খাতা · গ্রুপ হিসাব · অফলাইন সিঙ্ক'
                : 'Personal Ledgers · Group Spaces · Automatic Cloud Sync'}
            </p>
          </div>
        </div>
      </div>

      {/* Right Sign-In Card Surface */}
      <div className="lg:col-span-6 xl:col-span-6 flex flex-col justify-between p-5 sm:p-10 lg:p-12 bg-[#F5F6FA] dark:bg-[#0B0F1E]">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 lg:invisible">
            <MilkKhataLogo size={40} className="rounded-xl" />
            <span className="font-display text-lg font-bold tracking-tight text-[#11182E] dark:text-[#EFF2FA] whitespace-nowrap">
              {t.appName}
            </span>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#E8ECF6] dark:bg-[#161E38] border border-[#DFE3EE] dark:border-[#222B4A]">
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              className={`px-3 py-1.5 min-h-[34px] text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                lang === 'en'
                  ? 'bg-[#1B2A59] text-white'
                  : 'text-[#475372] dark:text-[#93A0C2] hover:text-[#11182E] dark:hover:text-white'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('bn')}
              className={`px-3 py-1.5 min-h-[34px] text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                lang === 'bn'
                  ? 'bg-[#1B2A59] text-white'
                  : 'text-[#475372] dark:text-[#93A0C2] hover:text-[#11182E] dark:hover:text-white'
              }`}
            >
              বাংলা
            </button>
          </div>
        </div>

        {/* Elevated Centered Sign-In Card */}
        <div className="my-10 lg:my-auto max-w-md w-full mx-auto rounded-3xl bg-white dark:bg-[#12182D] border border-[#DFE3EE] dark:border-[#222B4A] p-7 sm:p-9 overflow-hidden">
          <div className="flex items-center gap-3 mb-6">
            <MilkKhataLogo size={48} className="rounded-2xl" />
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#D47B1A] dark:text-[#F5A642]">
                {isBn ? 'ব্যক্তিগত ও গ্রুপ ডিজিটাল খাতা' : 'Private & Group Digital Ledger'}
              </p>
              <p className="font-display text-base font-bold text-[#11182E] dark:text-[#EFF2FA]">
                {t.appName}
              </p>
            </div>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#11182E] dark:text-[#EFF2FA] text-balance leading-[1.15]">
            {isBn
              ? 'প্রতিদিনের দুধ ও হিসাব রাখুন নির্ভুলভাবে'
              : 'Clear, private accounting for every drop.'}
          </h1>
          <p className="mt-3 text-sm text-[#5C6782] dark:text-[#93A0C2] leading-relaxed">
            {t.tagline}
          </p>

          <div className="mt-6 pt-5 border-t border-[#EBEEF5] dark:border-[#1C2440] space-y-3 text-sm text-[#2D3856] dark:text-[#CBD4EC]">
            <div className="flex items-start gap-3">
              <Check className="w-4 h-4 text-[#0D7A6E] dark:text-[#2DD4BF] mt-0.5 shrink-0" />
              <span>
                {isBn
                  ? 'ব্যক্তিগত ক্রেতা, আয়, খরচ, জমা ও বাকি হিসাব সম্পূর্ণ আলাদা ও সুরক্ষিত।'
                  : 'Separate private accounts for income, expenses, received, and dues.'}
              </span>
            </div>
            <div className="flex items-start gap-3">
              <Lock className="w-4 h-4 text-[#1B2A59] dark:text-[#818CF8] mt-0.5 shrink-0" />
              <span>
                {isBn
                  ? 'পাসওয়ার্ড-সুরক্ষিত গ্রুপ খাতা—অ্যাডমিনও আপনার ব্যক্তিগত এন্ট্রি দেখতে পারবেন না।'
                  : 'Password-protected group spaces with private member accounting.'}
              </span>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-4 h-4 text-[#D47B1A] dark:text-[#F5A642] mt-0.5 shrink-0" />
              <span>
                {isBn
                  ? 'অফলাইনেও হিসাব সংরক্ষিত থাকে এবং ইন্টারনেট পেলেই স্বয়ংক্রিয় সিঙ্ক হয়।'
                  : 'Works offline and syncs automatically to Firebase when connected.'}
              </span>
            </div>
          </div>

          {!isOnline && (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-300 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/30 p-3.5 text-sm text-amber-900 dark:text-amber-200">
              <WifiOff className="w-4 h-4 mt-0.5 shrink-0" />
              <span>
                {isBn
                  ? 'আপনি এখন অফলাইনে আছেন। প্রথমবার Gmail সাইন-ইনের জন্য ইন্টারনেট চালু করুন।'
                  : 'You are currently offline. Connect to the internet to sign in with Google.'}
              </span>
            </div>
          )}

          {!firebaseReady && (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-300 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 p-3.5 text-sm text-rose-800 dark:text-rose-200">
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
              className="mt-5 rounded-xl border border-rose-300 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 p-3.5 text-sm text-rose-800 dark:text-rose-200 space-y-2.5"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
              {unauthorizedHost && (
                <div className="flex items-center justify-between gap-2 rounded-lg bg-white/85 dark:bg-black/25 border border-rose-200 dark:border-rose-800/60 px-3 py-2">
                  <code className="text-xs font-mono text-rose-900 dark:text-rose-100 break-all">
                    {unauthorizedHost}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyHost}
                    className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-rose-100 hover:bg-rose-200 dark:bg-rose-900/50 dark:hover:bg-rose-900 text-rose-900 dark:text-rose-100 cursor-pointer"
                  >
                    {hostCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {hostCopied ? (isBn ? 'কপি হয়েছে' : 'Copied') : isBn ? 'কপি' : 'Copy'}
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="mt-7">
            <button
              type="button"
              onClick={onGoogleSignIn}
              disabled={busy || !firebaseReady}
              className="w-full min-h-[54px] px-6 rounded-xl bg-[#1B2A59] hover:bg-[#142147] text-white font-semibold text-sm flex items-center justify-center gap-3 transition-colors cursor-pointer disabled:opacity-60"
            >
              <span className="w-7 h-7 rounded-lg bg-white flex items-center justify-center shrink-0">
                <GoogleMark />
              </span>
              <span className="whitespace-nowrap">{busy ? t.signingIn : t.continueGoogle}</span>
            </button>
            <p className="mt-3 text-xs text-[#5C6782] dark:text-[#93A0C2]">
              {isBn
                ? 'কোনো আলাদা পাসওয়ার্ড লাগবে না—সরাসরি আপনার ভেরিফাইড Gmail দিয়ে প্রবেশ করুন।'
                : 'No separate password required. Sign in directly with your verified Gmail account.'}
            </p>
          </div>
        </div>

        <p className="text-xs text-[#5C6782] dark:text-[#93A0C2] text-center lg:text-left">
          {t.studio} · Md Saiful Islam Poran
        </p>
      </div>
    </div>
  );
}
