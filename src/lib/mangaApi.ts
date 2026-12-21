import type {
  BubblePosition,
  BubbleType,
  CharacterProfile,
  MangaArtStyle,
  PageLayoutType,
  PanelAspectRatio,
  StoryChapter,
  StoryLocation,
} from '../types';

export interface AnalyzedPanelPlan {
  id: string;
  sceneSummaryBn: string;
  imagePromptEn: string;
  characterIds: string[];
  locationNameBn: string;
  emotion: string;
  cameraAngle: string;
  aspectRatio: PanelAspectRatio;
  dialogues: Array<{
    speakerBn: string;
    textBn: string;
    type: BubbleType;
    position: BubblePosition;
  }>;
}

export interface AnalyzedPagePlan {
  pageNumber: number;
  pageType: 'chapter' | 'story';
  chapterTitleBn: string;
  layout: PageLayoutType;
  panels: AnalyzedPanelPlan[];
}

export interface StoryAnalysisPlan {
  storyTitleBn: string;
  subtitleBn: string;
  coverScenePromptEn: string;
  coverMood: string;
  characters: CharacterProfile[];
  locations: StoryLocation[];
  pages: AnalyzedPagePlan[];
}

export interface ServerHealthResponse {
  ok: boolean;
  service: string;
  version: string;
  studio: string;
  aiConfigured: boolean;
  textModel: string;
  imageModel: string;
}

function buildApiUrl(apiPath: string, customBaseUrl?: string): string {
  const cleaned = (customBaseUrl || '').trim().replace(/\/+$/, '');
  if (cleaned && /^https?:\/\//i.test(cleaned)) {
    return `${cleaned}${apiPath}`;
  }
  return apiPath;
}

async function fetchJsonWithTimeout<T>(
  url: string,
  options: RequestInit,
  timeoutMs = 120_000
): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, { ...options, signal: controller.signal });
    let data: unknown = null;
    try {
      data = await resp.json();
    } catch {
      data = null;
    }
    if (!resp.ok) {
      const serverMsg =
        data && typeof data === 'object' && 'error' in data && typeof (data as { error: unknown }).error === 'string'
          ? (data as { error: string }).error
          : `সার্ভার ত্রুটি (HTTP ${resp.status})।`;
      throw new Error(serverMsg);
    }
    return data as T;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('অনুরোধের সময়সীমা শেষ হয়েছে। ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।');
    }
    if (err instanceof TypeError && /fetch|network/i.test(err.message)) {
      throw new Error(
        'AI সার্ভারের সাথে সংযোগ করা যায়নি। ইন্টারনেট সংযোগ অথবা সেটিংসে সার্ভার URL পরীক্ষা করুন।'
      );
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function checkServerHealth(customBaseUrl?: string): Promise<ServerHealthResponse> {
  return fetchJsonWithTimeout<ServerHealthResponse>(
    buildApiUrl('/api/health', customBaseUrl),
    { method: 'GET' },
    10_000
  );
}

export async function analyzeBengaliStory(
  payload: {
    title: string;
    description: string;
    characterNotes: string;
    style: MangaArtStyle;
    targetPages: number;
    chapters: StoryChapter[];
  },
  customBaseUrl?: string
): Promise<StoryAnalysisPlan> {
  const res = await fetchJsonWithTimeout<{ plan: StoryAnalysisPlan }>(
    buildApiUrl('/api/manga/analyze-story', customBaseUrl),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    120_000
  );
  if (!res?.plan || !Array.isArray(res.plan.pages)) {
    throw new Error('AI থেকে অসম্পূর্ণ স্টোরিবোর্ড ডেটা পাওয়া গেছে। অনুগ্রহ করে আবার চেষ্টা করুন।');
  }
  return res.plan;
}

export async function generatePanelIllustration(
  payload: {
    promptEn: string;
    style: MangaArtStyle;
    aspectRatio: PanelAspectRatio;
    isCover?: boolean;
    emotion?: string;
    cameraAngle?: string;
    locationDescription?: string;
    characters: CharacterProfile[];
  },
  customBaseUrl?: string
): Promise<{ imageDataUrl: string; mimeType: string }> {
  const res = await fetchJsonWithTimeout<{ imageDataUrl: string; mimeType: string }>(
    buildApiUrl('/api/manga/generate-panel', customBaseUrl),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    150_000
  );
  if (!res?.imageDataUrl || !res.imageDataUrl.startsWith('data:image/')) {
    throw new Error('ইমেজ সার্ভার থেকে বৈধ ছবি পাওয়া যায়নি।');
  }
  return res;
}
