import React, { useCallback, useEffect, useState } from 'react';
import { BookOpen, Home, PenTool, Settings, Sparkles } from 'lucide-react';
import {
  APP_ASSETS,
  type AppSettings,
  type BengaliStory,
  type MangaArtStyle,
  type MangaBook,
  type NavTab,
} from './types';
import {
  clearAllLocalData,
  DEFAULT_SETTINGS,
  deleteMangaBook,
  deleteStory,
  listMangaBooks,
  listStories,
  loadSettings,
  renameMangaBook,
  saveMangaBook,
  saveSettings,
  saveStory,
} from './lib/mangaStorage';
import { HomeView } from './components/HomeView';
import { StoryEditorView } from './components/StoryEditorView';
import { MangaCreatorView } from './components/MangaCreatorView';
import { LibraryView } from './components/LibraryView';
import { SettingsView } from './components/SettingsView';
import { MangaBookEditor } from './components/MangaBookEditor';

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  labelBn: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'home', label: 'Home', labelBn: 'হোম', icon: Home },
  { id: 'write', label: 'Write Story', labelBn: 'গল্প', icon: PenTool },
  { id: 'create', label: 'Create Manga', labelBn: 'তৈরি', icon: Sparkles },
  { id: 'library', label: 'Library', labelBn: 'লাইব্রেরি', icon: BookOpen },
  { id: 'settings', label: 'Settings', labelBn: 'সেটিংস', icon: Settings },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [stories, setStories] = useState<BengaliStory[]>([]);
  const [books, setBooks] = useState<MangaBook[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [activeStoryId, setActiveStoryId] = useState<string | null>(null);
  const [editingBook, setEditingBook] = useState<MangaBook | null>(null);
  const [preferredStyle, setPreferredStyle] = useState<MangaArtStyle | undefined>(undefined);
  const [hydrated, setHydrated] = useState(false);

  const reloadAll = useCallback(async () => {
    const [loadedStories, loadedBooks, loadedSettings] = await Promise.all([
      listStories(),
      listMangaBooks(),
      loadSettings(),
    ]);
    setStories(loadedStories);
    setBooks(loadedBooks);
    setSettings(loadedSettings);
    setHydrated(true);
  }, []);

  useEffect(() => {
    void reloadAll();
  }, [reloadAll]);

  const handleSaveStory = useCallback(async (story: BengaliStory) => {
    await saveStory(story);
    const updated = await listStories();
    setStories(updated);
  }, []);

  const handleDeleteStory = useCallback(async (storyId: string) => {
    await deleteStory(storyId);
    const updated = await listStories();
    setStories(updated);
  }, []);

  const handleSaveBook = useCallback(async (book: MangaBook) => {
    await saveMangaBook(book);
    const updated = await listMangaBooks();
    setBooks(updated);
    setEditingBook((prev) => (prev && prev.id === book.id ? book : prev));
  }, []);

  const handleRenameBook = useCallback(async (bookId: string, newTitle: string) => {
    await renameMangaBook(bookId, newTitle);
    const updated = await listMangaBooks();
    setBooks(updated);
  }, []);

  const handleDeleteBook = useCallback(async (bookId: string) => {
    await deleteMangaBook(bookId);
    const updated = await listMangaBooks();
    setBooks(updated);
    setEditingBook((prev) => (prev && prev.id === bookId ? null : prev));
  }, []);

  const handleSaveSettings = useCallback(
    async (patch: Partial<Omit<AppSettings, 'key'>>) => {
      const next = await saveSettings(patch);
      setSettings(next);
    },
    []
  );

  const handleClearAll = useCallback(async () => {
    await clearAllLocalData();
    setStories([]);
    setBooks([]);
    setActiveStoryId(null);
    setEditingBook(null);
  }, []);

  const navigate = (tab: NavTab) => {
    setEditingBook(null);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="screentone-bg flex min-h-screen flex-col bg-[#09090B] text-[#FAFAFA]">
      {/* Desktop & Mobile Clean 3-Zone Top Bar */}
      <header className="pt-safe sticky top-0 z-40 border-b border-[#1E1E26] bg-[#09090B]/92 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-left"
          >
            <img
              src={APP_ASSETS.brandMark}
              alt="PORAN GOLPO AI"
              referrerPolicy="no-referrer"
              className="h-7 w-7 rounded object-cover"
            />
            <span className="font-display text-xl font-extrabold tracking-wide text-white">
              PORAN GOLPO AI
            </span>
          </button>

          {/* Zone 2: 5 Clean Single-Line Nav Links (Desktop) */}
          <nav className="hidden items-center gap-6 md:flex" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => {
              const isActive = !editingBook && activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive ? 'text-white' : 'text-[#A1A1AA] hover:text-white'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute inset-x-0 -bottom-[17px] h-0.5 bg-[#EF4444]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => {
                setPreferredStyle(undefined);
                navigate('create');
              }}
              className="min-h-[36px] rounded-lg bg-[#EF4444] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#DC2626] whitespace-nowrap shrink-0"
            >
              Create Manga Book
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 pb-20 md:pb-6">
        {!hydrated ? (
          <div className="flex min-h-[60vh] items-center justify-center text-sm text-[#A1A1AA]">
            PORAN GOLPO AI লোড হচ্ছে...
          </div>
        ) : editingBook ? (
          <MangaBookEditor
            book={editingBook}
            settings={settings}
            onBack={() => {
              setEditingBook(null);
              setActiveTab('library');
            }}
            onSaveBook={handleSaveBook}
          />
        ) : activeTab === 'home' ? (
          <HomeView
            stories={stories}
            books={books}
            onCreateNewStory={() => {
              setActiveStoryId(null);
              navigate('write');
            }}
            onOpenCreateManga={(style) => {
              setPreferredStyle(style);
              navigate('create');
            }}
            onOpenLibrary={() => navigate('library')}
            onOpenBook={(book) => setEditingBook(book)}
            onOpenStory={(story) => {
              setActiveStoryId(story.id);
              navigate('write');
            }}
          />
        ) : activeTab === 'write' ? (
          <StoryEditorView
            stories={stories}
            activeStoryId={activeStoryId}
            onSelectStory={setActiveStoryId}
            onSaveStory={handleSaveStory}
            onDeleteStory={handleDeleteStory}
            onProceedToManga={(story) => {
              setActiveStoryId(story.id);
              setPreferredStyle(undefined);
              navigate('create');
            }}
          />
        ) : activeTab === 'create' ? (
          <MangaCreatorView
            stories={stories}
            selectedStoryId={activeStoryId}
            settings={settings}
            preferredStyle={preferredStyle}
            onSelectStory={setActiveStoryId}
            onGoToWriteStory={() => navigate('write')}
            onSaveBook={handleSaveBook}
            onOpenGeneratedBook={(book) => setEditingBook(book)}
          />
        ) : activeTab === 'library' ? (
          <LibraryView
            books={books}
            onOpenBook={(book) => setEditingBook(book)}
            onRenameBook={handleRenameBook}
            onDeleteBook={handleDeleteBook}
            onOpenCreateManga={() => navigate('create')}
          />
        ) : (
          <SettingsView
            settings={settings}
            onSaveSettings={handleSaveSettings}
            onClearAllData={handleClearAll}
            onDataRestored={reloadAll}
          />
        )}
      </main>

      {/* Quiet Desktop Footer */}
      <footer className="hidden border-t border-[#1E1E26] py-5 text-center text-xs text-[#71717A] md:block">
        PORAN GOLPO AI V1.0 · Developed by Md Saiful Islam Poran · Poran Studio
      </footer>

      {/* Mobile Bottom Tab Bar (5 exact tabs, compact <= 60px) */}
      <nav
        aria-label="Mobile navigation"
        className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-[#1E1E26] bg-[#09090B]/95 backdrop-blur-md md:hidden"
      >
        <div className="grid h-14 grid-cols-5 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = !editingBook && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`flex h-full flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                  isActive ? 'text-[#EF4444]' : 'text-[#A1A1AA]'
                }`}
              >
                <Icon className="h-[18px] w-[18px]" />
                <span className="truncate">{item.labelBn}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
