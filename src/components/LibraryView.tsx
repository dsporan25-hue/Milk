import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Download,
  Edit3,
  Loader2,
  Pencil,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { MangaArtStyle, MangaBook } from '../types';
import { formatBengaliDate, toBengaliDigits } from '../lib/bengaliUtils';
import { exportMangaBookAsPdf } from '../lib/mangaExporter';
import { ConfirmModal } from './ConfirmModal';

interface LibraryViewProps {
  books: MangaBook[];
  onOpenBook: (book: MangaBook) => void;
  onRenameBook: (bookId: string, newTitle: string) => Promise<void>;
  onDeleteBook: (bookId: string) => Promise<void>;
  onOpenCreateManga: () => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  books,
  onOpenBook,
  onRenameBook,
  onDeleteBook,
  onOpenCreateManga,
}) => {
  const [filter, setFilter] = useState<'all' | MangaArtStyle>('all');
  const [search, setSearch] = useState('');
  const [renameTarget, setRenameTarget] = useState<MangaBook | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<MangaBook | null>(null);
  const [exportingId, setExportingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const filteredBooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return books.filter((b) => {
      if (filter !== 'all' && b.style !== filter) return false;
      if (q && !b.title.toLowerCase().includes(q) && !b.description.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [books, filter, search]);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => setToast(null), 4000);
  };

  const handleExportPdf = async (book: MangaBook) => {
    setExportingId(book.id);
    try {
      const fileName = await exportMangaBookAsPdf(book);
      showToast('ok', `PDF এক্সপোর্ট সম্পন্ন: ${fileName}`);
    } catch (err) {
      showToast(
        'err',
        err instanceof Error ? err.message : 'PDF এক্সপোর্ট ব্যর্থ হয়েছে।'
      );
    } finally {
      setExportingId(null);
    }
  };

  const handleConfirmRename = async () => {
    if (!renameTarget || !renameValue.trim()) return;
    await onRenameBook(renameTarget.id, renameValue.trim());
    setRenameTarget(null);
    setRenameValue('');
    showToast('ok', 'বইয়ের নাম আপডেট হয়েছে।');
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#27272F] pb-5">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">My Manga Library</h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            আমার মাঙ্গা লাইব্রেরি — আপনার সংরক্ষিত সব বাংলা মাঙ্গা বই এখানে পুনরায় খুলুন, সম্পাদনা
            করুন এবং PDF হিসেবে ডাউনলোড করুন।
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenCreateManga}
          className="red-cta-glow flex min-h-[42px] items-center gap-2 rounded-lg bg-[#EF4444] px-4 py-2 text-sm font-semibold text-white hover:bg-[#DC2626] whitespace-nowrap"
        >
          <Sparkles className="h-4 w-4" />
          নতুন মাঙ্গা তৈরি
        </button>
      </div>

      {toast && (
        <div
          role="status"
          className={`rounded-lg border px-4 py-3 text-sm ${
            toast.type === 'ok'
              ? 'border-[#27272F] bg-[#18181F] text-white'
              : 'border-[#EF4444]/40 bg-[#EF4444]/10 text-[#FCA5A5]'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Filters & Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex items-center gap-1 rounded-lg border border-[#27272F] bg-[#111115] p-1">
          {(
            [
              { id: 'all', label: `সবগুলো (${toBengaliDigits(books.length)})` },
              { id: 'professional_manga', label: 'প্রফেশনাল মাঙ্গা' },
              { id: 'pencil_sketch', label: 'পেন্সিল স্কেচ' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-[#EF4444] text-white'
                  : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="বইয়ের নাম খুঁজুন..."
            className="min-h-[42px] w-full rounded-lg border border-[#27272F] bg-[#111115] pl-9 pr-3.5 text-sm text-white placeholder-[#71717A] focus:border-[#EF4444] focus:outline-none"
          />
        </div>
      </div>

      {/* Books Grid */}
      {filteredBooks.length === 0 ? (
        <div className="rounded-xl border border-[#27272F] bg-[#111115] px-6 py-16 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-[#52525B]" />
          <h2 className="mt-4 text-lg font-semibold text-white">
            {books.length === 0 ? 'আপনার লাইব্রেরি এখনো খালি' : 'কোনো মিল পাওয়া যায়নি'}
          </h2>
          <p className="mt-2 text-sm text-[#A1A1AA]">
            {books.length === 0
              ? 'একটি বাংলা গল্প থেকে আপনার প্রথম মাঙ্গা বই তৈরি করলে সেটি এখানে স্থায়ীভাবে সংরক্ষিত হবে।'
              : 'অন্য নাম বা স্টাইল ফিল্টার দিয়ে আবার খুঁজে দেখুন।'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredBooks.map((book) => (
            <article
              key={book.id}
              className="flex flex-col overflow-hidden rounded-xl border border-[#27272F] bg-[#111115] transition-colors hover:border-[#3F3F4A]"
            >
              <button
                type="button"
                onClick={() => onOpenBook(book)}
                className="relative aspect-[4/3] w-full overflow-hidden bg-[#18181F] text-left"
              >
                {book.coverImageDataUrl ? (
                  <img
                    src={book.coverImageDataUrl}
                    alt={book.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center">
                    <BookOpen className="h-9 w-9 text-[#52525B]" />
                    <span className="mt-2 font-serif-bn text-sm font-semibold text-[#D4D4D8]">
                      {book.title}
                    </span>
                  </div>
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                <span className="absolute bottom-3 left-3 text-xs font-medium text-white">
                  {toBengaliDigits(book.pages.length)} পৃষ্ঠা
                </span>
              </button>

              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <h2 className="font-serif-bn truncate text-lg font-bold text-white">
                    {book.title}
                  </h2>
                  <p className="mt-1 text-xs text-[#A1A1AA]">
                    {book.style === 'pencil_sketch' ? 'পেন্সিল স্কেচ স্টাইল' : 'প্রফেশনাল মাঙ্গা স্টাইল'} ·{' '}
                    {formatBengaliDate(book.updatedAt)}
                  </p>
                  {book.description && (
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#A1A1AA]">
                      {book.description}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#22222A] pt-3.5">
                  <button
                    type="button"
                    onClick={() => onOpenBook(book)}
                    className="flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#EF4444] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#DC2626] whitespace-nowrap"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    খুলুন / সম্পাদনা
                  </button>
                  <button
                    type="button"
                    disabled={exportingId === book.id}
                    onClick={() => void handleExportPdf(book)}
                    aria-label={`Download ${book.title} as PDF`}
                    title="PDF ডাউনলোড"
                    className="flex min-h-[38px] items-center justify-center rounded-lg border border-[#27272F] bg-[#18181F] px-2.5 text-xs font-medium text-white hover:border-[#EF4444]/60 disabled:opacity-60"
                  >
                    {exportingId === book.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRenameTarget(book);
                      setRenameValue(book.title);
                    }}
                    aria-label={`Rename ${book.title}`}
                    title="নাম পরিবর্তন"
                    className="flex min-h-[38px] items-center justify-center rounded-lg border border-[#27272F] bg-[#18181F] px-2.5 text-white hover:border-[#3F3F4A]"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(book)}
                    aria-label={`Delete ${book.title}`}
                    title="মুছে ফেলুন"
                    className="flex min-h-[38px] items-center justify-center rounded-lg border border-[#27272F] bg-[#18181F] px-2.5 text-[#FCA5A5] hover:border-[#EF4444] hover:text-[#EF4444]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Rename Modal */}
      {renameTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setRenameTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-[#27272F] bg-[#111115] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold text-white">বইয়ের নাম পরিবর্তন করুন</h3>
            <input
              type="text"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              autoFocus
              className="font-serif-bn mt-4 w-full rounded-lg border border-[#27272F] bg-[#09090B] px-3.5 py-2.5 text-base text-white focus:border-[#EF4444] focus:outline-none"
            />
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                className="min-h-[40px] rounded-lg border border-[#27272F] bg-[#18181F] px-4 text-sm text-[#E4E4E7]"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmRename()}
                className="min-h-[40px] rounded-lg bg-[#EF4444] px-4 text-sm font-semibold text-white hover:bg-[#DC2626]"
              >
                সংরক্ষণ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        danger
        title="মাঙ্গা বইটি মুছে ফেলবেন?"
        description={`"${deleteTarget?.title || ''}" বইটি এবং এর সমস্ত তৈরি করা প্যানেল ইলাস্ট্রেশন আপনার ডিভাইস থেকে স্থায়ীভাবে মুছে যাবে।`}
        confirmLabel="মুছে ফেলুন"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            const id = deleteTarget.id;
            setDeleteTarget(null);
            void onDeleteBook(id).then(() => showToast('ok', 'বইটি মুছে ফেলা হয়েছে।'));
          }
        }}
      />
    </div>
  );
};
