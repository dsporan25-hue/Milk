import { jsPDF } from 'jspdf';
import type {
  BubblePosition,
  DialogueBubble,
  MangaBook,
  MangaPage,
  MangaPanel,
} from '../types';
import { sanitizeFileName, toBengaliDigits } from './bengaliUtils';

declare global {
  interface Window {
    PoranGolpoBridge?: {
      isAndroidApp?: () => boolean;
      saveBase64File?: (base64Data: string, fileName: string, mimeType: string) => boolean;
      openExternalUrl?: (url: string) => void;
    };
  }
}

const PAGE_WIDTH = 1240; // Crisp A4/B5 portrait manga print ratio
const PAGE_HEIGHT = 1754;
const MARGIN = 60;
const GUTTER = 22;

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;
  if (imgRatio > boxRatio) {
    sw = img.height * boxRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / boxRatio;
    sy = (img.height - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function wrapBengaliLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawBubble(
  ctx: CanvasRenderingContext2D,
  bubble: DialogueBubble,
  px: number,
  py: number,
  pw: number,
  ph: number,
  slotIndex: number,
  totalInPanel: number
) {
  const text = bubble.textBn.trim();
  if (!text) return;

  const isNarration = bubble.type === 'narration';
  const fontSize = Math.max(20, Math.min(28, Math.round(pw * 0.036)));
  const lineHeight = fontSize * 1.38;
  const maxBubbleW = isNarration ? Math.min(pw - 36, Math.max(260, pw * 0.74)) : Math.min(pw - 36, Math.max(210, pw * 0.48));
  const padX = isNarration ? 20 : 22;
  const padY = isNarration ? 14 : 16;

  ctx.font = `${bubble.type === 'shout' ? 700 : 600} ${fontSize}px "Hind Siliguri", sans-serif`;
  const lines = wrapBengaliLines(ctx, text, maxBubbleW - padX * 2);
  const longestLineW = Math.max(...lines.map((l) => ctx.measureText(l).width), 60);

  const showSpeaker = Boolean(bubble.speakerBn.trim()) && !isNarration;
  const speakerH = showSpeaker ? fontSize * 0.92 : 0;

  const bw = Math.min(maxBubbleW, longestLineW + padX * 2 + 10);
  const bh = lines.length * lineHeight + padY * 2 + speakerH;

  let bx = px + 18;
  let by = py + 18;

  const pos: BubblePosition = bubble.position || (slotIndex % 2 === 0 ? 'top-left' : 'bottom-right');
  if (pos === 'top-right') {
    bx = px + pw - bw - 18;
    by = py + 18;
  } else if (pos === 'top-center') {
    bx = px + (pw - bw) / 2;
    by = py + 18;
  } else if (pos === 'bottom-left') {
    bx = px + 18;
    by = py + ph - bh - 18;
  } else if (pos === 'bottom-right') {
    bx = px + pw - bw - 18;
    by = py + ph - bh - 18;
  } else if (pos === 'bottom-center') {
    bx = px + (pw - bw) / 2;
    by = py + ph - bh - 18;
  }

  // Slight offset if multiple bubbles share a corner
  if (totalInPanel > 1 && slotIndex > 0) {
    by = Math.max(py + 16, Math.min(py + ph - bh - 16, by + (pos.startsWith('top') ? 10 : -10)));
  }

  bx = Math.max(px + 12, Math.min(px + pw - bw - 12, bx));
  by = Math.max(py + 12, Math.min(py + ph - bh - 12, by));

  ctx.save();
  // Drop shadow for crisp separation from dark ink scenes
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;

  if (isNarration) {
    ctx.fillStyle = 'rgba(255, 252, 240, 0.96)';
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 3;
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeRect(bx, by, bw, bh);
  } else if (bubble.type === 'thought') {
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#18181B';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    roundRectPath(ctx, bx, by, bw, bh, Math.min(bh / 2, 34));
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    // Thought dots
    ctx.beginPath();
    ctx.arc(bx + bw * 0.28, by + bh + 10, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (bubble.type === 'shout') {
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 4;
    const cx = bx + bw / 2;
    const cy = by + bh / 2;
    const spikes = 16;
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const angle = (i * Math.PI) / spikes;
      const rx = (i % 2 === 0 ? bw / 2 + 12 : bw / 2 - 4);
      const ry = (i % 2 === 0 ? bh / 2 + 12 : bh / 2 - 4);
      const sx = cx + Math.cos(angle) * rx;
      const sy = cy + Math.sin(angle) * ry;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Classic Manga Speech Bubble with tail
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 3.2;
    const radius = Math.min(bh / 2, 36);
    roundRectPath(ctx, bx, by, bw, bh, radius);
    ctx.fill();
    ctx.stroke();

    // Crisp pointer tail
    const tailX = pos.includes('right') ? bx + bw - 34 : bx + 34;
    const pointingDown = pos.startsWith('top');
    ctx.shadowColor = 'transparent';
    ctx.beginPath();
    if (pointingDown) {
      ctx.moveTo(tailX - 8, by + bh - 2);
      ctx.lineTo(tailX + 10, by + bh + 18);
      ctx.lineTo(tailX + 10, by + bh - 2);
    } else {
      ctx.moveTo(tailX - 8, by + 2);
      ctx.lineTo(tailX + 10, by - 18);
      ctx.lineTo(tailX + 10, by + 2);
    }
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    if (pointingDown) {
      ctx.moveTo(tailX - 8, by + bh - 1);
      ctx.lineTo(tailX + 10, by + bh + 18);
      ctx.lineTo(tailX + 10, by + bh - 1);
    } else {
      ctx.moveTo(tailX - 8, by + 1);
      ctx.lineTo(tailX + 10, by - 18);
      ctx.lineTo(tailX + 10, by + 1);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Render crisp Bengali Unicode text
  ctx.save();
  ctx.textBaseline = 'top';
  ctx.textAlign = isNarration ? 'left' : 'center';
  const textX = isNarration ? bx + padX : bx + bw / 2;
  let textY = by + padY;

  if (showSpeaker) {
    ctx.font = `700 ${Math.round(fontSize * 0.72)}px "Hind Siliguri", sans-serif`;
    ctx.fillStyle = '#DC2626';
    ctx.fillText(bubble.speakerBn.trim(), textX, textY);
    textY += speakerH;
  }

  ctx.font = `${bubble.type === 'shout' ? 700 : 600} ${fontSize}px "Hind Siliguri", sans-serif`;
  ctx.fillStyle = '#09090B';
  for (const line of lines) {
    ctx.fillText(line, textX, textY);
    textY += lineHeight;
  }
  ctx.restore();
}

function getPanelRects(
  layout: MangaPage['layout'],
  panelCount: number,
  topY: number,
  contentH: number
): Array<{ x: number; y: number; w: number; h: number }> {
  const fullW = PAGE_WIDTH - MARGIN * 2;
  if (layout === 'splash' || panelCount === 1) {
    return [{ x: MARGIN, y: topY, w: fullW, h: contentH }];
  }
  if (layout === 'two-split' || panelCount === 2) {
    const h = (contentH - GUTTER) / 2;
    return [
      { x: MARGIN, y: topY, w: fullW, h },
      { x: MARGIN, y: topY + h + GUTTER, w: fullW, h },
    ];
  }
  if (layout === 'three-classic' || panelCount === 3) {
    const topH = Math.round(contentH * 0.46);
    const botH = contentH - topH - GUTTER;
    const halfW = (fullW - GUTTER) / 2;
    return [
      { x: MARGIN, y: topY, w: fullW, h: topH },
      { x: MARGIN, y: topY + topH + GUTTER, w: halfW, h: botH },
      { x: MARGIN + halfW + GUTTER, y: topY + topH + GUTTER, w: halfW, h: botH },
    ];
  }
  const cellW = (fullW - GUTTER) / 2;
  const cellH = (contentH - GUTTER) / 2;
  return [
    { x: MARGIN, y: topY, w: cellW, h: cellH },
    { x: MARGIN + cellW + GUTTER, y: topY, w: cellW, h: cellH },
    { x: MARGIN, y: topY + cellH + GUTTER, w: cellW, h: cellH },
    { x: MARGIN + cellW + GUTTER, y: topY + cellH + GUTTER, w: cellW, h: cellH },
  ];
}

async function renderCoverCanvas(book: MangaBook): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  canvas.width = PAGE_WIDTH;
  canvas.height = PAGE_HEIGHT;
  const ctx = canvas.getContext('2d')!;

  // White manga jacket border -> deep obsidian inner cover
  ctx.fillStyle = '#09090B';
  ctx.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT);

  if (book.coverImageDataUrl) {
    const img = await loadImage(book.coverImageDataUrl);
    if (img) {
      drawCoverImage(ctx, img, 0, 0, PAGE_WIDTH, PAGE_HEIGHT);
    }
  } else {
    // Clean typographic ink cover when art is absent
    ctx.strokeStyle = '#27272A';
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 48, PAGE_WIDTH - 96, PAGE_HEIGHT - 96);
  }

  // Top & bottom contrast scrims for crisp Bengali title typography
  const topGrad = ctx.createLinearGradient(0, 0, 0, 620);
  topGrad.addColorStop(0, 'rgba(9, 9, 11, 0.92)');
  topGrad.addColorStop(0.55, 'rgba(9, 9, 11, 0.62)');
  topGrad.addColorStop(1, 'rgba(9, 9, 11, 0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, PAGE_WIDTH, 620);

  const botGrad = ctx.createLinearGradient(0, PAGE_HEIGHT - 360, 0, PAGE_HEIGHT);
  botGrad.addColorStop(0, 'rgba(9, 9, 11, 0)');
  botGrad.addColorStop(0.6, 'rgba(9, 9, 11, 0.85)');
  botGrad.addColorStop(1, 'rgba(9, 9, 11, 0.98)');
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, PAGE_HEIGHT - 360, PAGE_WIDTH, 360);

  // Subtle crimson neon spine bar
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(0, 0, 18, PAGE_HEIGHT);

  // Brand kicker
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = '700 28px "Barlow Condensed", "Hind Siliguri", sans-serif';
  ctx.fillStyle = '#EF4444';
  ctx.fillText('PORAN GOLPO AI  ·  বাংলা মাঙ্গা বুক', PAGE_WIDTH / 2, 74);

  // Title in Noto Serif Bengali
  ctx.font = '700 92px "Noto Serif Bengali", "Hind Siliguri", serif';
  ctx.fillStyle = '#FAFAFA';
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 18;
  const titleLines = wrapBengaliLines(ctx, book.title, PAGE_WIDTH - 160);
  let y = 148;
  for (const line of titleLines.slice(0, 3)) {
    ctx.fillText(line, PAGE_WIDTH / 2, y);
    y += 116;
  }

  // Subtitle
  if (book.subtitleBn) {
    ctx.shadowBlur = 8;
    ctx.font = '600 34px "Hind Siliguri", sans-serif';
    ctx.fillStyle = '#E4E4E7';
    const subLines = wrapBengaliLines(ctx, book.subtitleBn, PAGE_WIDTH - 200);
    for (const line of subLines.slice(0, 2)) {
      ctx.fillText(line, PAGE_WIDTH / 2, y + 10);
      y += 46;
    }
  }

  ctx.shadowBlur = 0;

  // Footer edition credits
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(PAGE_WIDTH / 2 - 70, PAGE_HEIGHT - 196, 140, 4);

  ctx.font = '600 30px "Hind Siliguri", sans-serif';
  ctx.fillStyle = '#FAFAFA';
  ctx.fillText(`রচনা: ${book.authorName || 'Poran Studio'}`, PAGE_WIDTH / 2, PAGE_HEIGHT - 166);

  ctx.font = '500 22px "Hind Siliguri", sans-serif';
  ctx.fillStyle = '#A1A1AA';
  const styleLabel =
    book.style === 'pencil_sketch' ? 'পেন্সিল স্কেচ সংস্করণ' : 'প্রফেশনাল মাঙ্গা সংস্করণ';
  ctx.fillText(`${styleLabel}  ·  Poran Studio`, PAGE_WIDTH / 2, PAGE_HEIGHT - 110);

  return canvas;
}

async function renderStoryPageCanvas(
  book: MangaBook,
  page: MangaPage,
  displayPageNumber: number
): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  canvas.width = PAGE_WIDTH;
  canvas.height = PAGE_HEIGHT;
  const ctx = canvas.getContext('2d')!;

  // Classic crisp white Japanese manga print sheet
  ctx.fillStyle = '#FAF9F6';
  ctx.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT);

  let topY = MARGIN;
  const bottomReserve = 82;

  if (page.pageType === 'chapter') {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = '600 24px "Hind Siliguri", sans-serif';
    ctx.fillStyle = '#DC2626';
    ctx.fillText(book.title, PAGE_WIDTH / 2, MARGIN);

    ctx.font = '700 60px "Noto Serif Bengali", "Hind Siliguri", serif';
    ctx.fillStyle = '#09090B';
    const chLines = wrapBengaliLines(ctx, page.chapterTitleBn || 'অধ্যায় ১', PAGE_WIDTH - 140);
    let cy = MARGIN + 46;
    for (const line of chLines.slice(0, 2)) {
      ctx.fillText(line, PAGE_WIDTH / 2, cy);
      cy += 76;
    }
    ctx.fillStyle = '#09090B';
    ctx.fillRect(PAGE_WIDTH / 2 - 90, cy + 8, 180, 4);
    topY = cy + 36;
  }

  const contentH = PAGE_HEIGHT - topY - bottomReserve;
  const rects = getPanelRects(page.layout, page.panels.length, topY, contentH);

  for (let i = 0; i < Math.min(page.panels.length, rects.length); i++) {
    const panel: MangaPanel = page.panels[i];
    const rect = rects[i];

    ctx.save();
    ctx.beginPath();
    ctx.rect(rect.x, rect.y, rect.w, rect.h);
    ctx.clip();

    if (panel.imageDataUrl) {
      const img = await loadImage(panel.imageDataUrl);
      if (img) {
        drawCoverImage(ctx, img, rect.x, rect.y, rect.w, rect.h);
      } else {
        ctx.fillStyle = '#E4E4E7';
        ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
      }
    } else {
      ctx.fillStyle = '#EFEFEF';
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
      ctx.font = '500 26px "Hind Siliguri", sans-serif';
      ctx.fillStyle = '#52525B';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('দৃশ্যের ইলাস্ট্রেশন এখনো তৈরি হয়নি', rect.x + rect.w / 2, rect.y + rect.h / 2);
    }

    // Draw Bengali dialogue bubbles inside panel
    panel.dialogues.forEach((bubble, bi) => {
      drawBubble(ctx, bubble, rect.x, rect.y, rect.w, rect.h, bi, panel.dialogues.length);
    });

    ctx.restore();

    // Crisp Japanese manga ink panel border
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 6;
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
  }

  // Page footer & Bengali page number
  ctx.textBaseline = 'bottom';
  ctx.font = '500 20px "Hind Siliguri", sans-serif';
  ctx.fillStyle = '#52525B';
  ctx.textAlign = 'left';
  ctx.fillText(book.title, MARGIN, PAGE_HEIGHT - 28);

  ctx.textAlign = 'right';
  ctx.font = '700 24px "Hind Siliguri", sans-serif';
  ctx.fillStyle = '#09090B';
  ctx.fillText(`পৃষ্ঠা ${toBengaliDigits(displayPageNumber)}`, PAGE_WIDTH - MARGIN, PAGE_HEIGHT - 26);

  return canvas;
}

export async function renderMangaPageToCanvas(
  book: MangaBook,
  page: MangaPage,
  displayPageNumber: number
): Promise<HTMLCanvasElement> {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }
  if (page.pageType === 'cover') {
    return renderCoverCanvas(book);
  }
  return renderStoryPageCanvas(book, page, displayPageNumber);
}

