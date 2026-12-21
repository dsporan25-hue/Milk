import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  FileText,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { BengaliStory, StoryChapter } from '../types';
import { countWords, createId, formatBengaliDate, toBengaliDigits } from '../lib/bengaliUtils';
import { ConfirmModal } from './ConfirmModal';

interface StoryEditorViewProps {
  stories: BengaliStory[];
  activeStoryId: string | null;
  onSelectStory: (storyId: string | null) => void;
  onSaveStory: (story: BengaliStory) => Promise<void>;
  onDeleteStory: (storyId: string) => Promise<void>;
  onProceedToManga: (story: BengaliStory) => void;
}

function makeEmptyStory(): BengaliStory {
  return {
    id: createId('story'),
    title: '',
    description: '',
    characterNotes: '',
    chapters: [
      {
        id: createId('ch'),
        title: 'অধ্যায় ১',
        content: '',
        order: 0,
      },
    ],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

export const StoryEditorView: React.FC<StoryEditorViewProps> = ({
  stories,
  activeStoryId,
  onSelectStory,
  onSaveStory,
  onDeleteStory,
  onProceedToManga,
}) => {
  const [draft, setDraft] = useState<BengaliStory>(() => {
    const found = stories.find((s) => s.id === activeStoryId);
    return found ? structuredClone(found) : makeEmptyStory();
  });
  const [activeChapterId, setActiveChapterId] = useState<string>(draft.chapters[0]?.id || '');
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [validationMsg, setValidationMsg] = useState('');
  const [deleteTargetStory, setDeleteTargetStory] = useState<BengaliStory | null>(null);

  // Sync draft when switching story externally
  useEffect(() => {
    if (!activeStoryId) return;
    const found = stories.find((s) => s.id === activeStoryId);
    if (found && found.id !== draft.id) {
      const cloned = structuredClone(found);
      setDraft(cloned);
      setActiveChapterId(cloned.chapters[0]?.id || '');
      setSaveState('saved');
      setValidationMsg('');
    }
  }, [activeStoryId, stories, draft.id]);

  // Ensure active chapter points to a valid chapter
  const currentChapter =
    draft.chapters.find((c) => c.id === activeChapterId) || draft.chapters[0];

  const totalWords = draft.chapters.reduce((sum, ch) => sum + countWords(ch.content), 0);
  const totalChars = draft.chapters.reduce((sum, ch) => sum + ch.content.trim().length, 0);

  const handleSaveNow = async (storyToSave: BengaliStory = draft) => {
    if (!storyToSave.title.trim() && !storyToSave.chapters.some((c) => c.content.trim())) {
      setValidationMsg('সংরক্ষণ করতে গল্পের শিরোনাম অথবা কিছু বাংলা লেখা দিন।');
      return false;
    }
    setValidationMsg('');
    setSaveState('saving');
    try {
      const normalized: BengaliStory = {
        ...storyToSave,
        title: storyToSave.title.trim() || 'শিরোনামহীন বাংলা গল্প',
        updatedAt: Date.now(),
        chapters: storyToSave.chapters.map((ch, idx) => ({ ...ch, order: idx })),
      };
      await onSaveStory(normalized);
      setDraft(normalized);
      onSelectStory(normalized.id);
      setSaveState('saved');
      return true;
    } catch {
      setSaveState('error');
      return false;
    }
  };

  // Gentle debounced auto-save when user has entered a title & content
  useEffect(() => {
    if (!draft.title.trim() && !draft.chapters.some((c) => c.content.trim())) return;
    if (saveState === 'saving') return;
    const timer = window.setTimeout(() => {
      void onSaveStory({
        ...draft,
        title: draft.title.trim() || 'শিরোনামহীন বাংলা গল্প',
        updatedAt: Date.now(),
        chapters: draft.chapters.map((ch, idx) => ({ ...ch, order: idx })),
      })
        .then(() => {
          setSaveState('saved');
        })
        .catch(() => setSaveState('error'));
    }, 1500);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);

  const handleNewStory = () => {
    const fresh = makeEmptyStory();
    setDraft(fresh);
    setActiveChapterId(fresh.chapters[0].id);
    onSelectStory(null);
    setSaveState('idle');
    setValidationMsg('');
  };

  const updateChapter = (chapterId: string, patch: Partial<StoryChapter>) => {
    setSaveState('idle');
    setDraft((prev) => ({
      ...prev,
      chapters: prev.chapters.map((ch) => (ch.id === chapterId ? { ...ch, ...patch } : ch)),
    }));
  };

  const addChapter = () => {
    const nextIdx = draft.chapters.length + 1;
    const newCh: StoryChapter = {
      id: createId('ch'),
      title: `অধ্যায় ${toBengaliDigits(nextIdx)}`,
      content: '',
      order: nextIdx - 1,
    };
    setDraft((prev) => ({ ...prev, chapters: [...prev.chapters, newCh] }));
    setActiveChapterId(newCh.id);
    setSaveState('idle');
  };

  const deleteChapter = (chapterId: string) => {
    if (draft.chapters.length <= 1) return;
    const remaining = draft.chapters
      .filter((c) => c.id !== chapterId)
      .map((c, idx) => ({ ...c, order: idx }));
    setDraft((prev) => ({ ...prev, chapters: remaining }));
    if (activeChapterId === chapterId) {
      setActiveChapterId(remaining[0].id);
    }
    setSaveState('idle');
  };

  const moveChapter = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= draft.chapters.length) return;
    const next = [...draft.chapters];
    [next[index], next[target]] = [next[target], next[index]];
    setDraft((prev) => ({
      ...prev,
      chapters: next.map((c, idx) => ({ ...c, order: idx })),
    }));
    setSaveState('idle');
  };

  const handleCreateMangaClick = async () => {
    if (!draft.title.trim()) {
      setValidationMsg('মাঙ্গা তৈরি করতে প্রথমে গল্পের শিরোনাম লিখুন।');
      return;
    }
    if (totalChars < 30) {
      setValidationMsg('মাঙ্গা তৈরি করতে অনুগ্রহ করে কমপক্ষে ৩০ অক্ষরের বাংলা গল্প লিখুন।');
      return;
    }
    const ok = await handleSaveNow(draft);
    if (ok) {
      onProceedToManga({
        ...draft,
        title: draft.title.trim(),
        updatedAt: Date.now(),
      });
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#27272F] pb-5">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">বাংলা গল্প এডিটর</h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            আপনার বাংলা গল্প, অধ্যায় ও চরিত্রের বিবরণ লিখুন — প্রতিটি লেখা আপনার ডিভাইসে স্বয়ংক্রিয়ভাবে
            সংরক্ষিত থাকে।
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleNewStory}
            className="flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[#27272F] bg-[#14141A] px-3.5 py-2 text-sm font-medium text-white hover:border-[#3F3F4A] whitespace-nowrap"
          >
            <Plus className="h-4 w-4 text-[#EF4444]" />
            নতুন গল্প
          </button>
          <button
            type="button"
            onClick={() => void handleSaveNow()}
            className="flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[#27272F] bg-[#18181F] px-4 py-2 text-sm font-medium text-white hover:bg-[#22222B] whitespace-nowrap"
          >
            <Save className="h-4 w-4" />
            {saveState === 'saving'
              ? 'সংরক্ষণ হচ্ছে...'
              : saveState === 'saved'
                ? 'সংরক্ষিত'
                : 'সংরক্ষণ করুন'}
          </button>
          <button
            type="button"
            onClick={() => void handleCreateMangaClick()}
            className="red-cta-glow flex min-h-[42px] items-center gap-2 rounded-lg bg-[#EF4444] px-5 py-2 text-sm font-semibold text-white hover:bg-[#DC2626] whitespace-nowrap"
          >
            <Sparkles className="h-4 w-4" />
            Create Manga Book
          </button>
        </div>
      </div>

      {validationMsg && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 px-4 py-3 text-sm text-[#FCA5A5]"
        >
          {validationMsg}
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Saved Stories List */}
        <aside className="space-y-3 lg:col-span-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#D4D4D8]">
              সংরক্ষিত গল্প ({toBengaliDigits(stories.length)})
            </h2>
          </div>
          <div className="space-y-2">
            {stories.length === 0 ? (
              <div className="rounded-xl border border-[#27272F] bg-[#111115] p-4 text-xs text-[#A1A1AA]">
                কোনো গল্প এখনো সংরক্ষিত হয়নি। ডানপাশে আপনার প্রথম বাংলা গল্প লেখা শুরু করুন।
              </div>
            ) : (
              stories.map((story) => {
                const isSelected = story.id === draft.id;
                return (
                  <div
                    key={story.id}
                    className={`flex items-center justify-between gap-2 rounded-lg border p-3 transition-colors ${
                      isSelected
                        ? 'border-[#EF4444] bg-[#EF4444]/10'
                        : 'border-[#27272F] bg-[#111115] hover:border-[#3F3F4A]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        const cloned = structuredClone(story);
                        setDraft(cloned);
                        setActiveChapterId(cloned.chapters[0]?.id || '');
                        onSelectStory(story.id);
                        setSaveState('saved');
                        setValidationMsg('');
                      }}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="font-serif-bn truncate text-sm font-semibold text-white">
                        {story.title || 'শিরোনামহীন গল্প'}
                      </p>
                      <p className="mt-0.5 text-xs text-[#A1A1AA]">
                        {toBengaliDigits(story.chapters.length)} অধ্যায় ·{' '}
                        {formatBengaliDate(story.updatedAt)}
                      </p>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${story.title}`}
                      onClick={() => setDeleteTargetStory(story)}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#71717A] hover:bg-[#27272F] hover:text-[#EF4444]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* Main Editor Area */}
        <section className="space-y-5 lg:col-span-9">
          <div className="space-y-4 rounded-xl border border-[#27272F] bg-[#111115] p-5">
            <div>
              <label htmlFor="story-title" className="block text-xs font-medium text-[#A1A1AA]">
                গল্পের শিরোনাম (বাংলা ইউনিকোড)
              </label>
              <input
                id="story-title"
                type="text"
                value={draft.title}
                onChange={(e) => {
                  setDraft((prev) => ({ ...prev, title: e.target.value }));
                  setSaveState('idle');
                }}
                placeholder="যেমন: বর্ষার রাতের শেষ ট্রেন"
                className="font-serif-bn mt-1.5 w-full rounded-lg border border-[#27272F] bg-[#09090B] px-4 py-3 text-xl font-bold text-white placeholder-[#52525B] focus:border-[#EF4444] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="story-desc" className="block text-xs font-medium text-[#A1A1AA]">
                  সংক্ষিপ্ত বিবরণ (ঐচ্ছিক)
                </label>
                <textarea
                  id="story-desc"
                  rows={2}
                  value={draft.description}
                  onChange={(e) => {
                    setDraft((prev) => ({ ...prev, description: e.target.value }));
                    setSaveState('idle');
                  }}
                  placeholder="গল্পের মূল থিম, সময়কাল বা সংক্ষিপ্ত সারমর্ম লিখুন..."
                  className="mt-1.5 w-full resize-none rounded-lg border border-[#27272F] bg-[#09090B] px-3.5 py-2.5 text-sm text-white placeholder-[#52525B] focus:border-[#EF4444] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="char-notes" className="block text-xs font-medium text-[#A1A1AA]">
                  চরিত্রের চেহারার নোট (ধারাবাহিকতার জন্য ঐচ্ছিক)
                </label>
                <textarea
                  id="char-notes"
                  rows={2}
                  value={draft.characterNotes}
                  onChange={(e) => {
                    setDraft((prev) => ({ ...prev, characterNotes: e.target.value }));
                    setSaveState('idle');
                  }}
                  placeholder="যেমন: রাফি — ১৭ বছরের ছেলে, এলোমেলো কালো চুল, নীল পাঞ্জাবি..."
                  className="mt-1.5 w-full resize-none rounded-lg border border-[#27272F] bg-[#09090B] px-3.5 py-2.5 text-sm text-white placeholder-[#52525B] focus:border-[#EF4444] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Chapters Bar */}
          <div className="rounded-xl border border-[#27272F] bg-[#111115] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#27272F] pb-4">
              <div className="flex flex-wrap items-center gap-2">
                {draft.chapters.map((ch, idx) => {
                  const active = ch.id === currentChapter?.id;
                  return (
                    <div
                      key={ch.id}
                      className={`flex items-center rounded-lg border transition-colors ${
                        active
                          ? 'border-[#EF4444] bg-[#EF4444]/15 text-white'
                          : 'border-[#27272F] bg-[#18181F] text-[#A1A1AA] hover:text-white'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveChapterId(ch.id)}
                        className="px-3 py-1.5 text-xs font-semibold whitespace-nowrap"
                      >
                        {ch.title || `অধ্যায় ${toBengaliDigits(idx + 1)}`}
                      </button>
                      {active && draft.chapters.length > 1 && (
                        <div className="flex items-center border-l border-[#EF4444]/30 pr-1">
                          <button
                            type="button"
                            onClick={() => moveChapter(idx, -1)}
                            disabled={idx === 0}
                            aria-label="Move chapter earlier"
                            className="p-1 text-[#E4E4E7] disabled:opacity-30"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveChapter(idx, 1)}
                            disabled={idx === draft.chapters.length - 1}
                            aria-label="Move chapter later"
                            className="p-1 text-[#E4E4E7] disabled:opacity-30"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteChapter(ch.id)}
                            aria-label="Delete chapter"
                            className="p-1 text-[#FCA5A5] hover:text-[#EF4444]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
                <button
                  type="button"
                  onClick={addChapter}
                  className="flex items-center gap-1 rounded-lg border border-dashed border-[#3F3F4A] px-3 py-1.5 text-xs font-medium text-[#D4D4D8] hover:border-[#EF4444] hover:text-white whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" />
                  নতুন অধ্যায়
                </button>
              </div>
              <span className="tabular-nums text-xs text-[#A1A1AA]">
                {toBengaliDigits(totalWords)} শব্দ · {toBengaliDigits(totalChars)} অক্ষর
              </span>
            </div>

            {currentChapter && (
              <div className="mt-4 space-y-3">
                <input
                  type="text"
                  value={currentChapter.title}
                  onChange={(e) => updateChapter(currentChapter.id, { title: e.target.value })}
                  placeholder="অধ্যায়ের শিরোনাম"
                  className="w-full rounded-lg border border-[#27272F] bg-[#09090B] px-3.5 py-2 text-sm font-semibold text-white placeholder-[#52525B] focus:border-[#EF4444] focus:outline-none"
                />
                <textarea
                  value={currentChapter.content}
                  onChange={(e) => updateChapter(currentChapter.id, { content: e.target.value })}
                  rows={14}
                  placeholder="এখানে আপনার বাংলা গল্প লিখুন... চরিত্রদের সংলাপ, পরিবেশের বর্ণনা, আবেগ এবং ঘটনাগুলো স্পষ্টভাবে লিখলে AI আরও দারুণ মাঙ্গা দৃশ্য তৈরি করতে পারবে।"
                  className="w-full rounded-lg border border-[#27272F] bg-[#09090B] p-4 text-base leading-[1.85] text-[#FAFAFA] placeholder-[#52525B] focus:border-[#EF4444] focus:outline-none"
                />
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#A1A1AA]">
              <span className="flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5" />
                {saveState === 'error'
                  ? 'সংরক্ষণে সমস্যা হয়েছে — পুনরায় চেষ্টা করুন।'
                  : 'সমস্ত বাংলা ইউনিকোড লেখা লোকাল স্টোরেজে সুরক্ষিত থাকে।'}
              </span>
              {saveState === 'saved' && (
                <span className="text-[#D4D4D8]">সর্বশেষ সংরক্ষিত</span>
              )}
            </div>
          </div>
        </section>
      </div>

      <ConfirmModal
        open={Boolean(deleteTargetStory)}
        danger
        title="গল্প মুছে ফেলবেন?"
        description={`"${deleteTargetStory?.title || ''}" গল্পটি আপনার ডিভাইস থেকে স্থায়ীভাবে মুছে যাবে। আগে তৈরি করা মাঙ্গা বইগুলো লাইব্রেরিতে অক্ষত থাকবে।`}
        confirmLabel="মুছে ফেলুন"
        onCancel={() => setDeleteTargetStory(null)}
        onConfirm={() => {
          if (deleteTargetStory) {
            const targetId = deleteTargetStory.id;
            setDeleteTargetStory(null);
            void onDeleteStory(targetId).then(() => {
              if (draft.id === targetId) {
                handleNewStory();
              }
            });
          }
        }}
      />
    </div>
  );
};
