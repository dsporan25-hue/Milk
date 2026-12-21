import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Download,
  Image as ImageIcon,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Users,
} from 'lucide-react';
import {
  ART_STYLE_META,
  type AppSettings,
  type BubblePosition,
  type BubbleType,
  type CharacterProfile,
  type DialogueBubble,
  type MangaArtStyle,
  type MangaBook,
  type MangaPage,
  type MangaPanel,
} from '../types';
import { createId, toBengaliDigits } from '../lib/bengaliUtils';
import { generatePanelIllustration } from '../lib/mangaApi';
import { exportMangaBookAsPdf, exportSinglePageAsPng } from '../lib/mangaExporter';
import { ConfirmModal } from './ConfirmModal';

interface MangaBookEditorProps {
  book: MangaBook;
  settings: AppSettings;
  onBack: () => void;
  onSaveBook: (book: MangaBook) => Promise<void>;
}

type InspectorTab = 'dialogues' | 'panels' | 'characters';

const POSITION_OPTIONS: Array<{ value: BubblePosition; label: string }> = [
  { value: 'top-left', label: 'উপরে-বামে' },
  { value: 'top-center', label: 'উপরে-মাঝে' },
  { value: 'top-right', label: 'উপরে-ডানে' },
  { value: 'bottom-left', label: 'নিচে-বামে' },
  { value: 'bottom-center', label: 'নিচে-মাঝে' },
  { value: 'bottom-right', label: 'নিচে-ডানে' },
];

const BUBBLE_TYPE_OPTIONS: Array<{ value: BubbleType; label: string }> = [
  { value: 'speech', label: 'সংলাপ (Speech)' },
  { value: 'thought', label: 'ভাবনা (Thought)' },
  { value: 'shout', label: 'চিৎকার (Shout)' },
  { value: 'narration', label: 'বর্ণনা (Narration)' },
];

function bubblePositionClass(pos: BubblePosition): string {
  switch (pos) {
    case 'top-right':
      return 'top-2.5 right-2.5 items-end';
    case 'top-center':
      return 'top-2.5 left-1/2 -translate-x-1/2 items-center';
    case 'bottom-left':
      return 'bottom-2.5 left-2.5 items-start';
    case 'bottom-center':
      return 'bottom-2.5 left-1/2 -translate-x-1/2 items-center';
    case 'bottom-right':
      return 'bottom-2.5 right-2.5 items-end';
    default:
      return 'top-2.5 left-2.5 items-start';
  }
}

