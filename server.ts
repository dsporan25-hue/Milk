import express, { Request, Response, NextFunction } from 'express';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '10mb' }));

// Allow Android WebView bundled origin & local development requests safely
app.use((req: Request, res: Response, next: NextFunction) => {
  const origin = req.headers.origin;
  if (
    origin &&
    (origin.startsWith('http://localhost:') ||
      origin.startsWith('https://appassets.androidplatform.net') ||
      origin.startsWith('https://porangolpo.androidplatform.net') ||
      origin.endsWith('.firebaseapp.com') ||
      origin.endsWith('.run.app'))
  ) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
});

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const TEXT_MODEL = 'gemini-helium';
const IMAGE_MODEL = 'gemini-3.1-flash-lite-image';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey: apiKey.trim(),
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
      timeout: 120_000,
    },
  });
}

type MangaStyle = 'pencil_sketch' | 'professional_manga';

interface CharacterInput {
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

const STYLE_DIRECTIVES: Record<MangaStyle, string> = {
  pencil_sketch: [
    'STYLE: Hand-drawn graphite pencil sketch anime manga illustration on textured off-white sketchbook paper.',
    'Fine HB and 4B graphite linework, visible pencil crosshatching and soft smudge shading, authentic paper tooth texture.',
    'Expressive anime/manga facial features and eyes drawn in black-and-white monochrome pencil.',
    'NO ink fill blocks, NO digital colors, strictly monochrome graphite pencil artwork.',
  ].join(' '),
  professional_manga: [
    'STYLE: Professional traditional Japanese black-and-white ink manga illustration.',
    'Crisp G-pen and maru-pen ink outlines, rich solid black ink shadows, classic halftone screentone dot shading.',
    'Dynamic manga camera angles, dramatic speed lines or atmospheric ink textures where fitting.',
    'High-contrast editorial Seinen/Shonen comic print quality, strictly black-and-white ink with screentones, NO color.',
  ].join(' '),
};

function classifyGeminiError(err: unknown): { status: number; code: string; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw === 'MISSING_API_KEY') {
    return {
      status: 503,
      code: 'MISSING_API_KEY',
      message:
        'AI সেবা কনফিগার করা হয়নি। সার্ভার এনভায়রনমেন্টে GEMINI_API_KEY সেট করা নেই। অনুগ্রহ করে Settings > Secrets প্যানেল চেক করুন।',
    };
  }
  if (/API_KEY_INVALID|403|PERMISSION_DENIED|invalid api key/i.test(raw)) {
    return {
      status: 403,
      code: 'API_KEY_ERROR',
      message:
        'Gemini API key যাচাই করতে ব্যর্থ হয়েছে (403/Invalid Key)। অনুগ্রহ করে Settings > Secrets প্যানেলে API key চেক করুন।',
    };
  }
  if (/RESOURCE_EXHAUSTED|429|quota|billing|rate limit/i.test(raw)) {
    return {
      status: 429,
      code: 'QUOTA_EXCEEDED',
      message:
        'AI কোটা সীমা অতিক্রম হয়েছে অথবা এই ইমেজ মডেলের জন্য পেইড বিলিং-সক্রিয় API key প্রয়োজন। Settings > Secrets প্যানেলে বিলিং-সক্রিয় key নির্বাচন করে আবার চেষ্টা করুন।',
    };
  }
  if (/timeout|ETIMEDOUT|ECONNRESET|fetch failed|network/i.test(raw)) {
    return {
      status: 504,
      code: 'NETWORK_TIMEOUT',
      message:
        'AI সার্ভারের সাথে সংযোগ বিচ্ছিন্ন হয়েছে বা সময়সীমা শেষ হয়েছে। ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।',
    };
  }
  return {
    status: 502,
    code: 'AI_GENERATION_FAILED',
    message: `AI জেনারেশন ব্যর্থ হয়েছে: ${raw.slice(0, 220)}`,
  };
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isRetryable = /429|500|502|503|504|timeout|ETIMEDOUT|ECONNRESET|fetch failed/i.test(msg);
      if (!isRetryable || attempt === maxRetries) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
    }
  }
  throw lastError;
}

