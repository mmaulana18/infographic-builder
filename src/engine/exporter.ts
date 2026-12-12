import { jsPDF } from 'jspdf';
import 'svg2pdf.js';
import { InfographicState } from '../types/infographic';
import { ASPECT_RATIOS } from './layoutMath';
import { renderInfographicSvg } from './svgRenderer';

function slugify(str: string): string {
  const clean = (str || 'infographic')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return clean || 'infographic';
}

/**
 * Produces pristine, standalone vector SVG with all interactive attributes stripped.
 */
export function buildCleanExportSvg(state: InfographicState): string {
  return renderInfographicSvg(state, { interactive: false, activeHitId: null });
}

export function downloadSvgFile(state: InfographicState): void {
  const svgStr = buildCleanExportSvg(state);
  const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${slugify(state.title)}-${state.template}.svg`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function copySvgToClipboard(state: InfographicState): Promise<void> {
  const svgStr = buildCleanExportSvg(state);
  if (navigator.clipboard && navigator.clipboard.writeText) {
    await navigator.clipboard.writeText(svgStr);
    return;
  }
  const textarea = document.createElement('textarea');
  textarea.value = svgStr;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
}

/**
 * High-Res Retina PNG export (2x or 3x) with full transparency support.
 */
export async function downloadPngFile(state: InfographicState, scale: 2 | 3 = 2): Promise<void> {
  const dims = ASPECT_RATIOS[state.aspectRatio] ?? ASPECT_RATIOS['4:3'];
  const svgStr = buildCleanExportSvg(state);
  const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Failed to render SVG to PNG.'));
      img.src = url;
    });

    const canvas = document.createElement('canvas');
    canvas.width = dims.width * scale;
    canvas.height = dims.height * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas context is unavailable.');

    ctx.scale(scale, scale);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, dims.width, dims.height);

    const pngBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((b) => {
        if (b) resolve(b);
        else reject(new Error('Failed to encode PNG file.'));
      }, 'image/png');
    });

    const dlUrl = URL.createObjectURL(pngBlob);
    const a = document.createElement('a');
    a.href = dlUrl;
    a.download = `${slugify(state.title)}-${state.template}-${scale}x.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(dlUrl);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Pure Vector PDF export using jsPDF + svg2pdf.js.
 */
export async function downloadVectorPdfFile(state: InfographicState): Promise<void> {
  const dims = ASPECT_RATIOS[state.aspectRatio] ?? ASPECT_RATIOS['4:3'];
  const svgStr = buildCleanExportSvg(state);

  const parser = new DOMParser();
  const parsed = parser.parseFromString(svgStr, 'image/svg+xml');
  const svgEl = parsed.documentElement as unknown as SVGSVGElement;

  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '-99999px';
  container.style.top = '-99999px';
  container.style.width = `${dims.width}px`;
  container.style.height = `${dims.height}px`;
  container.appendChild(svgEl);
  document.body.appendChild(container);

  try {
    const orientation = dims.width >= dims.height ? 'landscape' : 'portrait';
    const doc = new jsPDF({
      orientation,
      unit: 'px',
      format: [dims.width, dims.height],
      hotfixes: ['px_scaling'],
    });

    await (doc as unknown as { svg: (el: Element, opts: Record<string, number>) => Promise<unknown> }).svg(svgEl, {
      x: 0,
      y: 0,
      width: dims.width,
      height: dims.height,
    });

    doc.save(`${slugify(state.title)}-${state.template}.pdf`);
  } finally {
    document.body.removeChild(container);
  }
}

export function downloadProjectJson(state: InfographicState): void {
  const payload = {
    app: 'Infographic Builder — Parametric Vector Studio',
    version: 1,
    savedAt: new Date().toISOString(),
    state,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${slugify(state.title)}-project.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseProjectJson(text: string): InfographicState {
  const parsed = JSON.parse(text);
  const candidate = parsed?.state ?? parsed;
  if (!candidate || typeof candidate !== 'object' || !Array.isArray(candidate.points)) {
    throw new Error('Invalid project JSON format.');
  }
  return candidate as InfographicState;
}
