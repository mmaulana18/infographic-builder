import { AspectRatioId } from '../types/infographic';

export interface ArtboardDimensions {
  width: number;
  height: number;
  label: string;
}

export const ASPECT_RATIOS: Record<AspectRatioId, ArtboardDimensions> = {
  '4:3': { width: 1200, height: 900, label: '4:3 Presentation' },
  '16:9': { width: 1280, height: 720, label: '16:9 Slide' },
  '1:1': { width: 1080, height: 1080, label: '1:1 Square' },
  '4:5': { width: 1080, height: 1350, label: '4:5 Portrait' },
};

/**
 * Collision-Free 1-10 Radial Pinwheel Layout Table for Main_Shape (700x700 local space).
 * Each petal i uses:
 * translate(cx, cy) rotate(i * 360/N + baseRot) scale(targetR / maxR) translate(-tx, -ty)
 */
export interface PinwheelParams {
  name: string;
  tx: number;
  ty: number;
  baseRot: number;
  maxR: number;
}

export const PINWHEEL_TABLE: Record<number, PinwheelParams> = {
  1: { name: 'Single Hero', tx: 350, ty: 350, baseRot: 0, maxR: 333 },
  2: { name: 'Dual Yin-Yang', tx: 438, ty: 650, baseRot: -18, maxR: 593 },
  3: { name: 'Tri-Blade', tx: 435, ty: 678, baseRot: 0, maxR: 622 },
  4: { name: 'Quad Pinwheel', tx: 432, ty: 706, baseRot: -10, maxR: 650 },
  5: { name: 'Penta Star', tx: 430, ty: 734, baseRot: 0, maxR: 678 },
  6: { name: 'Hexa Rosette', tx: 428, ty: 768, baseRot: 0, maxR: 712 },
  7: { name: 'Hepta Vortex', tx: 414, ty: 856, baseRot: 0, maxR: 801 },
  8: { name: 'Octa Pinwheel', tx: 400, ty: 932, baseRot: 0, maxR: 878 },
  9: { name: 'Nona Ring', tx: 386, ty: 1005, baseRot: 0, maxR: 952 },
  10: { name: 'Deca Wheel', tx: 372, ty: 1076, baseRot: 0, maxR: 1024 },
};

// Exact signature Main_Shape paths in 700x700 local space
export const MAIN_SHAPE_UNDERSIDE_PATH =
  'M 379 466 L 463 466 A 87 87 0 0 1 550 553 A 87 87 0 0 1 463 640 L 379 640 Z';

export const MAIN_SHAPE_FRONT_PATH =
  'M 464.30 75.00 A 50 50 0 0 1 550 110 L 550 553 A 87 87 0 0 0 463 466 L 200 466 A 50 50 0 0 1 164.30 381.00 Z';

export const MAIN_SHAPE_OPTICAL_CENTER = { x: 418, y: 338 };

/**
 * Transform a local (x, y) coordinate through the exact Pinwheel matrix:
 * translate(cx, cy) rotate(deg) scale(s) translate(-tx, -ty)
 */
export function transformPinwheelPoint(
  localX: number,
  localY: number,
  cx: number,
  cy: number,
  deg: number,
  scale: number,
  tx: number,
  ty: number
): { x: number; y: number } {
  const dx = (localX - tx) * scale;
  const dy = (localY - ty) * scale;
  const rad = (deg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    x: cx + dx * cos - dy * sin,
    y: cy + dx * sin + dy * cos,
  };
}

/**
 * Vertical anti-overlap relaxation solver (relaxYs).
 * Keeps callout labels strictly inside [minY, maxY] with minimum spacing `minGap`
 * while preserving original vertical ordering as closely as possible.
 */
export function relaxYs(
  targets: number[],
  minGap: number,
  minY: number,
  maxY: number
): number[] {
  const n = targets.length;
  if (n === 0) return [];
  if (n === 1) return [Math.max(minY, Math.min(maxY, targets[0]))];

  // Work on indexed items sorted by target Y
  const indexed = targets.map((y, idx) => ({ y, idx }));
  indexed.sort((a, b) => a.y - b.y);

  const avail = Math.max(0, maxY - minY);
  const effectiveGap = Math.min(minGap, n > 1 ? avail / (n - 1) : minGap);

  const ys = indexed.map((item) => Math.max(minY, Math.min(maxY, item.y)));

  // Iterative forward/backward constraint relaxation
  for (let iter = 0; iter < 32; iter++) {
    // Forward push down
    for (let i = 1; i < n; i++) {
      if (ys[i] - ys[i - 1] < effectiveGap) {
        const mid = (ys[i] + ys[i - 1]) / 2;
        ys[i - 1] = mid - effectiveGap / 2;
        ys[i] = mid + effectiveGap / 2;
      }
    }
    // Clamp top & push down
    if (ys[0] < minY) {
      ys[0] = minY;
      for (let i = 1; i < n; i++) {
        if (ys[i] < ys[i - 1] + effectiveGap) {
          ys[i] = ys[i - 1] + effectiveGap;
        }
      }
    }
    // Clamp bottom & push up
    if (ys[n - 1] > maxY) {
      ys[n - 1] = maxY;
      for (let i = n - 2; i >= 0; i--) {
        if (ys[i] > ys[i + 1] - effectiveGap) {
          ys[i] = ys[i + 1] - effectiveGap;
        }
      }
    }
  }

  // Final strict clamp
  for (let i = 0; i < n; i++) {
    ys[i] = Math.max(minY, Math.min(maxY, ys[i]));
  }

  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    out[indexed[i].idx] = ys[i];
  }
  return out;
}