const VALID_ASPECT_RATIOS = new Set(['1:1', '3:4', '4:3', '16:9', '9:16', '2:3', '3:2']);

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    service: 'PORAN GOLPO AI API',
    version: '1.0.0',
    studio: 'Poran Studio',
    aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()),
    textModel: TEXT_MODEL,
    imageModel: IMAGE_MODEL,
  });
});

// Step 1: Analyze Bengali story -> consistent characters, locations, cover prompt, structured manga pages
app.post('/api/manga/analyze-story', async (req: Request, res: Response) => {
  try {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
    const style: MangaStyle =
      req.body?.style === 'pencil_sketch' ? 'pencil_sketch' : 'professional_manga';
    const targetStoryPages = Math.min(8, Math.max(2, Number(req.body?.targetPages) || 4));
    const characterNotes =
      typeof req.body?.characterNotes === 'string' ? req.body.characterNotes.trim().slice(0, 1500) : '';
    const chapters: Array<{ title: string; content: string }> = Array.isArray(req.body?.chapters)
      ? req.body.chapters
          .filter(
            (c: unknown): c is { title?: string; content?: string } =>
              Boolean(c) && typeof c === 'object'
          )
          .map((c: { title?: string; content?: string }, idx: number) => ({
            title: typeof c.title === 'string' && c.title.trim() ? c.title.trim() : `অধ্যায় ${idx + 1}`,
            content: typeof c.content === 'string' ? c.content.trim() : '',
          }))
          .filter((c: { title: string; content: string }) => c.content.length > 0)
      : [];

    const combinedText = chapters.map((c) => `${c.title}\n${c.content}`).join('\n\n');
    if (!title || title.length < 2) {
      res.status(400).json({ error: 'গল্পের শিরোনাম লিখুন (কমপক্ষে ২ অক্ষর)।' });
      return;
    }
    if (combinedText.length < 30) {
      res.status(400).json({
        error: 'মাঙ্গা তৈরি করতে অনুগ্রহ করে কমপক্ষে ৩০ অক্ষরের একটি বাংলা গল্প লিখুন।',
      });
      return;
    }

    const ai = getGeminiClient();

    const schema = {
      type: 'object',
      properties: {
        storyTitleBn: { type: 'string' },
        subtitleBn: { type: 'string' },
        coverScenePromptEn: { type: 'string' },
        coverMood: { type: 'string' },
        characters: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              nameBn: { type: 'string' },
              role: { type: 'string' },
              faceShape: { type: 'string' },
              hairStyle: { type: 'string' },
              hairLength: { type: 'string' },
              clothing: { type: 'string' },
              bodyProportions: { type: 'string' },
              distinctiveFeatures: { type: 'string' },
              visualPromptAnchor: { type: 'string' },
            },
            required: [
              'id',
              'nameBn',
              'role',
              'faceShape',
              'hairStyle',
              'hairLength',
              'clothing',
              'bodyProportions',
              'distinctiveFeatures',
              'visualPromptAnchor',
            ],
          },
        },
        locations: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              nameBn: { type: 'string' },
              visualDescriptionEn: { type: 'string' },
            },
            required: ['nameBn', 'visualDescriptionEn'],
          },
        },
        pages: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              pageNumber: { type: 'integer' },
              pageType: { type: 'string', enum: ['chapter', 'story'] },
              chapterTitleBn: { type: 'string' },
              layout: {
                type: 'string',
                enum: ['splash', 'two-split', 'three-classic', 'four-grid'],
              },
              panels: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    sceneSummaryBn: { type: 'string' },
                    imagePromptEn: { type: 'string' },
                    characterIds: { type: 'array', items: { type: 'string' } },
                    locationNameBn: { type: 'string' },
                    emotion: { type: 'string' },
                    cameraAngle: { type: 'string' },
                    aspectRatio: { type: 'string', enum: ['16:9', '4:3', '1:1', '3:4'] },
                    dialogues: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          speakerBn: { type: 'string' },
                          textBn: { type: 'string' },
                          type: {
                            type: 'string',
                            enum: ['speech', 'thought', 'shout', 'narration'],
                          },
                          position: {
                            type: 'string',
                            enum: [
                              'top-left',
                              'top-right',
                              'bottom-left',
                              'bottom-right',
                              'top-center',
                              'bottom-center',
                            ],
                          },
                        },
                        required: ['speakerBn', 'textBn', 'type', 'position'],
                      },
                    },
                  },
                  required: [
                    'id',
                    'sceneSummaryBn',
                    'imagePromptEn',
                    'characterIds',
                    'locationNameBn',
                    'emotion',
                    'cameraAngle',
                    'aspectRatio',
                    'dialogues',
                  ],
                },
              },
            },
            required: ['pageNumber', 'pageType', 'chapterTitleBn', 'layout', 'panels'],
          },
        },
      },
      required: [
        'storyTitleBn',
        'subtitleBn',
        'coverScenePromptEn',
        'coverMood',
        'characters',
        'locations',
        'pages',
      ],
    };

    const systemInstruction = `You are a master Japanese manga director and Bengali comic storyboard artist for PORAN GOLPO AI.
Your job is to convert a Bengali story into a faithful, dramatic, emotionally rich Bengali Manga Book plan.

STRICT RULES:
1. All visible story text, character names (nameBn), chapter titles (chapterTitleBn), scene summaries (sceneSummaryBn), speaker names (speakerBn), dialogues (textBn), and narrations MUST be in natural, grammatically correct **Bengali Unicode**.
2. All image generation prompts (coverScenePromptEn, imagePromptEn, visualPromptAnchor, visualDescriptionEn) MUST be in detailed **English** for the image model, AND MUST describe authentic Bengali cultural environments/clothing/architecture when the story is set in Bengal.
3. NEVER put text, Bengali letters, English words, speech bubbles, sound effects, borders, or captions inside any imagePromptEn or coverScenePromptEn! Describe ONLY visual scene action, expression, lighting, camera angle, background, and characters.
4. CHARACTER CONSISTENCY IS MANDATORY:
   - Identify every recurring character.
   - Define exact faceShape, hairStyle, hairLength, clothing, bodyProportions, and distinctiveFeatures in English.
   - Write a compact, unmistakable visualPromptAnchor for each character (e.g., "17-year-old Bengali boy, slim build, oval face, messy short jet-black hair swept left, thick dark eyebrows, wearing a faded sky-blue cotton half-sleeve shirt with rolled cuffs and dark gray trousers, small scar above left eyebrow").
   - Assign matching characterIds on EVERY panel where that character appears.
5. PAGE STRUCTURE:
   - Do NOT include the cover page in the "pages" array (cover is generated from coverScenePromptEn separately).
   - Start with 1 "chapter" page (layout "splash", 1 dramatic panel introducing Chapter 1), followed by exactly ${targetStoryPages} "story" pages covering the ENTIRE story arc from beginning to climax/resolution.
   - Layout rules:
     - "splash" => exactly 1 panel (aspectRatio "3:4")
     - "two-split" => exactly 2 panels (aspectRatio "16:9" or "4:3")
     - "three-classic" => exactly 3 panels (panel 1: "16:9", panels 2 & 3: "3:4" or "1:1")
     - "four-grid" => exactly 4 panels (all "4:3" or "1:1")
   - Keep dialogues punchy and comic-appropriate (short Bengali sentences, max 1-2 short bubbles per panel so art stays visible). Use "narration" boxes for scene transitions.`;

    const promptInput = `Story Title (Bengali): ${title}
Description: ${description || 'নেই'}
Selected Art Style: ${style === 'pencil_sketch' ? 'Pencil Sketch Style' : 'Professional Manga Style'}
Author's Character Visual Notes: ${characterNotes || 'None provided — infer authentically from the story.'}
Target Story Pages (excluding Cover & Chapter Title Page): ${targetStoryPages}

Full Bengali Story Chapters:
${chapters.map((c, i) => `--- Chapter ${i + 1}: ${c.title} ---\n${c.content}`).join('\n\n')}`;

    const interaction = await withRetry(() =>
      ai.interactions.create({
        model: TEXT_MODEL,
        input: promptInput,
        system_instruction: systemInstruction,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema,
        },
      })
    );

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      throw new Error('AI থেকে কোনো স্টোরিবোর্ড ডেটা পাওয়া যায়নি।');
    }

    const plan = JSON.parse(rawText);
    res.json({ plan });
  } catch (err) {
    console.error('[PoranGolpoAI] analyze-story error:', err);
    const info = classifyGeminiError(err);
    res.status(info.status).json({ error: info.message, code: info.code });
  }
});

