import { openDB, type IDBPDatabase } from 'idb';
import type { AppSettings, BengaliStory, MangaBook } from '../types';

interface PoranGolpoSchema {
  stories: { key: string; value: BengaliStory };
  mangaBooks: { key: string; value: MangaBook };
  settings: { key: string; value: AppSettings };
}

const DB_NAME = 'poran-golpo-ai-db';
const DB_VERSION = 1;

export const DEFAULT_SETTINGS: AppSettings = {
  key: 'app_settings',
  defaultStyle: 'professional_manga',
  defaultPageCount: 4,
  authorName: 'Poran Studio',
  customApiBaseUrl: '',
  uiLanguage: 'bilingual',
};

let dbPromise: Promise<IDBPDatabase<PoranGolpoSchema>> | null = null;

function getDb(): Promise<IDBPDatabase<PoranGolpoSchema>> {
  if (!dbPromise) {
    dbPromise = openDB<PoranGolpoSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('stories')) {
          db.createObjectStore('stories', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('mangaBooks')) {
          db.createObjectStore('mangaBooks', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'key' });
        }
      },
    });
  }
  return dbPromise;
}

// ---- Stories ----
export async function listStories(): Promise<BengaliStory[]> {
  const db = await getDb();
  const all = await db.getAll('stories');
  return all.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getStory(id: string): Promise<BengaliStory | undefined> {
  const db = await getDb();
  return db.get('stories', id);
}

export async function saveStory(story: BengaliStory): Promise<void> {
  const db = await getDb();
  await db.put('stories', { ...story, updatedAt: Date.now() });
}

export async function deleteStory(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('stories', id);
}

// ---- Manga Books ----
export async function listMangaBooks(): Promise<MangaBook[]> {
  const db = await getDb();
  const all = await db.getAll('mangaBooks');
  return all.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getMangaBook(id: string): Promise<MangaBook | undefined> {
  const db = await getDb();
  return db.get('mangaBooks', id);
}

export async function saveMangaBook(book: MangaBook): Promise<void> {
  const db = await getDb();
  await db.put('mangaBooks', { ...book, updatedAt: Date.now() });
}

export async function deleteMangaBook(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('mangaBooks', id);
}

export async function renameMangaBook(id: string, newTitle: string): Promise<MangaBook | null> {
  const db = await getDb();
  const existing = await db.get('mangaBooks', id);
  if (!existing) return null;
  const updated: MangaBook = {
    ...existing,
    title: newTitle.trim(),
    updatedAt: Date.now(),
  };
  await db.put('mangaBooks', updated);
  return updated;
}

// ---- Settings ----
export async function loadSettings(): Promise<AppSettings> {
  try {
    const db = await getDb();
    const stored = await db.get('settings', 'app_settings');
    if (stored) {
      return { ...DEFAULT_SETTINGS, ...stored, key: 'app_settings' };
    }
  } catch (err) {
    console.warn('[PoranGolpoAI] Failed to load settings:', err);
  }
  return { ...DEFAULT_SETTINGS };
}

export async function saveSettings(partial: Partial<Omit<AppSettings, 'key'>>): Promise<AppSettings> {
  const current = await loadSettings();
  const next: AppSettings = { ...current, ...partial, key: 'app_settings' };
  const db = await getDb();
  await db.put('settings', next);
  return next;
}

// ---- Storage Info & Backup ----
export async function getStorageSummary(): Promise<{
  storyCount: number;
  bookCount: number;
  estimatedBytes: number;
  quotaBytes: number | null;
}> {
  const [stories, books] = await Promise.all([listStories(), listMangaBooks()]);
  let estimatedBytes = 0;
  try {
    estimatedBytes += new Blob([JSON.stringify(stories)]).size;
    estimatedBytes += new Blob([JSON.stringify(books)]).size;
  } catch {
    estimatedBytes = 0;
  }

  let quotaBytes: number | null = null;
  if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
    try {
      const est = await navigator.storage.estimate();
      quotaBytes = est.quota ?? null;
      if (est.usage && est.usage > estimatedBytes) {
        estimatedBytes = est.usage;
      }
    } catch {
      quotaBytes = null;
    }
  }

  return {
    storyCount: stories.length,
    bookCount: books.length,
    estimatedBytes,
    quotaBytes,
  };
}

export interface FullBackupPayload {
  app: 'PORAN GOLPO AI';
  version: '1.0.0';
  exportedAt: string;
  stories: BengaliStory[];
  mangaBooks: MangaBook[];
  settings: AppSettings;
}

export async function exportFullBackup(): Promise<string> {
  const [stories, mangaBooks, settings] = await Promise.all([
    listStories(),
    listMangaBooks(),
    loadSettings(),
  ]);
  const payload: FullBackupPayload = {
    app: 'PORAN GOLPO AI',
    version: '1.0.0',
    exportedAt: new Date().toISOString(),
    stories,
    mangaBooks,
    settings,
  };
  return JSON.stringify(payload, null, 2);
}

export async function importFullBackup(jsonText: string): Promise<{
  storiesRestored: number;
  booksRestored: number;
}> {
  const parsed = JSON.parse(jsonText) as Partial<FullBackupPayload>;
  if (parsed.app !== 'PORAN GOLPO AI' || !Array.isArray(parsed.stories) || !Array.isArray(parsed.mangaBooks)) {
    throw new Error('অবৈধ ব্যাকআপ ফাইল। অনুগ্রহ করে PORAN GOLPO AI থেকে এক্সপোর্ট করা JSON ফাইল নির্বাচন করুন।');
  }
  const db = await getDb();
  const tx = db.transaction(['stories', 'mangaBooks', 'settings'], 'readwrite');
  for (const story of parsed.stories) {
    if (story && typeof story.id === 'string' && typeof story.title === 'string') {
      await tx.objectStore('stories').put(story);
    }
  }
  for (const book of parsed.mangaBooks) {
    if (book && typeof book.id === 'string' && typeof book.title === 'string' && Array.isArray(book.pages)) {
      await tx.objectStore('mangaBooks').put(book);
    }
  }
  if (parsed.settings && typeof parsed.settings === 'object') {
    await tx.objectStore('settings').put({ ...DEFAULT_SETTINGS, ...parsed.settings, key: 'app_settings' });
  }
  await tx.done;
  return {
    storiesRestored: parsed.stories.length,
    booksRestored: parsed.mangaBooks.length,
  };
}

export async function clearAllLocalData(): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(['stories', 'mangaBooks'], 'readwrite');
  await tx.objectStore('stories').clear();
  await tx.objectStore('mangaBooks').clear();
  await tx.done;
}