/**
 * Clean word wrapper returning up to `maxLines` lines with ellipsis on overflow.
 */
export function wrapText(text: string, maxChars: number, maxLines = 3): string[] {
  const clean = (text || '').trim().replace(/\s+/g, ' ');
  if (!clean) return [];
  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        current = word;
      } else {
        // Hard break long word
        lines.push(word.slice(0, Math.max(1, maxChars - 1)) + '…');
        current = '';
      }
      if (lines.length === maxLines) {
        // Append ellipsis to last line if words remain
        const last = lines[maxLines - 1];
        if (!last.endsWith('…')) {
          lines[maxLines - 1] =
            last.length >= maxChars
              ? last.slice(0, Math.max(1, maxChars - 1)).trimEnd() + '…'
              : last + '…';
        }
        return lines;
      }
    }
  }

  if (current) {
    if (lines.length < maxLines) {
      lines.push(current);
    } else {
      const last = lines[maxLines - 1];
      if (!last.endsWith('…')) {
        lines[maxLines - 1] =
          last.slice(0, Math.max(1, maxChars - 1)).trimEnd() + '…';
      }
    }
  }

  return lines.slice(0, maxLines);
}

/**
 * Word-wrap without ellipsis truncation so flexible auto-sizing cards expand cleanly
 * to show all user text without cutting off lines with "...".
 */
export function wrapTextAuto(text: string, maxChars: number, safetyMaxLines = 14): string[] {
  const cleaned = text.replace(/\r\n/g, '\n').trim();
  if (!cleaned) return [];
  const limit = Math.max(6, Math.floor(maxChars));
  const lines: string[] = [];

  for (const para of cleaned.split('\n')) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      if (lines.length < safetyMaxLines) lines.push('');
      continue;
    }
    let current = '';
    for (const word of words) {
      if (!current) {
        if (word.length <= limit) {
          current = word;
        } else {
          // Break unusually long tokens gracefully across lines without ellipsis
          let rest = word;
          while (rest.length > limit && lines.length < safetyMaxLines) {
            lines.push(rest.slice(0, limit));
            rest = rest.slice(limit);
          }
          current = rest;
        }
      } else if (current.length + 1 + word.length <= limit) {
        current = `${current} ${word}`;
      } else {
        if (lines.length < safetyMaxLines) lines.push(current);
        if (word.length <= limit) {
          current = word;
        } else {
          let rest = word;
          while (rest.length > limit && lines.length < safetyMaxLines) {
            lines.push(rest.slice(0, limit));
            rest = rest.slice(limit);
          }
          current = rest;
        }
      }
      if (lines.length >= safetyMaxLines) break;
    }
    if (current && lines.length < safetyMaxLines) {
      lines.push(current);
    }
    if (lines.length >= safetyMaxLines) break;
  }

  return lines.slice(0, safetyMaxLines);
}

/**
 * Largest-remainder integer allocation summing to exactly 100 (for Waffle 10x10).
 */
export function allocateWaffle100(values: number[]): number[] {
  const safe = values.map((v) => Math.max(0, Number.isFinite(v) ? v : 0));
  const total = safe.reduce((a, b) => a + b, 0);
  if (total <= 0) {
    const base = Math.floor(100 / Math.max(1, safe.length));
    const rem = 100 - base * safe.length;
    return safe.map((_, i) => base + (i < rem ? 1 : 0));
  }

  const exact = safe.map((v) => (v / total) * 100);
  const floors = exact.map((e) => Math.floor(e));
  let remainder = 100 - floors.reduce((a, b) => a + b, 0);

  const fractions = exact
    .map((e, idx) => ({ idx, frac: e - floors[idx] }))
    .sort((a, b) => b.frac - a.frac);

  for (let i = 0; i < remainder && i < fractions.length; i++) {
    floors[fractions[i].idx] += 1;
  }

  return floors;
}

export function escapeXml(str: string): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function formatMetric(val: number, unit: string): string {
  const num = Number.isFinite(val) ? val : 0;
  const formatted =
    Math.abs(num) >= 1000 && Number.isInteger(num)
      ? num.toLocaleString('id-ID')
      : Number.isInteger(num)
      ? String(num)
      : num.toFixed(1).replace(/\.0$/, '');
  const u = (unit || '').trim();
  if (!u) return formatted;
  if (u === '%' || u === '°') return `${formatted}${u}`;
  if (u === 'Rp' || u === '$' || u === '€') return `${u}${formatted}`;
  return `${formatted} ${u}`;
}
