export type NavTab = 'home' | 'write' | 'create' | 'library' | 'settings';

export type MangaArtStyle = 'pencil_sketch' | 'professional_manga';

export type PageLayoutType = 'splash' | 'two-split' | 'three-classic' | 'four-grid';

export type PageType = 'cover' | 'chapter' | 'story';

export type BubbleType = 'speech' | 'thought' | 'shout' | 'narration';

export type BubblePosition =
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right'
  | 'top-center'
  | 'bottom-center';

export type PanelAspectRatio = '16:9' | '4:3' | '1:1' | '3:4';

export interface StoryChapter {
  id: string;
  title: string;
  content: string;
  order: number;
}

export interface BengaliStory {
  id: string;
  title: string;
  description: string;
  characterNotes: string;
  chapters: StoryChapter[];
  createdAt: number;
  updatedAt: number;
}

export interface CharacterProfile {
  id: string;
  nameBn: string;
  role: string;
  faceShape: string;
  hairStyle: string;
  hairLength: string;
  clothing: string;
  bodyProportions: string;
  distinctiveFeatures: string;
  visualPromptAnchor: string;
}

export interface StoryLocation {
  nameBn: string;
  visualDescriptionEn: string;
}

export interface DialogueBubble {
  id: string;
  speakerBn: string;
  textBn: string;
  type: BubbleType;
  position: BubblePosition;
}

export interface MangaPanel {
  id: string;
  sceneSummaryBn: string;
  imagePromptEn: string;
  characterIds: string[];
  locationNameBn: string;
  emotion: string;
  cameraAngle: string;
  aspectRatio: PanelAspectRatio;
  imageDataUrl?: string;
  generationStatus: 'idle' | 'generating' | 'ready' | 'error';
  errorMessage?: string;
  dialogues: DialogueBubble[];
}

export interface MangaPage {
  id: string;
  pageNumber: number;
  pageType: PageType;
  chapterTitleBn: string;
  layout: PageLayoutType;
  panels: MangaPanel[];
}

export interface MangaBook {
  id: string;
  storyId: string;
  title: string;
  subtitleBn: string;
  description: string;
  style: MangaArtStyle;
  coverMood: string;
  coverScenePromptEn: string;
  coverImageDataUrl?: string;
  coverStatus: 'idle' | 'generating' | 'ready' | 'error';
  coverError?: string;
  characters: CharacterProfile[];
  locations: StoryLocation[];
  pages: MangaPage[];
  authorName: string;
  createdAt: number;
  updatedAt: number;
}

export interface AppSettings {
  key: 'app_settings';
  defaultStyle: MangaArtStyle;
  defaultPageCount: number;
  authorName: string;
  customApiBaseUrl: string;
  uiLanguage: 'bn' | 'bilingual';
}

export interface GenerationStepState {
  id: string;
  labelBn: string;
  status: 'pending' | 'active' | 'done' | 'error';
  detail?: string;
}

export const ART_STYLE_META: Record<
  MangaArtStyle,
  {
    id: MangaArtStyle;
    labelEn: string;
    labelBn: string;
    shortDescBn: string;
    featuresBn: string[];
    previewImage: string;
  }
> = {
  pencil_sketch: {
    id: 'pencil_sketch',
    labelEn: 'Pencil Sketch Style',
    labelBn: 'পেন্সিল স্কেচ স্টাইল',
    shortDescBn: 'হাতে আঁকা গ্রাফাইট পেন্সিল টেক্সচার, গভীর শেডিং ও আবেগঘন অ্যানিমে চরিত্র।',
    featuresBn: [
      'গ্রাফাইট পেন্সিল ড্রয়িং লুক',
      'হাতে আঁকা অ্যানিমে চরিত্র',
      'বিস্তারিত পেন্সিল শেডিং ও টেক্সচার',
      'সাদা-কালো ক্লাসিক স্কেচ আর্টওয়ার্ক',
    ],
    previewImage: '/src/assets/images/style_pencil_sketch_1797823532696.jpg',
  },
  professional_manga: {
    id: 'professional_manga',
    labelEn: 'Professional Manga Style',
    labelBn: 'প্রফেশনাল মাঙ্গা স্টাইল',
    shortDescBn: 'ঐতিহ্যবাহী জাপানি ইঙ্ক মাঙ্গা, স্ক্রিনটোন শেডিং ও ডাইনামিক কমিক প্যানেল।',
    featuresBn: [
      'ঐতিহ্যবাহী জাপানি G-pen ইঙ্ক আর্ট',
      'স্ক্রিনটোন ও কনট্রাস্ট শেডিং',
      'এক্সপ্রেসিভ মাঙ্গা ফেস ও স্পিড লাইন',
      'প্রফেশনাল কমিক প্যানেল কম্পোজিশন',
    ],
    previewImage: '/src/assets/images/style_pro_manga_1797823533422.jpg',
  },
};

export const APP_ASSETS = {
  heroStudio: '/src/assets/images/hero_manga_studio_1797823531984.jpg',
  brandMark: '/src/assets/images/poran_golpo_mark_1797823532347.jpg',
  pencilPreview: '/src/assets/images/style_pencil_sketch_1797823532696.jpg',
  proMangaPreview: '/src/assets/images/style_pro_manga_1797823533422.jpg',
};