function deliverFile(dataUrl: string, fileName: string, mimeType: string) {
  // Try native Android WebView bridge when available
  const base64Part = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
  if (window.PoranGolpoBridge?.saveBase64File) {
    const handled = window.PoranGolpoBridge.saveBase64File(base64Part, fileName, mimeType);
    if (handled) return;
  }

  // Standard browser download
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function exportSinglePageAsPng(
  book: MangaBook,
  page: MangaPage,
  displayPageNumber: number
): Promise<string> {
  const canvas = await renderMangaPageToCanvas(book, page, displayPageNumber);
  const dataUrl = canvas.toDataURL('image/png');
  const fileName = `${sanitizeFileName(book.title)}-page-${displayPageNumber}.png`;
  deliverFile(dataUrl, fileName, 'image/png');
  return fileName;
}

export async function exportMangaBookAsPdf(
  book: MangaBook,
  onProgress?: (current: number, total: number) => void
): Promise<string> {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
    compress: true,
  });

  const pdfW = pdf.internal.pageSize.getWidth();
  const pdfH = pdf.internal.pageSize.getHeight();
  const total = book.pages.length;

  for (let i = 0; i < total; i++) {
    const page = book.pages[i];
    onProgress?.(i + 1, total);
    const canvas = await renderMangaPageToCanvas(book, page, i + 1);
    const imgData = canvas.toDataURL('image/jpeg', 0.92);
    if (i > 0) {
      pdf.addPage('a4', 'portrait');
    }
    pdf.addImage(imgData, 'JPEG', 0, 0, pdfW, pdfH, undefined, 'FAST');
  }

  const fileName = `${sanitizeFileName(book.title)}-manga-book.pdf`;
  const pdfDataUrl = pdf.output('datauristring');
  deliverFile(pdfDataUrl, fileName, 'application/pdf');
  return fileName;
}
