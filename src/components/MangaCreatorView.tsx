import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  PenTool,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  ART_STYLE_META,
  type AppSettings,
  type BengaliStory,
  type CharacterProfile,
  type GenerationStepState,
  type MangaArtStyle,
  type MangaBook,
  type MangaPage,
  type MangaPanel,
} from '../types';
import { analyzeBengaliStory, generatePanelIllustration } from '../lib/mangaApi';
import { countWords, createId, toBengaliDigits } from '../lib/bengaliUtils';

interface MangaCreatorViewProps {
  stories: BengaliStory[];
  selectedStoryId: string | null;
  settings: AppSettings;
  preferredStyle?: MangaArtStyle;
  onSelectStory: (storyId: string) => void;
  onGoToWriteStory: () => void;
  onSaveBook: (book: MangaBook) => Promise<void>;
  onOpenGeneratedBook: (book: MangaBook) => void;
}

export const MangaCreatorView: React.FC<MangaCreatorViewProps> = ({
  stories,
  selectedStoryId,
  settings,
  preferredStyle,
  onSelectStory,
  onGoToWriteStory,
  onSaveBook,
  onOpenGeneratedBook,
}) => {
  const [style, setStyle] = useState<MangaArtStyle>(preferredStyle || settings.defaultStyle);
  const [targetPages, setTargetPages] = useState<number>(settings.defaultPageCount || 4);
  const [isGenerating, setIsGenerating] = useState(false);
  const [steps, setSteps] = useState<GenerationStepState[]>([]);
  const [progressText, setProgressText] = useState('');
  const [progressPct, setProgressPct] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [partialBook, setPartialBook] = useState<MangaBook | null>(null);
  const cancelRef = useRef(false);

  useEffect(() => {
    if (preferredStyle) setStyle(preferredStyle);
  }, [preferredStyle]);

  const activeStory =
    stories.find((s) => s.id === selectedStoryId) || stories[0] || null;

  const updateStep = (
    id: string,
    status: GenerationStepState['status'],
    detail?: string
  ) => {
    setSteps((prev) =>
      prev.map((s) => (s.id === id ? { ...s, status, detail: detail ?? s.detail } : s))
    );
  };

  const handleCancel = () => {
    cancelRef.current = true;
    setProgressText('বাতিল করা হচ্ছে...');
  };

  const handleCreateMangaBook = async () => {
    if (!activeStory) {
      setErrorMsg('মাঙ্গা তৈরি করতে প্রথমে একটি বাংলা গল্প নির্বাচন করুন অথবা লিখুন।');
      return;
    }
    const totalChars = activeStory.chapters.reduce((acc, c) => acc + c.content.trim().length, 0);
    if (totalChars < 30) {
      setErrorMsg('মাঙ্গা তৈরি করতে গল্পে কমপক্ষে ৩০ অক্ষরের বাংলা লেখা থাকতে হবে।');
      return;
    }

    cancelRef.current = false;
    setIsGenerating(true);
    setErrorMsg(null);
    setPartialBook(null);
    setProgressPct(5);
    setProgressText('বাংলা গল্প বিশ্লেষণ শুরু হচ্ছে...');

    const initialSteps: GenerationStepState[] = [
      { id: 'analyze', labelBn: 'সম্পূর্ণ বাংলা গল্প বিশ্লেষণ ও দৃশ্য বিভাজন', status: 'active' },
      { id: 'characters', labelBn: 'চরিত্রের চেহারা ও ধারাবাহিকতা রেফারেন্স তৈরি', status: 'pending' },
      { id: 'cover', labelBn: 'মাঙ্গা বইয়ের কভার পেজ ইলাস্ট্রেশন তৈরি', status: 'pending' },
      { id: 'panels', labelBn: 'প্রতিটি দৃশ্যের মাঙ্গা প্যানেল ইলাস্ট্রেশন তৈরি', status: 'pending' },
      { id: 'assemble', labelBn: 'বাংলা সংলাপ বাবল ও সম্পূর্ণ বই সংরক্ষণ', status: 'pending' },
    ];
    setSteps(initialSteps);

    try {
      // 1. Analyze story with Gemini
      const plan = await analyzeBengaliStory(
        {
          title: activeStory.title,
          description: activeStory.description,
          characterNotes: activeStory.characterNotes,
          style,
          targetPages,
          chapters: activeStory.chapters,
        },
        settings.customApiBaseUrl
      );

      if (cancelRef.current) {
        setIsGenerating(false);
        setProgressText('তৈরি প্রক্রিয়া বাতিল করা হয়েছে।');
        return;
      }

      updateStep('analyze', 'done', `${toBengaliDigits(plan.pages.length)}টি পৃষ্ঠা পরিকল্পিত`);
      updateStep(
        'characters',
        'done',
        `${toBengaliDigits(plan.characters.length)}টি চরিত্রের রেফারেন্স প্রস্তুত`
      );
      setProgressPct(22);

      // Build initial MangaBook structure with cover page as page 1
      const coverPage: MangaPage = {
        id: createId('page'),
        pageNumber: 1,
        pageType: 'cover',
        chapterTitleBn: plan.storyTitleBn || activeStory.title,
        layout: 'splash',
        panels: [],
      };

      const storyPages: MangaPage[] = plan.pages.map((pg, idx) => ({
        id: createId('page'),
        pageNumber: idx + 2,
        pageType: pg.pageType,
        chapterTitleBn: pg.chapterTitleBn || `অধ্যায় ১`,
        layout: pg.layout,
        panels: pg.panels.map((pn) => ({
          id: pn.id || createId('panel'),
          sceneSummaryBn: pn.sceneSummaryBn,
          imagePromptEn: pn.imagePromptEn,
          characterIds: Array.isArray(pn.characterIds) ? pn.characterIds : [],
          locationNameBn: pn.locationNameBn || '',
          emotion: pn.emotion || '',
          cameraAngle: pn.cameraAngle || '',
          aspectRatio: pn.aspectRatio || '4:3',
          generationStatus: 'idle',
          dialogues: (pn.dialogues || []).map((d) => ({
            id: createId('dlg'),
            speakerBn: d.speakerBn || '',
            textBn: d.textBn || '',
            type: d.type || 'speech',
            position: d.position || 'top-left',
          })),
        })),
      }));

      const book: MangaBook = {
        id: createId('book'),
        storyId: activeStory.id,
        title: plan.storyTitleBn || activeStory.title,
        subtitleBn: plan.subtitleBn || activeStory.description,
        description: activeStory.description,
        style,
        coverMood: plan.coverMood || '',
        coverScenePromptEn: plan.coverScenePromptEn,
        coverStatus: 'generating',
        characters: plan.characters,
        locations: plan.locations || [],
        pages: [coverPage, ...storyPages],
        authorName: settings.authorName || 'Poran Studio',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      setPartialBook(book);
      await onSaveBook(book);

      // Helper to resolve matching character consistency sheets
      const pickCharacters = (ids: string[]): CharacterProfile[] => {
        if (!ids || ids.length === 0) return book.characters.slice(0, 2);
        const matched = book.characters.filter((c) => ids.includes(c.id));
        return matched.length > 0 ? matched : book.characters.slice(0, 2);
      };

      const findLocationDesc = (locName: string) =>
        book.locations.find((l) => l.nameBn === locName)?.visualDescriptionEn || '';

      // 2. Generate Cover Page artwork
      updateStep('cover', 'active', 'কভার আর্ট আঁকা হচ্ছে...');
      setProgressText('মাঙ্গা বইয়ের কভার পেজ তৈরি হচ্ছে...');
      let failedImages = 0;
      let totalImages = 1 + storyPages.reduce((sum, p) => sum + p.panels.length, 0);
      let completedImages = 0;

      try {
        const coverRes = await generatePanelIllustration(
          {
            promptEn: book.coverScenePromptEn,
            style,
            aspectRatio: '3:4',
            isCover: true,
            emotion: book.coverMood,
            characters: book.characters.slice(0, 3),
          },
          settings.customApiBaseUrl
        );
        book.coverImageDataUrl = coverRes.imageDataUrl;
        book.coverStatus = 'ready';
        updateStep('cover', 'done', 'কভার প্রস্তুত');
      } catch (err) {
        failedImages += 1;
        book.coverStatus = 'error';
        book.coverError = err instanceof Error ? err.message : 'কভার তৈরি ব্যর্থ হয়েছে।';
        updateStep('cover', 'error', 'কভার তৈরি ব্যর্থ (এডিটরে পুনরায় চেষ্টা করুন)');
      }

      completedImages += 1;
      setProgressPct(22 + Math.round((completedImages / totalImages) * 70));
      setPartialBook({ ...book });
      await onSaveBook({ ...book });

      // 3. Generate every scene panel illustration sequentially with progress
      updateStep('panels', 'active', `০/${toBengaliDigits(totalImages - 1)} প্যানেল প্রস্তুত`);

      for (let pi = 1; pi < book.pages.length; pi++) {
        const page = book.pages[pi];
        for (let ni = 0; ni < page.panels.length; ni++) {
          if (cancelRef.current) {
            break;
          }
          const panel: MangaPanel = page.panels[ni];
          panel.generationStatus = 'generating';
          setProgressText(
            `পৃষ্ঠা ${toBengaliDigits(pi + 1)}, প্যানেল ${toBengaliDigits(ni + 1)} তৈরি হচ্ছে (${toBengaliDigits(completedImages)}/${toBengaliDigits(totalImages - 1)})...`
          );
          setPartialBook(structuredClone(book));

          try {
            const imgRes = await generatePanelIllustration(
              {
                promptEn: panel.imagePromptEn,
                style,
                aspectRatio: panel.aspectRatio,
                emotion: panel.emotion,
                cameraAngle: panel.cameraAngle,
                locationDescription: findLocationDesc(panel.locationNameBn),
                characters: pickCharacters(panel.characterIds),
              },
              settings.customApiBaseUrl
            );
            panel.imageDataUrl = imgRes.imageDataUrl;
            panel.generationStatus = 'ready';
            panel.errorMessage = undefined;
          } catch (err) {
            failedImages += 1;
            panel.generationStatus = 'error';
            panel.errorMessage =
              err instanceof Error ? err.message : 'ইলাস্ট্রেশন তৈরি ব্যর্থ হয়েছে।';
          }

          completedImages += 1;
          const panelDone = completedImages - 1;
          updateStep(
            'panels',
            'active',
            `${toBengaliDigits(panelDone)}/${toBengaliDigits(totalImages - 1)} প্যানেল সম্পন্ন`
          );
          setProgressPct(22 + Math.round((completedImages / totalImages) * 70));
          setPartialBook(structuredClone(book));
          await onSaveBook(structuredClone(book));
        }
        if (cancelRef.current) break;
      }

      if (failedImages > 0 && failedImages === totalImages) {
        updateStep('panels', 'error', 'সবগুলো ছবি তৈরি ব্যর্থ হয়েছে');
        updateStep('assemble', 'error', 'AI ইমেজ সেবা থেকে ছবি পাওয়া যায়নি');
        setErrorMsg(
          book.coverError ||
            'AI ইমেজ সেবা থেকে ছবি তৈরি করা যায়নি। দয়া করে API key/কোটা পরীক্ষা করে আবার চেষ্টা করুন।'
        );
        setProgressPct(100);
        setIsGenerating(false);
        return;
      }

      updateStep(
        'panels',
        failedImages > 0 ? 'error' : 'done',
        failedImages > 0
          ? `${toBengaliDigits(failedImages)}টি ছবি ব্যর্থ হয়েছে — এডিটরে পুনরায় তৈরি করতে পারবেন`
          : 'সবগুলো প্যানেল ইলাস্ট্রেশন তৈরি সম্পন্ন'
      );

      updateStep('assemble', 'active', 'লাইব্রেরিতে সংরক্ষণ হচ্ছে...');
      book.updatedAt = Date.now();
      await onSaveBook(structuredClone(book));
      updateStep('assemble', 'done', 'সম্পূর্ণ বাংলা মাঙ্গা বুক সংরক্ষিত');
      setProgressPct(100);
      setProgressText('আপনার বাংলা মাঙ্গা বুক প্রস্তুত!');
      setIsGenerating(false);

      // Open the generated book in the Manga Book Editor
      onOpenGeneratedBook(structuredClone(book));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'মাঙ্গা বই তৈরিতে অজানা সমস্যা হয়েছে।';
      setErrorMsg(msg);
      setSteps((prev) =>
        prev.map((s) => (s.status === 'active' ? { ...s, status: 'error', detail: msg } : s))
      );
      setIsGenerating(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <div className="border-b border-[#27272F] pb-5">
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Create Manga Book</h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          বাংলা গল্প নির্বাচন করুন, দুটি মাঙ্গা আর্ট স্টাইলের মধ্যে একটি বেছে নিন এবং AI দিয়ে
          সম্পূর্ণ বাংলা মাঙ্গা বই তৈরি করুন।
        </p>
      </div>

      {/* Step 1: Story Selection */}
      <section className="space-y-3 rounded-xl border border-[#27272F] bg-[#111115] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-white">১. বাংলা গল্প নির্বাচন করুন</h2>
          <button
            type="button"
            onClick={onGoToWriteStory}
            className="flex items-center gap-1.5 text-xs font-medium text-[#EF4444] hover:text-[#FF6B6B]"
          >
            <PenTool className="h-3.5 w-3.5" />
            নতুন গল্প লিখুন
          </button>
        </div>

        {stories.length === 0 ? (
          <div className="flex flex-col items-start justify-between gap-4 rounded-lg border border-dashed border-[#3F3F4A] bg-[#09090B] p-5 sm:flex-row sm:items-center">
            <p className="text-sm text-[#A1A1AA]">
              আপনার কোনো সংরক্ষিত বাংলা গল্প নেই। প্রথমে গল্প লিখে সংরক্ষণ করুন।
            </p>
            <button
              type="button"
              onClick={onGoToWriteStory}
              className="min-h-[40px] rounded-lg bg-[#EF4444] px-4 text-xs font-semibold text-white hover:bg-[#DC2626] whitespace-nowrap"
            >
              গল্প লিখুন
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <select
              value={activeStory?.id || ''}
              onChange={(e) => onSelectStory(e.target.value)}
              disabled={isGenerating}
              className="min-h-[46px] w-full rounded-lg border border-[#27272F] bg-[#09090B] px-3.5 py-2 text-sm font-medium text-white focus:border-[#EF4444] focus:outline-none disabled:opacity-60"
            >
              {stories.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title} ({toBengaliDigits(s.chapters.length)} অধ্যায় ·{' '}
                  {toBengaliDigits(
                    s.chapters.reduce((sum, ch) => sum + countWords(ch.content), 0)
                  )}{' '}
                  শব্দ)
                </option>
              ))}
            </select>
            {activeStory && (
              <p className="line-clamp-2 text-xs leading-relaxed text-[#A1A1AA]">
                {activeStory.description ||
                  activeStory.chapters[0]?.content.slice(0, 180) ||
                  'গল্পের বিবরণ নেই'}
              </p>
            )}
          </div>
        )}
      </section>

      {/* Step 2: Select Exactly Two Art Styles */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold text-white">২. মাঙ্গা আর্ট স্টাইল নির্বাচন করুন</h2>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {(['pencil_sketch', 'professional_manga'] as MangaArtStyle[]).map((styleKey) => {
            const meta = ART_STYLE_META[styleKey];
            const selected = style === styleKey;
            return (
              <button
                key={styleKey}
                type="button"
                disabled={isGenerating}
                onClick={() => setStyle(styleKey)}
                className={`flex flex-col overflow-hidden rounded-xl border text-left transition-all sm:flex-row ${
                  selected
                    ? 'border-[#EF4444] bg-[#EF4444]/10 shadow-[0_0_24px_rgba(239,68,68,0.16)]'
                    : 'border-[#27272F] bg-[#111115] hover:border-[#3F3F4A]'
                } disabled:opacity-60`}
              >
                <div className="relative h-48 w-full shrink-0 overflow-hidden bg-[#18181F] sm:h-auto sm:w-36">
                  <img
                    src={meta.previewImage}
                    alt={meta.labelEn}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#EF4444]">{meta.labelEn}</span>
                      {selected && <CheckCircle2 className="h-4 w-4 text-[#EF4444]" />}
                    </div>
                    <h3 className="mt-1 text-lg font-bold text-white">{meta.labelBn}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1AA]">
                      {meta.shortDescBn}
                    </p>
                  </div>
                  <p className="mt-3 text-xs font-medium text-[#D4D4D8]">
                    {selected ? 'নির্বাচিত স্টাইল' : 'নির্বাচন করতে ট্যাপ করুন'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Step 3: Book Length */}
      <section className="flex flex-col justify-between gap-4 rounded-xl border border-[#27272F] bg-[#111115] p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-semibold text-white">৩. গল্পের পৃষ্ঠা সংখ্যা (কভার ও অধ্যায় ছাড়া)</h2>
          <p className="mt-1 text-xs text-[#A1A1AA]">
            বেশি পৃষ্ঠা নির্বাচন করলে বিস্তারিত প্যানেল তৈরি হবে, তবে ইমেজ জেনারেশনে সময় বেশি লাগবে।
          </p>
        </div>
        <div className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#27272F] bg-[#09090B] p-1">
          {[2, 3, 4, 6, 8].map((count) => (
            <button
              key={count}
              type="button"
              disabled={isGenerating}
              onClick={() => setTargetPages(count)}
              className={`min-h-[38px] min-w-[44px] rounded-md px-3 text-sm font-semibold tabular-nums transition-colors ${
                targetPages === count
                  ? 'bg-[#EF4444] text-white'
                  : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              {toBengaliDigits(count)}
            </button>
          ))}
        </div>
      </section>

      {/* Action CTA */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={isGenerating || !activeStory}
          onClick={() => void handleCreateMangaBook()}
          className="red-cta-glow flex min-h-[50px] items-center justify-center gap-2 rounded-lg bg-[#EF4444] px-8 py-3 text-base font-semibold text-white transition-all hover:bg-[#DC2626] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isGenerating ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              মাঙ্গা বুক তৈরি হচ্ছে...
            </>
          ) : (
            <>
              <Sparkles className="h-5 w-5" />
              Create Manga Book
            </>
          )}
        </button>

        {isGenerating && (
          <button
            type="button"
            onClick={handleCancel}
            className="min-h-[50px] rounded-lg border border-[#27272F] bg-[#18181F] px-5 text-sm font-medium text-[#E4E4E7] hover:bg-[#22222B]"
          >
            বাতিল করুন
          </button>
        )}

        {partialBook && !isGenerating && (
          <button
            type="button"
            onClick={() => onOpenGeneratedBook(partialBook)}
            className="flex min-h-[50px] items-center gap-2 rounded-lg border border-[#EF4444]/50 bg-[#EF4444]/10 px-5 text-sm font-semibold text-white hover:bg-[#EF4444]/20"
          >
            <RotateCcw className="h-4 w-4" />
            এডিটরে খুলুন ও ব্যর্থ ছবি পুনরায় তৈরি করুন
          </button>
        )}
      </div>

      {/* Error Message */}
      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-[#EF4444]/50 bg-[#EF4444]/10 p-4 text-sm text-[#FCA5A5]"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#EF4444]" />
          <div>
            <p className="font-semibold text-white">তৈরি প্রক্রিয়ায় সমস্যা হয়েছে</p>
            <p className="mt-1 leading-relaxed">{errorMsg}</p>
          </div>
        </div>
      )}

      {/* Real-time Generation Progress */}
      {steps.length > 0 && (
        <section className="space-y-4 rounded-xl border border-[#27272F] bg-[#111115] p-5">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm font-medium text-white">{progressText}</p>
            <span className="tabular-nums text-sm font-semibold text-[#EF4444]">
              {toBengaliDigits(progressPct)}%
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#1E1E26]">
            <div
              className="h-full bg-[#EF4444] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <ul className="divide-y divide-[#1F1F27]">
            {steps.map((step) => (
              <li key={step.id} className="flex items-start justify-between gap-4 py-3 text-sm">
                <div className="flex items-center gap-3">
                  {step.status === 'active' && (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#EF4444]" />
                  )}
                  {step.status === 'done' && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#22C55E]" />
                  )}
                  {step.status === 'error' && (
                    <AlertCircle className="h-4 w-4 shrink-0 text-[#EF4444]" />
                  )}
                  {step.status === 'pending' && (
                    <span className="h-4 w-4 shrink-0 rounded-full border border-[#3F3F46]" />
                  )}
                  <span
                    className={
                      step.status === 'pending' ? 'text-[#71717A]' : 'font-medium text-white'
                    }
                  >
                    {step.labelBn}
                  </span>
                </div>
                {step.detail && (
                  <span className="text-right text-xs text-[#A1A1AA]">{step.detail}</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};