// Step 2: Generate a single manga panel or cover illustration with locked character anchors
app.post('/api/manga/generate-panel', async (req: Request, res: Response) => {
  try {
    const promptEn = typeof req.body?.promptEn === 'string' ? req.body.promptEn.trim() : '';
    const style: MangaStyle =
      req.body?.style === 'pencil_sketch' ? 'pencil_sketch' : 'professional_manga';
    const rawAspect = typeof req.body?.aspectRatio === 'string' ? req.body.aspectRatio : '4:3';
    const aspectRatio = VALID_ASPECT_RATIOS.has(rawAspect) ? rawAspect : '4:3';
    const isCover = Boolean(req.body?.isCover);
    const emotion = typeof req.body?.emotion === 'string' ? req.body.emotion.trim() : '';
    const cameraAngle =
      typeof req.body?.cameraAngle === 'string' ? req.body.cameraAngle.trim() : '';
    const locationDescription =
      typeof req.body?.locationDescription === 'string'
        ? req.body.locationDescription.trim().slice(0, 400)
        : '';
    const characters: CharacterInput[] = Array.isArray(req.body?.characters)
      ? req.body.characters.slice(0, 6)
      : [];

    if (!promptEn || promptEn.length < 5) {
      res.status(400).json({ error: 'দৃশ্যের বর্ণনা খালি রয়েছে।' });
      return;
    }

    const characterBlock =
      characters.length > 0
        ? [
            'CHARACTER CONSISTENCY SHEET (MUST match every detail precisely — never alter face, hair, clothing, or proportions):',
            ...characters.map(
              (c, i) =>
                `${i + 1}. ${c.nameBn}: ${c.visualPromptAnchor || `${c.faceShape}, ${c.hairStyle} (${c.hairLength}), ${c.clothing}, ${c.bodyProportions}, ${c.distinctiveFeatures}`}`
            ),
          ].join('\n')
        : '';

    const fullPrompt = [
      STYLE_DIRECTIVES[style],
      isCover
        ? 'COMPOSITION: Dramatic full-bleed manga book cover key visual, iconic focal character composition, rich atmospheric background, leaving slightly open dark/light space near top third for a title overlay later.'
        : 'COMPOSITION: Single self-contained manga comic panel illustration filling the entire frame edge-to-edge.',
      cameraAngle ? `CAMERA: ${cameraAngle}.` : '',
      emotion ? `EMOTION & ATMOSPHERE: ${emotion}.` : '',
      locationDescription ? `SETTING: ${locationDescription}.` : '',
      characterBlock,
      `SCENE TO DRAW: ${promptEn}`,
      'CRITICAL NEGATIVE RULES: Absolutely NO text, NO Bengali script, NO English letters, NO speech bubbles, NO thought clouds, NO narration boxes, NO sound effect words, NO comic panel dividing lines, NO signatures, NO watermarks, NO borders, NO color.',
    ]
      .filter(Boolean)
      .join('\n\n');

    const ai = getGeminiClient();

    const interaction = await withRetry(
      () =>
        ai.interactions.create({
          model: IMAGE_MODEL,
          input: fullPrompt,
          store: false,
          response_format: {
            type: 'image',
            aspect_ratio: aspectRatio as '1:1' | '3:4' | '4:3' | '16:9' | '9:16' | '2:3' | '3:2',
          },
        }),
      1
    );

    const img = interaction.output_image;
    if (!img?.data) {
      throw new Error('ইমেজ মডেল কোনো ছবি তৈরি করেনি।');
    }

    const mimeType = img.mime_type || 'image/png';
    res.json({
      imageDataUrl: `data:${mimeType};base64,${img.data}`,
      mimeType,
      style,
      aspectRatio,
    });
  } catch (err) {
    console.error('[PoranGolpoAI] generate-panel error:', err);
    const info = classifyGeminiError(err);
    res.status(info.status).json({ error: info.message, code: info.code });
  }
});

// ---- Serve Vite in Dev / Dist in Prod ----
const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `PORAN GOLPO AI v1.0 (Poran Studio) running at http://localhost:${PORT} [AI key: ${
        GEMINI_API_KEY ? 'configured' : 'missing'
      }]`
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start PORAN GOLPO AI server:', err);
  process.exit(1);
});