export const MangaBookEditor: React.FC<MangaBookEditorProps> = ({
  book: initialBook,
  settings,
  onBack,
  onSaveBook,
}) => {
  const [book, setBook] = useState<MangaBook>(() => structuredClone(initialBook));
  const [activePageIndex, setActivePageIndex] = useState(0);
  const [activePanelId, setActivePanelId] = useState<string>(
    initialBook.pages[1]?.panels[0]?.id || ''
  );
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('dialogues');
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [busyPanelId, setBusyPanelId] = useState<string | null>(null);
  const [busyPage, setBusyPage] = useState(false);
  const [exportingPdf, setExportingPdf] = useState<string | null>(null);
  const [exportingPng, setExportingPng] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [deletePageConfirm, setDeletePageConfirm] = useState<number | null>(null);

  const safePageIndex = Math.min(activePageIndex, Math.max(0, book.pages.length - 1));
  const currentPage: MangaPage = book.pages[safePageIndex];
  const currentPanel: MangaPanel | null =
    currentPage?.panels.find((p) => p.id === activePanelId) ||
    currentPage?.panels[0] ||
    null;

  const notify = (type: 'ok' | 'err', text: string) => {
    setStatusMsg({ type, text });
    window.setTimeout(() => setStatusMsg(null), 4500);
  };

  const commitBook = async (next: MangaBook, quiet = false) => {
    setSaving(true);
    try {
      const normalized: MangaBook = {
        ...next,
        updatedAt: Date.now(),
        pages: next.pages.map((p, idx) => ({ ...p, pageNumber: idx + 1 })),
      };
      await onSaveBook(normalized);
      setBook(normalized);
      setDirty(false);
      if (!quiet) notify('ok', 'পরিবর্তনগুলো সংরক্ষিত হয়েছে।');
    } catch {
      notify('err', 'সংরক্ষণে সমস্যা হয়েছে।');
    } finally {
      setSaving(false);
    }
  };

  const updateCurrentPage = (updater: (p: MangaPage) => MangaPage) => {
    setDirty(true);
    setBook((prev) => ({
      ...prev,
      pages: prev.pages.map((pg, idx) => (idx === safePageIndex ? updater(pg) : pg)),
    }));
  };

  const updatePanel = (panelId: string, updater: (p: MangaPanel) => MangaPanel) => {
    updateCurrentPage((pg) => ({
      ...pg,
      panels: pg.panels.map((pn) => (pn.id === panelId ? updater(pn) : pn)),
    }));
  };

  const movePage = (index: number, direction: -1 | 1) => {
    if (index === 0) return; // Cover stays page 1
    const target = index + direction;
    if (target < 1 || target >= book.pages.length) return;
    const nextPages = [...book.pages];
    [nextPages[index], nextPages[target]] = [nextPages[target], nextPages[index]];
    setBook((prev) => ({
      ...prev,
      pages: nextPages.map((p, i) => ({ ...p, pageNumber: i + 1 })),
    }));
    setActivePageIndex(target);
    setDirty(true);
  };

  const deletePage = (index: number) => {
    if (index === 0 || book.pages.length <= 2) return;
    const nextPages = book.pages
      .filter((_, i) => i !== index)
      .map((p, i) => ({ ...p, pageNumber: i + 1 }));
    setBook((prev) => ({ ...prev, pages: nextPages }));
    setActivePageIndex(Math.max(0, index - 1));
    setDirty(true);
  };

  const pickCharactersForPanel = (characterIds: string[]): CharacterProfile[] => {
    const matched = book.characters.filter((c) => characterIds.includes(c.id));
    return matched.length > 0 ? matched : book.characters.slice(0, 2);
  };

  const regenerateCover = async (overrideStyle?: MangaArtStyle) => {
    const targetStyle = overrideStyle || book.style;
    setBusyPanelId('cover');
    try {
      const res = await generatePanelIllustration(
        {
          promptEn: book.coverScenePromptEn,
          style: targetStyle,
          aspectRatio: '3:4',
          isCover: true,
          emotion: book.coverMood,
          characters: book.characters.slice(0, 3),
        },
        settings.customApiBaseUrl
      );
      const updated: MangaBook = {
        ...book,
        style: targetStyle,
        coverImageDataUrl: res.imageDataUrl,
        coverStatus: 'ready',
        coverError: undefined,
      };
      await commitBook(updated, true);
      notify('ok', 'কভার ইলাস্ট্রেশন পুনরায় তৈরি হয়েছে।');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'কভার তৈরি ব্যর্থ হয়েছে।';
      setBook((prev) => ({ ...prev, coverStatus: 'error', coverError: msg }));
      notify('err', msg);
    } finally {
      setBusyPanelId(null);
    }
  };

  const regenerateSinglePanel = async (
    panel: MangaPanel,
    overrideStyle?: MangaArtStyle
  ): Promise<boolean> => {
    const targetStyle = overrideStyle || book.style;
    setBusyPanelId(panel.id);
    try {
      const locDesc =
        book.locations.find((l) => l.nameBn === panel.locationNameBn)?.visualDescriptionEn || '';
      const res = await generatePanelIllustration(
        {
          promptEn: panel.imagePromptEn,
          style: targetStyle,
          aspectRatio: panel.aspectRatio,
          emotion: panel.emotion,
          cameraAngle: panel.cameraAngle,
          locationDescription: locDesc,
          characters: pickCharactersForPanel(panel.characterIds),
        },
        settings.customApiBaseUrl
      );
      const updated: MangaBook = {
        ...book,
        style: targetStyle,
        pages: book.pages.map((pg, idx) =>
          idx === safePageIndex
            ? {
                ...pg,
                panels: pg.panels.map((pn) =>
                  pn.id === panel.id
                    ? {
                        ...pn,
                        imageDataUrl: res.imageDataUrl,
                        generationStatus: 'ready',
                        errorMessage: undefined,
                      }
                    : pn
                ),
              }
            : pg
        ),
      };
      await commitBook(updated, true);
      notify('ok', 'প্যানেল ইলাস্ট্রেশন সফলভাবে আপডেট হয়েছে।');
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'প্যানেল তৈরি ব্যর্থ হয়েছে।';
      updatePanel(panel.id, (pn) => ({ ...pn, generationStatus: 'error', errorMessage: msg }));
      notify('err', msg);
      return false;
    } finally {
      setBusyPanelId(null);
    }
  };

  const regenerateWholePage = async () => {
    if (currentPage.pageType === 'cover') {
      await regenerateCover();
      return;
    }
    setBusyPage(true);
    let working = structuredClone(book);
    let okCount = 0;
    try {
      const page = working.pages[safePageIndex];
      for (const panel of page.panels) {
        const locDesc =
          working.locations.find((l) => l.nameBn === panel.locationNameBn)?.visualDescriptionEn ||
          '';
        const res = await generatePanelIllustration(
          {
            promptEn: panel.imagePromptEn,
            style: working.style,
            aspectRatio: panel.aspectRatio,
            emotion: panel.emotion,
            cameraAngle: panel.cameraAngle,
            locationDescription: locDesc,
            characters: working.characters.filter((c) => panel.characterIds.includes(c.id)),
          },
          settings.customApiBaseUrl
        );
        panel.imageDataUrl = res.imageDataUrl;
        panel.generationStatus = 'ready';
        panel.errorMessage = undefined;
        okCount += 1;
        setBook(structuredClone(working));
      }
      await commitBook(working, true);
      notify('ok', `এই পৃষ্ঠার ${toBengaliDigits(okCount)}টি প্যানেল পুনরায় তৈরি হয়েছে।`);
    } catch (err) {
      notify(
        'err',
        err instanceof Error ? err.message : 'পৃষ্ঠা পুনঃনির্মাণ ব্যর্থ হয়েছে।'
      );
    } finally {
      setBusyPage(false);
    }
  };

  const handleStyleSwitch = async (nextStyle: MangaArtStyle) => {
    if (nextStyle === book.style) return;
    const updated: MangaBook = { ...book, style: nextStyle };
    await commitBook(updated, true);
    notify(
      'ok',
      `আর্ট স্টাইল পরিবর্তিত হয়েছে: ${ART_STYLE_META[nextStyle].labelBn}। নতুন স্টাইলে ছবি পেতে যেকোনো প্যানেল বা পৃষ্ঠা পুনরায় তৈরি করুন।`
    );
  };

  const handleExportPng = async () => {
    setExportingPng(true);
    try {
      const fileName = await exportSinglePageAsPng(book, currentPage, safePageIndex + 1);
      notify('ok', `PNG এক্সপোর্ট সম্পন্ন: ${fileName}`);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'PNG এক্সপোর্ট ব্যর্থ হয়েছে।');
    } finally {
      setExportingPng(false);
    }
  };

  const handleExportPdf = async () => {
    setExportingPdf('প্রস্তুত হচ্ছে...');
    try {
      const fileName = await exportMangaBookAsPdf(book, (cur, total) => {
        setExportingPdf(`${toBengaliDigits(cur)}/${toBengaliDigits(total)}`);
      });
      notify('ok', `সম্পূর্ণ PDF বই ডাউনলোড সম্পন্ন: ${fileName}`);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'PDF এক্সপোর্ট ব্যর্থ হয়েছে।');
    } finally {
      setExportingPdf(null);
    }
  };

  const addDialogue = (panelId: string) => {
    const newBubble: DialogueBubble = {
      id: createId('dlg'),
      speakerBn: book.characters[0]?.nameBn || '',
      textBn: 'নতুন বাংলা সংলাপ...',
      type: 'speech',
      position: 'top-left',
    };
    updatePanel(panelId, (pn) => ({ ...pn, dialogues: [...pn.dialogues, newBubble] }));
  };

  const updateDialogue = (
    panelId: string,
    dialogueId: string,
    patch: Partial<DialogueBubble>
  ) => {
    updatePanel(panelId, (pn) => ({
      ...pn,
      dialogues: pn.dialogues.map((d) => (d.id === dialogueId ? { ...d, ...patch } : d)),
    }));
  };

  const removeDialogue = (panelId: string, dialogueId: string) => {
    updatePanel(panelId, (pn) => ({
      ...pn,
      dialogues: pn.dialogues.filter((d) => d.id !== dialogueId),
    }));
  };

  const updateCharacter = (charId: string, patch: Partial<CharacterProfile>) => {
    setDirty(true);
    setBook((prev) => ({
      ...prev,
      characters: prev.characters.map((c) => (c.id === charId ? { ...c, ...patch } : c)),
    }));
  };

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-4 px-4 pb-20 pt-4 sm:px-6">
      {/* Top Contextual Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#27272F] bg-[#111115] p-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg border border-[#27272F] bg-[#18181F] px-3 text-xs font-medium text-white hover:border-[#3F3F4A]"
          >
            <ArrowLeft className="h-4 w-4" />
            লাইব্রেরি
          </button>
          <input
            type="text"
            value={book.title}
            onChange={(e) => {
              setBook((prev) => ({ ...prev, title: e.target.value }));
              setDirty(true);
            }}
            className="font-serif-bn min-w-0 max-w-xs truncate rounded-md bg-transparent px-2 py-1 text-lg font-bold text-white focus:bg-[#09090B] focus:outline-none sm:max-w-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Style Switch */}
          <div className="inline-flex items-center rounded-lg border border-[#27272F] bg-[#09090B] p-0.5">
            {(['pencil_sketch', 'professional_manga'] as MangaArtStyle[]).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => void handleStyleSwitch(st)}
                className={`min-h-[34px] rounded-md px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  book.style === st
                    ? 'bg-[#EF4444] text-white'
                    : 'text-[#A1A1AA] hover:text-white'
                }`}
              >
                {st === 'pencil_sketch' ? 'পেন্সিল' : 'মাঙ্গা'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void handleExportPng()}
            disabled={exportingPng}
            className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#27272F] bg-[#18181F] px-3 text-xs font-medium text-white hover:border-[#3F3F4A] whitespace-nowrap disabled:opacity-60"
          >
            {exportingPng ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <ImageIcon className="h-3.5 w-3.5" />
            )}
            পৃষ্ঠা PNG
          </button>

          <button
            type="button"
            onClick={() => void handleExportPdf()}
            disabled={Boolean(exportingPdf)}
            className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#EF4444]/60 bg-[#EF4444]/15 px-3 text-xs font-semibold text-white hover:bg-[#EF4444]/25 whitespace-nowrap disabled:opacity-60"
          >
            {exportingPdf ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                PDF ({exportingPdf})
              </>
            ) : (
              <>
                <Download className="h-3.5 w-3.5" />
                সম্পূর্ণ PDF
              </>
            )}
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => void commitBook(book)}
            className="flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#EF4444] px-3.5 text-xs font-semibold text-white hover:bg-[#DC2626] whitespace-nowrap disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'সংরক্ষণ...' : dirty ? 'সেভ করুন*' : 'সংরক্ষিত'}
          </button>
        </div>
      </div>

      {statusMsg && (
        <div
          role="status"
          className={`flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm ${
            statusMsg.type === 'ok'
              ? 'border-[#27272F] bg-[#18181F] text-white'
              : 'border-[#EF4444]/40 bg-[#EF4444]/10 text-[#FCA5A5]'
          }`}
        >
          {statusMsg.type === 'err' && <AlertCircle className="h-4 w-4 shrink-0 text-[#EF4444]" />}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* 3-Column Studio Workspace */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Rail: Page Order & Thumbnails */}
        <aside className="space-y-2.5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold text-[#D4D4D8]">
              পৃষ্ঠাসমূহ ({toBengaliDigits(book.pages.length)})
            </h2>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-x-visible lg:pb-0">
            {book.pages.map((pg, idx) => {
              const selected = idx === safePageIndex;
              const thumbSrc =
                pg.pageType === 'cover' ? book.coverImageDataUrl : pg.panels[0]?.imageDataUrl;
              return (
                <div
                  key={pg.id}
                  className={`flex w-28 shrink-0 flex-col overflow-hidden rounded-lg border transition-colors lg:w-full ${
                    selected
                      ? 'border-[#EF4444] bg-[#EF4444]/10'
                      : 'border-[#27272F] bg-[#111115] hover:border-[#3F3F4A]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActivePageIndex(idx);
                      setActivePanelId(pg.panels[0]?.id || '');
                    }}
                    className="p-2 text-left"
                  >
                    <div className="aspect-[3/4] w-full overflow-hidden rounded bg-[#18181F]">
                      {thumbSrc ? (
                        <img
                          src={thumbSrc}
                          alt={`Page ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-[10px] text-[#71717A]">
                          খালি
                        </div>
                      )}
                    </div>
                    <p className="mt-1.5 truncate text-xs font-medium text-white">
                      {pg.pageType === 'cover'
                        ? 'কভার পেজ'
                        : pg.pageType === 'chapter'
                          ? `অধ্যায় (${toBengaliDigits(idx + 1)})`
                          : `পৃষ্ঠা ${toBengaliDigits(idx + 1)}`}
                    </p>
                  </button>
                  {idx > 0 && (
                    <div className="flex items-center justify-between border-t border-[#22222B] px-1.5 py-1">
                      <button
                        type="button"
                        disabled={idx <= 1}
                        onClick={() => movePage(idx, -1)}
                        aria-label="Move page up"
                        className="p-1 text-[#A1A1AA] hover:text-white disabled:opacity-25"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx >= book.pages.length - 1}
                        onClick={() => movePage(idx, 1)}
                        aria-label="Move page down"
                        className="p-1 text-[#A1A1AA] hover:text-white disabled:opacity-25"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={book.pages.length <= 2}
                        onClick={() => setDeletePageConfirm(idx)}
                        aria-label="Delete page"
                        className="p-1 text-[#FCA5A5] hover:text-[#EF4444] disabled:opacity-25"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </aside>

        {/* Center Canvas: Live Manga Page Sheet */}
        <section className="flex flex-col items-center lg:col-span-6">
          <div className="w-full max-w-[560px]">
            <div className="mb-2 flex items-center justify-between text-xs text-[#A1A1AA]">
              <span>
                {currentPage.pageType === 'cover'
                  ? 'কভার পেজ প্রিভিউ'
                  : currentPage.pageType === 'chapter'
                    ? 'অধ্যায় সূচনা পৃষ্ঠা'
                    : `মাঙ্গা পৃষ্ঠা ${toBengaliDigits(safePageIndex + 1)}`}
              </span>
              <button
                type="button"
                disabled={busyPage || busyPanelId !== null}
                onClick={() => void regenerateWholePage()}
                className="flex items-center gap-1.5 font-medium text-[#EF4444] hover:text-[#FF6B6B] disabled:opacity-50"
              >
                {busyPage ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                {currentPage.pageType === 'cover' ? 'কভার পুনঃনির্মাণ' : 'এই পৃষ্ঠা পুনঃনির্মাণ'}
              </button>
            </div>

            {currentPage.pageType === 'cover' ? (
              <div className="relative aspect-[3/4] w-full overflow-hidden rounded-md border border-[#27272F] bg-[#09090B] shadow-2xl">
                {book.coverImageDataUrl ? (
                  <img
                    src={book.coverImageDataUrl}
                    alt={book.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center">
                    <ImageIcon className="h-10 w-10 text-[#52525B]" />
                    <p className="text-sm text-[#A1A1AA]">
                      {book.coverError || 'কভার আর্ট এখনো তৈরি হয়নি।'}
                    </p>
                    <button
                      type="button"
                      disabled={busyPanelId === 'cover'}
                      onClick={() => void regenerateCover()}
                      className="rounded-lg bg-[#EF4444] px-4 py-2 text-xs font-semibold text-white"
                    >
                      {busyPanelId === 'cover' ? 'তৈরি হচ্ছে...' : 'কভার তৈরি করুন'}
                    </button>
                  </div>
                )}
                <div className="pointer-events-none absolute inset-y-0 left-0 w-2 bg-[#EF4444]" />
                <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-black/90 via-black/55 to-transparent px-6 pb-16 pt-7 text-center">
                  <p className="font-display text-xs font-bold tracking-wider text-[#EF4444]">
                    PORAN GOLPO AI · বাংলা মাঙ্গা বুক
                  </p>
                  <h2 className="font-serif-bn mt-2 text-3xl font-bold leading-tight text-white sm:text-4xl">
                    {book.title}
                  </h2>
                  {book.subtitleBn && (
                    <p className="mt-1.5 text-sm text-[#E4E4E7] line-clamp-2">{book.subtitleBn}</p>
                  )}
                </div>
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/70 to-transparent px-6 pb-6 pt-16 text-center">
                  <div className="mx-auto mb-3 h-0.5 w-16 bg-[#EF4444]" />
                  <p className="text-sm font-semibold text-white">রচনা: {book.authorName}</p>
                  <p className="mt-0.5 text-xs text-[#A1A1AA]">
                    {book.style === 'pencil_sketch' ? 'পেন্সিল স্কেচ সংস্করণ' : 'প্রফেশনাল মাঙ্গা সংস্করণ'} · Poran Studio
                  </p>
                </div>
              </div>
            ) : (
              /* Authentic Japanese Manga Print Sheet */
              <div className="flex aspect-[1240/1754] w-full flex-col rounded-md bg-[#FAF9F6] p-4 text-[#09090B] shadow-2xl sm:p-5">
                {currentPage.pageType === 'chapter' && (
                  <div className="mb-3 text-center">
                    <p className="text-[11px] font-semibold text-[#DC2626]">{book.title}</p>
                    <h2 className="font-serif-bn text-xl font-bold text-[#09090B] sm:text-2xl">
                      {currentPage.chapterTitleBn}
                    </h2>
                    <div className="mx-auto mt-1.5 h-0.5 w-20 bg-[#09090B]" />
                  </div>
                )}

                <div
                  className={`grid min-h-0 flex-1 gap-2.5 ${
                    currentPage.layout === 'splash' || currentPage.panels.length === 1
                      ? 'grid-cols-1 grid-rows-1'
                      : currentPage.layout === 'two-split' || currentPage.panels.length === 2
                        ? 'grid-cols-1 grid-rows-2'
                        : currentPage.layout === 'three-classic' || currentPage.panels.length === 3
                          ? 'grid-cols-2 grid-rows-[46%_54%]'
                          : 'grid-cols-2 grid-rows-2'
                  }`}
                >
                  {currentPage.panels.map((panel, pIdx) => {
                    const isActive = currentPanel?.id === panel.id;
                    const isThreeTop =
                      (currentPage.layout === 'three-classic' ||
                        currentPage.panels.length === 3) &&
                      pIdx === 0;
                    return (
                      <div
                        key={panel.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => setActivePanelId(panel.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') setActivePanelId(panel.id);
                        }}
                        className={`relative min-h-0 cursor-pointer overflow-hidden border-[3px] bg-[#ECECE8] transition-all ${
                          isThreeTop ? 'col-span-2' : ''
                        } ${isActive ? 'border-[#EF4444]' : 'border-[#09090B]'}`}
                      >
                        {panel.imageDataUrl ? (
                          <img
                            src={panel.imageDataUrl}
                            alt={panel.sceneSummaryBn}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 p-2 text-center">
                            {busyPanelId === panel.id ? (
                              <Loader2 className="h-6 w-6 animate-spin text-[#DC2626]" />
                            ) : (
                              <AlertCircle className="h-5 w-5 text-[#52525B]" />
                            )}
                            <p className="text-[11px] font-medium text-[#3F3F46]">
                              {panel.errorMessage
                                ? 'তৈরি ব্যর্থ হয়েছে'
                                : 'ইলাস্ট্রেশন তৈরি হয়নি'}
                            </p>
                          </div>
                        )}

                        {/* Rendered Bengali Unicode Speech Bubbles */}
                        {panel.dialogues.map((bubble) => (
                          <div
                            key={bubble.id}
                            className={`pointer-events-none absolute flex max-w-[66%] flex-col ${bubblePositionClass(
                              bubble.position
                            )}`}
                          >
                            <div
                              className={`px-2 py-1 text-[10px] leading-snug text-[#09090B] shadow sm:text-[11px] ${
                                bubble.type === 'narration'
                                  ? 'border border-[#09090B] bg-[#FFFCF0]/95 font-medium'
                                  : bubble.type === 'thought'
                                    ? 'rounded-2xl border border-dashed border-[#18181B] bg-white/95 font-medium'
                                    : bubble.type === 'shout'
                                      ? 'rounded-md border-2 border-[#09090B] bg-white font-bold'
                                      : 'rounded-2xl border-[1.5px] border-[#09090B] bg-white/95 font-semibold'
                              }`}
                            >
                              {bubble.speakerBn && bubble.type !== 'narration' && (
                                <span className="block text-[9px] font-bold text-[#DC2626]">
                                  {bubble.speakerBn}
                                </span>
                              )}
                              <span>{bubble.textBn}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>

                <div className="mt-2.5 flex items-center justify-between text-[11px] font-semibold text-[#3F3F46]">
                  <span className="truncate">{book.title}</span>
                  <span className="tabular-nums text-[#09090B]">
                    পৃষ্ঠা {toBengaliDigits(safePageIndex + 1)}
                  </span>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Right Inspector: Dialogues, Panels/Art, Character Consistency */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="grid grid-cols-3 rounded-lg border border-[#27272F] bg-[#111115] p-1">
            {(
              [
                { id: 'dialogues', label: 'সংলাপ' },
                { id: 'panels', label: 'প্যানেল' },
                { id: 'characters', label: 'চরিত্র' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setInspectorTab(tab.id)}
                className={`min-h-[36px] rounded-md text-xs font-semibold transition-colors ${
                  inspectorTab === tab.id
                    ? 'bg-[#EF4444] text-white'
                    : 'text-[#A1A1AA] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-[#27272F] bg-[#111115] p-4">
            {inspectorTab === 'dialogues' && (
              <div className="space-y-4">
                {currentPage.pageType === 'cover' ? (
                  <div className="space-y-3">
                    <label className="block text-xs font-medium text-[#A1A1AA]">
                      কভার শিরোনাম (বাংলা)
                    </label>
                    <input
                      type="text"
                      value={book.title}
                      onChange={(e) => {
                        setBook((prev) => ({ ...prev, title: e.target.value }));
                        setDirty(true);
                      }}
                      className="font-serif-bn w-full rounded-lg border border-[#27272F] bg-[#09090B] px-3 py-2 text-sm text-white focus:border-[#EF4444] focus:outline-none"
                    />
                    <label className="block text-xs font-medium text-[#A1A1AA]">উপ-শিরোনাম</label>
                    <input
                      type="text"
                      value={book.subtitleBn}
                      onChange={(e) => {
                        setBook((prev) => ({ ...prev, subtitleBn: e.target.value }));
                        setDirty(true);
                      }}
                      className="w-full rounded-lg border border-[#27272F] bg-[#09090B] px-3 py-2 text-sm text-white focus:border-[#EF4444] focus:outline-none"
                    />
                    <label className="block text-xs font-medium text-[#A1A1AA]">লেখকের নাম</label>
                    <input
                      type="text"
                      value={book.authorName}
                      onChange={(e) => {
                        setBook((prev) => ({ ...prev, authorName: e.target.value }));
                        setDirty(true);
                      }}
                      className="w-full rounded-lg border border-[#27272F] bg-[#09090B] px-3 py-2 text-sm text-white focus:border-[#EF4444] focus:outline-none"
                    />
                  </div>
                ) : !currentPanel ? (
                  <p className="text-sm text-[#A1A1AA]">একটি প্যানেল নির্বাচন করুন।</p>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-white">বাংলা সংলাপ ও বাবল</h3>
                      <button
                        type="button"
                        onClick={() => addDialogue(currentPanel.id)}
                        className="flex items-center gap-1 rounded-md border border-[#27272F] bg-[#18181F] px-2.5 py-1 text-xs font-medium text-white hover:border-[#EF4444]"
                      >
                        <Plus className="h-3.5 w-3.5 text-[#EF4444]" />
                        নতুন বাবল
                      </button>
                    </div>

                    {currentPanel.dialogues.length === 0 ? (
                      <p className="rounded-lg border border-dashed border-[#27272F] p-4 text-center text-xs text-[#A1A1AA]">
                        এই প্যানেলে এখনো কোনো সংলাপ নেই।
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {currentPanel.dialogues.map((dlg, di) => (
                          <div
                            key={dlg.id}
                            className="space-y-2.5 rounded-lg border border-[#27272F] bg-[#09090B] p-3"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold text-[#EF4444]">
                                বাবল {toBengaliDigits(di + 1)}
                              </span>
                              <button
                                type="button"
                                onClick={() => removeDialogue(currentPanel.id, dlg.id)}
                                className="text-[#71717A] hover:text-[#EF4444]"
                                aria-label="Remove bubble"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <input
                              type="text"
                              value={dlg.speakerBn}
                              onChange={(e) =>
                                updateDialogue(currentPanel.id, dlg.id, {
                                  speakerBn: e.target.value,
                                })
                              }
                              placeholder="চরিত্রের নাম (ঐচ্ছিক)"
                              className="w-full rounded border border-[#27272F] bg-[#111115] px-2.5 py-1.5 text-xs text-white focus:border-[#EF4444] focus:outline-none"
                            />
                            <textarea
                              rows={2}
                              value={dlg.textBn}
                              onChange={(e) =>
                                updateDialogue(currentPanel.id, dlg.id, { textBn: e.target.value })
                              }
                              className="w-full rounded border border-[#27272F] bg-[#111115] px-2.5 py-1.5 text-sm text-white focus:border-[#EF4444] focus:outline-none"
                            />
                            <div className="grid grid-cols-2 gap-2">
                              <select
                                value={dlg.type}
                                onChange={(e) =>
                                  updateDialogue(currentPanel.id, dlg.id, {
                                    type: e.target.value as BubbleType,
                                  })
                                }
                                className="rounded border border-[#27272F] bg-[#111115] px-2 py-1.5 text-xs text-white focus:border-[#EF4444] focus:outline-none"
                              >
                                {BUBBLE_TYPE_OPTIONS.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                              <select
                                value={dlg.position}
                                onChange={(e) =>
                                  updateDialogue(currentPanel.id, dlg.id, {
                                    position: e.target.value as BubblePosition,
                                  })
                                }
                                className="rounded border border-[#27272F] bg-[#111115] px-2 py-1.5 text-xs text-white focus:border-[#EF4444] focus:outline-none"
                              >
                                {POSITION_OPTIONS.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {inspectorTab === 'panels' && (
              <div className="space-y-4">
                {currentPage.pageType === 'cover' ? (
                  <div className="space-y-3">
                    <label className="block text-xs font-medium text-[#A1A1AA]">
                      কভার দৃশ্যের আর্ট নির্দেশনা (ইংরেজি প্রম্পট)
                    </label>
                    <textarea
                      rows={5}
                      value={book.coverScenePromptEn}
                      onChange={(e) => {
                        setBook((prev) => ({ ...prev, coverScenePromptEn: e.target.value }));
                        setDirty(true);
                      }}
                      className="w-full rounded-lg border border-[#27272F] bg-[#09090B] p-3 text-xs leading-relaxed text-white focus:border-[#EF4444] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={busyPanelId === 'cover'}
                      onClick={() => void regenerateCover()}
                      className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-[#EF4444] text-sm font-semibold text-white hover:bg-[#DC2626] disabled:opacity-60"
                    >
                      {busyPanelId === 'cover' ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <RefreshCw className="h-4 w-4" />
                      )}
                      কভার ইলাস্ট্রেশন পুনরায় তৈরি
                    </button>
                  </div>
                ) : !currentPanel ? (
                  <p className="text-sm text-[#A1A1AA]">সম্পাদনা করতে একটি প্যানেল নির্বাচন করুন।</p>
                ) : (
                  <div className="space-y-3">
                    {currentPage.pageType === 'chapter' && (
                      <div>
                        <label className="block text-xs font-medium text-[#A1A1AA]">
                          অধ্যায়ের শিরোনাম
                        </label>
                        <input
                          type="text"
                          value={currentPage.chapterTitleBn}
                          onChange={(e) =>
                            updateCurrentPage((pg) => ({
                              ...pg,
                              chapterTitleBn: e.target.value,
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-[#27272F] bg-[#09090B] px-3 py-2 text-sm text-white focus:border-[#EF4444] focus:outline-none"
                        />
                      </div>
                    )}
                    <div>
                      <label className="block text-xs font-medium text-[#A1A1AA]">
                        দৃশ্যের সারমর্ম (বাংলা)
                      </label>
                      <textarea
                        rows={2}
                        value={currentPanel.sceneSummaryBn}
                        onChange={(e) =>
                          updatePanel(currentPanel.id, (pn) => ({
                            ...pn,
                            sceneSummaryBn: e.target.value,
                          }))
                        }
                        className="mt-1 w-full rounded-lg border border-[#27272F] bg-[#09090B] p-2.5 text-sm text-white focus:border-[#EF4444] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#A1A1AA]">
                        ইলাস্ট্রেশন নির্দেশনা (ইংরেজি প্রম্পট)
                      </label>
                      <textarea
                        rows={4}
                        value={currentPanel.imagePromptEn}
                        onChange={(e) =>
                          updatePanel(currentPanel.id, (pn) => ({
                            ...pn,
                            imagePromptEn: e.target.value,
                          }))
                        }
                        className="mt-1 w-full rounded-lg border border-[#27272F] bg-[#09090B] p-2.5 text-xs leading-relaxed text-white focus:border-[#EF4444] focus:outline-none"
                      />
                    </div>
                    {currentPanel.errorMessage && (
                      <p className="rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 p-2.5 text-xs text-[#FCA5A5]">
                        {currentPanel.errorMessage}
                      </p>
                    )}
                    <button
                      type="button"
                      disabled={busyPanelId === currentPanel.id || busyPage}
                      onClick={() => void regenerateSinglePanel(currentPanel)}
                      className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-[#EF4444] text-sm font-semibold text-white hover:bg-[#DC2626] disabled:opacity-60"
                    >
                      {busyPanelId === currentPanel.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <RefreshCw className="h-4 w-4" />
                      )}
                      শুধু এই প্যানেল পুনরায় তৈরি
                    </button>
                  </div>
                )}
              </div>
            )}

            {inspectorTab === 'characters' && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
                  <Users className="h-4 w-4 text-[#EF4444]" />
                  <span>সবগুলো পৃষ্ঠায় চরিত্রের চেহারা একই রাখতে এই রেফারেন্স ব্যবহৃত হয়।</span>
                </div>
                {book.characters.length === 0 ? (
                  <p className="text-xs text-[#A1A1AA]">কোনো চরিত্র প্রোফাইল পাওয়া যায়নি।</p>
                ) : (
                  <div className="max-h-[460px] space-y-3 overflow-y-auto pr-1">
                    {book.characters.map((ch) => (
                      <div
                        key={ch.id}
                        className="space-y-2 rounded-lg border border-[#27272F] bg-[#09090B] p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="font-serif-bn text-sm font-bold text-white">{ch.nameBn}</h4>
                          <span className="text-[11px] text-[#A1A1AA]">{ch.role}</span>
                        </div>
                        <p className="text-[11px] leading-relaxed text-[#A1A1AA]">
                          মুখ: {ch.faceShape} · চুল: {ch.hairStyle} ({ch.hairLength}) · পোশাক:{' '}
                          {ch.clothing}
                        </p>
                        <textarea
                          rows={3}
                          value={ch.visualPromptAnchor}
                          onChange={(e) =>
                            updateCharacter(ch.id, { visualPromptAnchor: e.target.value })
                          }
                          className="w-full rounded border border-[#27272F] bg-[#111115] p-2 text-[11px] text-white focus:border-[#EF4444] focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>

      <ConfirmModal
        open={deletePageConfirm !== null}
        danger
        title="পৃষ্ঠাটি মুছে ফেলবেন?"
        description="এই পৃষ্ঠাটি এবং এর ভেতরের প্যানেল ও সংলাপগুলো বই থেকে স্থায়ীভাবে বাদ যাবে।"
        confirmLabel="মুছে ফেলুন"
        onCancel={() => setDeletePageConfirm(null)}
        onConfirm={() => {
          if (deletePageConfirm !== null) {
            deletePage(deletePageConfirm);
            setDeletePageConfirm(null);
          }
        }}
      />
    </div>
  );
};
