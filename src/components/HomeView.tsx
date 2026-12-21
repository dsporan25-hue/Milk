import React from 'react';
import { ArrowRight, BookOpen, PenTool, Sparkles } from 'lucide-react';
import { APP_ASSETS, ART_STYLE_META, type BengaliStory, type MangaArtStyle, type MangaBook } from '../types';
import { formatBengaliDate, toBengaliDigits } from '../lib/bengaliUtils';

interface HomeViewProps {
  stories: BengaliStory[];
  books: MangaBook[];
  onCreateNewStory: () => void;
  onOpenCreateManga: (preferredStyle?: MangaArtStyle) => void;
  onOpenLibrary: () => void;
  onOpenBook: (book: MangaBook) => void;
  onOpenStory: (story: BengaliStory) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  stories,
  books,
  onCreateNewStory,
  onOpenCreateManga,
  onOpenLibrary,
  onOpenBook,
  onOpenStory,
}) => {
  const recentBooks = books.slice(0, 4);
  const recentStories = stories.slice(0, 3);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-12 px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      {/* Hero Split Section */}
      <section className="grid grid-cols-1 items-stretch gap-8 border-b border-[#27272F] pb-12 lg:grid-cols-12">
        <div className="flex flex-col justify-center lg:col-span-6">
          <p className="text-xs font-medium tracking-wide text-[#EF4444]">
            PORAN GOLPO AI · সংস্করণ ১.০ · Poran Studio
          </p>
          <h1 className="font-serif-bn text-balance mt-4 text-3xl font-bold leading-[1.22] text-white sm:text-4xl lg:text-5xl">
            আপনার বাংলা গল্পকে রূপ দিন আসল মাঙ্গা বইয়ে
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-[#A1A1AA]">
            গল্প লিখুন, পেন্সিল স্কেচ অথবা প্রফেশনাল মাঙ্গা স্টাইল বেছে নিন। AI প্রতিটি দৃশ্য ও
            চরিত্রের ধারাবাহিকতা বজায় রেখে ইলাস্ট্রেশন তৈরি করবে এবং স্পষ্ট বাংলা ইউনিকোড সংলাপসহ
            সম্পূর্ণ মাঙ্গা বুক সাজিয়ে দেবে।
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onOpenCreateManga()}
              className="red-cta-glow flex min-h-[46px] items-center gap-2 rounded-lg bg-[#EF4444] px-6 py-2.5 text-sm font-semibold text-white transition-all hover:bg-[#DC2626] whitespace-nowrap"
            >
              <Sparkles className="h-4 w-4" />
              Create Manga Book
            </button>
            <button
              type="button"
              onClick={onCreateNewStory}
              className="flex min-h-[46px] items-center gap-2 rounded-lg border border-[#27272F] bg-[#14141A] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:border-[#3F3F4A] hover:bg-[#1B1B23] whitespace-nowrap"
            >
              <PenTool className="h-4 w-4 text-[#EF4444]" />
              নতুন গল্প লিখুন
            </button>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[#1F1F26] pt-5 text-sm text-[#A1A1AA]">
            <span className="tabular-nums">
              সংরক্ষিত গল্প: <strong className="font-semibold text-white">{toBengaliDigits(stories.length)}</strong>
            </span>
            <span aria-hidden="true" className="text-[#3F3F46]">·</span>
            <span className="tabular-nums">
              মাঙ্গা বই: <strong className="font-semibold text-white">{toBengaliDigits(books.length)}</strong>
            </span>
            <span aria-hidden="true" className="text-[#3F3F46]">·</span>
            <span>শুধুমাত্র বাংলা সংস্করণ (V1.0)</span>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-xl border border-[#27272F] bg-[#111115] lg:col-span-6">
          <img
            src={APP_ASSETS.heroStudio}
            alt="Monochrome manga artist desk drawing a rainy Bengali village scene with ink nibs"
            referrerPolicy="no-referrer"
            className="h-64 w-full object-cover sm:h-80 lg:h-full lg:min-h-[360px]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/85 via-transparent to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 flex items-end justify-between p-5">
            <div>
              <p className="text-xs font-medium text-[#E4E4E7]">দৃশ্যপট বিশ্লেষণ ও প্যানেল আর্ট</p>
              <p className="mt-0.5 text-sm font-semibold text-white">
                কভার পেজ · অধ্যায় · সংলাপ বাবল · PDF এক্সপোর্ট
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Two Exclusive V1.0 Art Styles */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-white">দুটি বিশেষ মাঙ্গা আর্ট স্টাইল</h2>
            <p className="mt-1 text-sm text-[#A1A1AA]">
              মাঙ্গা বই তৈরির আগে আপনার গল্পের আবহ অনুযায়ী যেকোনো একটি স্টাইল নির্বাচন করুন।
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {(['pencil_sketch', 'professional_manga'] as MangaArtStyle[]).map((styleKey) => {
            const meta = ART_STYLE_META[styleKey];
            return (
              <div
                key={styleKey}
                className="group flex flex-col overflow-hidden rounded-xl border border-[#27272F] bg-[#111115] transition-colors hover:border-[#EF4444]/60 sm:flex-row"
              >
                <div className="relative h-56 w-full shrink-0 overflow-hidden bg-[#18181F] sm:h-auto sm:w-44">
                  <img
                    src={meta.previewImage}
                    alt={meta.labelEn}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <p className="text-xs font-medium text-[#EF4444]">{meta.labelEn}</p>
                    <h3 className="mt-1 text-xl font-bold text-white">{meta.labelBn}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">{meta.shortDescBn}</p>
                    <ul className="mt-3 space-y-1 text-xs text-[#D4D4D8]">
                      {meta.featuresBn.map((item) => (
                        <li key={item}>— {item}</li>
                      ))}
                    </ul>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenCreateManga(styleKey)}
                    className="mt-5 flex min-h-[40px] w-fit items-center gap-1.5 text-sm font-semibold text-white transition-colors hover:text-[#EF4444]"
                  >
                    এই স্টাইলে তৈরি করুন
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recently Created Manga Books */}
      <section className="space-y-5">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-2xl font-bold text-white">সাম্প্রতিক মাঙ্গা বই</h2>
          <button
            type="button"
            onClick={onOpenLibrary}
            className="flex items-center gap-1.5 text-sm font-medium text-[#EF4444] hover:text-[#FF6B6B] whitespace-nowrap"
          >
            আমার মাঙ্গা লাইব্রেরি
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {recentBooks.length === 0 ? (
          <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-[#27272F] bg-[#111115] p-6 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-base font-semibold text-white">এখনো কোনো মাঙ্গা বই তৈরি হয়নি</h3>
              <p className="mt-1 text-sm text-[#A1A1AA]">
                প্রথমে একটি বাংলা গল্প লিখুন, তারপর “Create Manga Book” বাটনে ক্লিক করে আপনার প্রথম
                মাঙ্গা তৈরি করুন।
              </p>
            </div>
            <button
              type="button"
              onClick={onCreateNewStory}
              className="flex min-h-[42px] items-center gap-2 rounded-lg bg-[#18181F] border border-[#27272F] px-4 py-2 text-sm font-medium text-white hover:border-[#EF4444]/60 whitespace-nowrap"
            >
              <PenTool className="h-4 w-4 text-[#EF4444]" />
              গল্প লেখা শুরু করুন
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
            {recentBooks.map((book) => (
              <button
                key={book.id}
                type="button"
                onClick={() => onOpenBook(book)}
                className="group flex flex-col overflow-hidden rounded-xl border border-[#27272F] bg-[#111115] text-left transition-colors hover:border-[#EF4444]/60"
              >
                <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#18181F]">
                  {book.coverImageDataUrl ? (
                    <img
                      src={book.coverImageDataUrl}
                      alt={book.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center">
                      <BookOpen className="h-8 w-8 text-[#52525B]" />
                      <span className="mt-2 font-serif-bn text-sm font-semibold text-[#D4D4D8] line-clamp-2">
                        {book.title}
                      </span>
                    </div>
                  )}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/80 to-transparent" />
                </div>
                <div className="p-3.5">
                  <h3 className="font-serif-bn truncate text-base font-semibold text-white">
                    {book.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#A1A1AA] truncate">
                    {book.style === 'pencil_sketch' ? 'পেন্সিল স্কেচ' : 'প্রফেশনাল মাঙ্গা'} ·{' '}
                    {toBengaliDigits(book.pages.length)} পৃষ্ঠা · {formatBengaliDate(book.updatedAt)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Saved Drafts Quick Resume */}
      {recentStories.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-white">সংরক্ষিত বাংলা গল্পসমূহ</h2>
          <div className="divide-y divide-[#27272F] rounded-xl border border-[#27272F] bg-[#111115]">
            {recentStories.map((story) => (
              <div
                key={story.id}
                className="flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-[#16161C]"
              >
                <div className="min-w-0">
                  <h3 className="font-serif-bn truncate text-base font-semibold text-white">
                    {story.title || 'শিরোনামহীন গল্প'}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#A1A1AA]">
                    {toBengaliDigits(story.chapters.length)}টি অধ্যায় ·{' '}
                    {formatBengaliDate(story.updatedAt)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenStory(story)}
                  className="min-h-[38px] rounded-lg border border-[#27272F] bg-[#18181F] px-3.5 py-1.5 text-xs font-medium text-white hover:border-[#EF4444]/60 whitespace-nowrap"
                >
                  সম্পাদনা
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
