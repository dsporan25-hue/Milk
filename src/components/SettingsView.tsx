import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Loader2,
  Server,
  Trash2,
  Upload,
} from 'lucide-react';
import { ART_STYLE_META, type AppSettings, type MangaArtStyle } from '../types';
import { formatBytes, toBengaliDigits } from '../lib/bengaliUtils';
import { checkServerHealth } from '../lib/mangaApi';
import {
  exportFullBackup,
  getStorageSummary,
  importFullBackup,
} from '../lib/mangaStorage';
import { ConfirmModal } from './ConfirmModal';

interface SettingsViewProps {
  settings: AppSettings;
  onSaveSettings: (patch: Partial<Omit<AppSettings, 'key'>>) => Promise<void>;
  onClearAllData: () => Promise<void>;
  onDataRestored: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onSaveSettings,
  onClearAllData,
  onDataRestored,
}) => {
  const [authorName, setAuthorName] = useState(settings.authorName);
  const [customUrl, setCustomUrl] = useState(settings.customApiBaseUrl);
  const [defaultStyle, setDefaultStyle] = useState<MangaArtStyle>(settings.defaultStyle);
  const [defaultPageCount, setDefaultPageCount] = useState(settings.defaultPageCount);
  const [storageInfo, setStorageInfo] = useState<{
    storyCount: number;
    bookCount: number;
    estimatedBytes: number;
    quotaBytes: number | null;
  } | null>(null);
  const [serverStatus, setServerStatus] = useState<'idle' | 'checking' | 'ok' | 'err'>('idle');
  const [serverMessage, setServerMessage] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    void getStorageSummary().then(setStorageInfo);
  }, []);

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 4000);
  };

  const handleSave = async () => {
    await onSaveSettings({
      authorName: authorName.trim() || 'Poran Studio',
      customApiBaseUrl: customUrl.trim(),
      defaultStyle,
      defaultPageCount,
    });
    flash('সেটিংস সংরক্ষিত হয়েছে।');
  };

  const handleCheckServer = async () => {
    setServerStatus('checking');
    setServerMessage('');
    try {
      const info = await checkServerHealth(customUrl);
      setServerStatus(info.aiConfigured ? 'ok' : 'err');
      setServerMessage(
        info.aiConfigured
          ? `সংযোগ সফল: ${info.service} (v${info.version}) — AI সেবা প্রস্তুত।`
          : `সার্ভার চালু আছে, তবে GEMINI_API_KEY কনফিগার করা হয়নি।`
      );
    } catch (err) {
      setServerStatus('err');
      setServerMessage(
        err instanceof Error ? err.message : 'সার্ভারের সাথে সংযোগ করা যায়নি।'
      );
    }
  };

  const handleExportBackup = async () => {
    const json = await exportFullBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `poran-golpo-ai-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    flash('সম্পূর্ণ ব্যাকআপ JSON ডাউনলোড হয়েছে।');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = await importFullBackup(text);
      await onDataRestored();
      setStorageInfo(await getStorageSummary());
      flash(
        `পুনরুদ্ধার সম্পন্ন: ${toBengaliDigits(res.storiesRestored)}টি গল্প ও ${toBengaliDigits(
          res.booksRestored
        )}টি মাঙ্গা বই।`
      );
    } catch (err) {
      flash(err instanceof Error ? err.message : 'ব্যাকআপ ইমপোর্ট ব্যর্থ হয়েছে।');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <div className="border-b border-[#27272F] pb-5">
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Settings</h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          অ্যাপের ডিফল্ট সেটিংস, লোকাল ডেটা ব্যাকআপ এবং Android সংযোগ পরিচালনা করুন।
        </p>
      </div>

      {notice && (
        <div
          role="status"
          className="rounded-lg border border-[#27272F] bg-[#18181F] px-4 py-3 text-sm text-white"
        >
          {notice}
        </div>
      )}

      {/* Creation Defaults */}
      <section className="space-y-4 rounded-xl border border-[#27272F] bg-[#111115] p-5">
        <h2 className="text-base font-semibold text-white">মাঙ্গা তৈরির ডিফল্ট পছন্দ</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="author-name" className="block text-xs font-medium text-[#A1A1AA]">
              লেখক / স্টুডিওর নাম (কভার পেজে দেখাবে)
            </label>
            <input
              id="author-name"
              type="text"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#27272F] bg-[#09090B] px-3.5 text-sm text-white focus:border-[#EF4444] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="default-pages" className="block text-xs font-medium text-[#A1A1AA]">
              ডিফল্ট গল্পের পৃষ্ঠা সংখ্যা
            </label>
            <select
              id="default-pages"
              value={defaultPageCount}
              onChange={(e) => setDefaultPageCount(Number(e.target.value))}
              className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#27272F] bg-[#09090B] px-3.5 text-sm text-white focus:border-[#EF4444] focus:outline-none"
            >
              {[2, 3, 4, 6, 8].map((n) => (
                <option key={n} value={n}>
                  {toBengaliDigits(n)} পৃষ্ঠা
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <span className="block text-xs font-medium text-[#A1A1AA]">ডিফল্ট আর্ট স্টাইল</span>
          <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(['pencil_sketch', 'professional_manga'] as MangaArtStyle[]).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setDefaultStyle(st)}
                className={`flex items-center justify-between rounded-lg border px-4 py-3 text-left text-sm transition-colors ${
                  defaultStyle === st
                    ? 'border-[#EF4444] bg-[#EF4444]/10 text-white'
                    : 'border-[#27272F] bg-[#09090B] text-[#A1A1AA] hover:text-white'
                }`}
              >
                <span className="font-medium">{ART_STYLE_META[st].labelBn}</span>
                {defaultStyle === st && <CheckCircle2 className="h-4 w-4 text-[#EF4444]" />}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="api-base-url" className="block text-xs font-medium text-[#A1A1AA]">
            ব্যাকএন্ড সার্ভার URL (ঐচ্ছিক — শুধু স্বতন্ত্র Android APK থেকে রিমোট সার্ভার ব্যবহারের জন্য)
          </label>
          <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
            <input
              id="api-base-url"
              type="url"
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              placeholder="খালি রাখুন (ডিফল্ট বিল্ট-ইন সার্ভার)"
              className="min-h-[42px] flex-1 rounded-lg border border-[#27272F] bg-[#09090B] px-3.5 text-sm text-white placeholder-[#52525B] focus:border-[#EF4444] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => void handleCheckServer()}
              className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-[#27272F] bg-[#18181F] px-4 text-xs font-medium text-white hover:border-[#3F3F4A] whitespace-nowrap"
            >
              {serverStatus === 'checking' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Server className="h-4 w-4" />
              )}
              সংযোগ পরীক্ষা
            </button>
          </div>
          {serverMessage && (
            <p
              className={`mt-2 text-xs ${
                serverStatus === 'ok' ? 'text-[#86EFAC]' : 'text-[#FCA5A5]'
              }`}
            >
              {serverMessage}
            </p>
          )}
        </div>

        <div className="pt-2">
          <button
            type="button"
            onClick={() => void handleSave()}
            className="min-h-[42px] rounded-lg bg-[#EF4444] px-5 text-sm font-semibold text-white hover:bg-[#DC2626]"
          >
            সেটিংস সংরক্ষণ করুন
          </button>
        </div>
      </section>

      {/* Local Storage & Backup */}
      <section className="space-y-4 rounded-xl border border-[#27272F] bg-[#111115] p-5">
        <div>
          <h2 className="text-base font-semibold text-white">লোকাল স্টোরেজ ও ব্যাকআপ</h2>
          <p className="mt-1 text-xs text-[#A1A1AA]">
            আপনার সব গল্প, অধ্যায়, মাঙ্গা বই ও ইলাস্ট্রেশন আপনার ডিভাইসের IndexedDB-তে নিরাপদে
            সংরক্ষিত থাকে।
          </p>
        </div>

        {storageInfo && (
          <div className="flex flex-wrap gap-x-6 gap-y-2 border-y border-[#1F1F27] py-3 text-sm text-[#D4D4D8] tabular-nums">
            <span>গল্প: {toBengaliDigits(storageInfo.storyCount)}</span>
            <span>মাঙ্গা বই: {toBengaliDigits(storageInfo.bookCount)}</span>
            <span>ব্যবহৃত জায়গা: {formatBytes(storageInfo.estimatedBytes)}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void handleExportBackup()}
            className="flex min-h-[42px] items-center gap-2 rounded-lg border border-[#27272F] bg-[#18181F] px-4 text-sm font-medium text-white hover:border-[#3F3F4A]"
          >
            <Download className="h-4 w-4" />
            ব্যাকআপ এক্সপোর্ট (JSON)
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex min-h-[42px] items-center gap-2 rounded-lg border border-[#27272F] bg-[#18181F] px-4 text-sm font-medium text-white hover:border-[#3F3F4A]"
          >
            <Upload className="h-4 w-4" />
            ব্যাকআপ ইমপোর্ট
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleImportFile(e)}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => setClearConfirmOpen(true)}
            className="flex min-h-[42px] items-center gap-2 rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 px-4 text-sm font-medium text-[#FCA5A5] hover:bg-[#EF4444]/20"
          >
            <Trash2 className="h-4 w-4" />
            সব ডেটা মুছে ফেলুন
          </button>
        </div>
      </section>

      {/* About Poran Golpo AI V1.0 */}
      <section className="rounded-xl border border-[#27272F] bg-[#111115] p-5 text-sm text-[#A1A1AA]">
        <h2 className="text-base font-semibold text-white">PORAN GOLPO AI — সংস্করণ ১.০</h2>
        <div className="mt-3 space-y-1.5 leading-relaxed">
          <p>
            <strong className="text-white">অ্যাপ্লিকেশন:</strong> Poran Golpo AI (শুধুমাত্র বাংলা
            মাঙ্গা বুক ক্রিয়েটর V1.0)
          </p>
          <p>
            <strong className="text-white">ডেভেলপার:</strong> Md Saiful Islam Poran
          </p>
          <p>
            <strong className="text-white">স্টুডিও:</strong> Poran Studio
          </p>
          <p>
            <strong className="text-white">আর্ট স্টাইল:</strong> পেন্সিল স্কেচ স্টাইল এবং প্রফেশনাল
            মাঙ্গা স্টাইল
          </p>
        </div>
      </section>

      <ConfirmModal
        open={clearConfirmOpen}
        danger
        title="সব সংরক্ষিত ডেটা মুছে ফেলবেন?"
        description="আপনার ডিভাইসে সংরক্ষিত সমস্ত বাংলা গল্প এবং মাঙ্গা বই স্থায়ীভাবে মুছে যাবে। আগে ব্যাকআপ JSON এক্সপোর্ট করে নিতে পারেন।"
        confirmLabel="সব মুছে ফেলুন"
        onCancel={() => setClearConfirmOpen(false)}
        onConfirm={() => {
          setClearConfirmOpen(false);
          void onClearAllData().then(async () => {
            setStorageInfo(await getStorageSummary());
            flash('সব লোকাল ডেটা মুছে ফেলা হয়েছে।');
          });
        }}
      />
    </div>
  );
};
