import { CustomIconData, CustomSvgShape } from '../types/infographic';

export const MAX_RECOLORABLE_SVG_COLORS = 5;

const DANGEROUS_TAGS = ['script', 'foreignobject', 'iframe', 'object', 'embed', 'link', 'meta'];

const NAMED_COLORS: Record<string, string> = {
  black: '#000000',
  white: '#FFFFFF',
  red: '#FF0000',
  green: '#008000',
  blue: '#0000FF',
  yellow: '#FFFF00',
  cyan: '#00FFFF',
  aqua: '#00FFFF',
  magenta: '#FF00FF',
  fuchsia: '#FF00FF',
  gray: '#808080',
  grey: '#808080',
  silver: '#C0C0C0',
  maroon: '#800000',
  olive: '#808000',
  lime: '#00FF00',
  teal: '#008080',
  navy: '#000080',
  purple: '#800080',
  orange: '#FFA500',
  pink: '#FFC0CB',
  gold: '#FFD700',
  indigo: '#4B0082',
  violet: '#EE82EE',
  coral: '#FF7F50',
  crimson: '#DC143C',
  turquoise: '#40E0D0',
  salmon: '#FA8072',
  brown: '#A52A2A',
  beige: '#F5F5DC',
  ivory: '#FFFFF0',
  khaki: '#F0E68C',
  lavender: '#E6E6FA',
  plum: '#DDA0DD',
  orchid: '#DA70D6',
  tan: '#D2B48C',
  wheat: '#F5DEB3',
  chocolate: '#D2691E',
  tomato: '#FF6347',
  skyblue: '#87CEEB',
  steelblue: '#4682B4',
  royalblue: '#4169E1',
  midnightblue: '#191970',
  slategray: '#708090',
  slategrey: '#708090',
  darkgray: '#A9A9A9',
  darkgrey: '#A9A9A9',
  lightgray: '#D3D3D3',
  lightgrey: '#D3D3D3',
  dimgray: '#696969',
  dimgrey: '#696969',
  whitesmoke: '#F5F5F5',
};

/**
 * Strictly validates that an uploaded file is a genuine .svg vector file.
 */
export function validateStrictSvgFile(file: File): void {
  const lowerName = file.name.toLowerCase();
  const isSvgExt = lowerName.endsWith('.svg');
  const isSvgMime = !file.type || file.type === 'image/svg+xml' || file.type === 'text/xml';
  if (!isSvgExt || !isSvgMime) {
    throw new Error('Only .svg vector files are accepted so colors and stroke thickness remain editable.');
  }
}

/**
 * Converts a CSS/SVG color token (#RGB, #RRGGBB, rgb(), rgba(), named color) into canonical #RRGGBB.
 * Returns null for none, transparent, currentColor, inherit, or url(...).
 */
export function normalizeSvgColorToken(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/\s*!important$/i, '').trim();
  const lower = cleaned.toLowerCase();
  if (
    !lower ||
    lower === 'none' ||
    lower === 'transparent' ||
    lower === 'currentcolor' ||
    lower === 'inherit' ||
    lower === 'initial' ||
    lower === 'unset' ||
    lower.startsWith('url(')
  ) {
    return null;
  }

  if (NAMED_COLORS[lower]) {
    return NAMED_COLORS[lower];
  }

  const hexMatch = cleaned.match(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/);
  if (hexMatch) {
    const body = hexMatch[1];
    if (body.length === 3) {
      return `#${body[0]}${body[0]}${body[1]}${body[1]}${body[2]}${body[2]}`.toUpperCase();
    }
    if (body.length === 8) {
      // Ignore fully transparent #RRGGBB00
      if (body.slice(6).toLowerCase() === '00') return null;
      return `#${body.slice(0, 6)}`.toUpperCase();
    }
    return `#${body}`.toUpperCase();
  }

  const rgbMatch = cleaned.match(
    /^rgba?\(\s*([\d.]+%?)\s*[,\s]\s*([\d.]+%?)\s*[,\s]\s*([\d.]+%?)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i
  );
  if (rgbMatch) {
    if (rgbMatch[4] !== undefined) {
      const a = rgbMatch[4].endsWith('%') ? parseFloat(rgbMatch[4]) / 100 : parseFloat(rgbMatch[4]);
      if (Number.isFinite(a) && a <= 0.001) return null;
    }
    const toByte = (v: string) => {
      const n = v.endsWith('%') ? (parseFloat(v) / 100) * 255 : parseFloat(v);
      return Math.max(0, Math.min(255, Math.round(n)));
    };
    const r = toByte(rgbMatch[1]);
    const g = toByte(rgbMatch[2]);
    const b = toByte(rgbMatch[3]);
    return `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
  }

  return null;
}

/**
 * Inspects an SVG DOM tree and extracts all unique canonical HEX colors sorted by usage frequency.
 * Inspects fill, stroke, stop-color, inline style rules, and embedded <style> blocks.
 */
export function detectSvgUniqueColors(svgEl: Element): string[] {
  const counts = new Map<string, number>();

  const record = (raw: string | null | undefined) => {
    const hex = normalizeSvgColorToken(raw);
    if (!hex) return;
    counts.set(hex, (counts.get(hex) ?? 0) + 1);
  };

  const inspectStyleText = (cssText: string) => {
    const propRegex = /(?:^|[;{]\s*)(fill|stroke|stop-color|color)\s*:\s*([^;}"']+)/gi;
    let m: RegExpExecArray | null;
    while ((m = propRegex.exec(cssText)) !== null) {
      record(m[2]);
    }
  };

  // Check root <svg> attributes
  record(svgEl.getAttribute('fill'));
  record(svgEl.getAttribute('stroke'));
  const rootStyle = svgEl.getAttribute('style');
  if (rootStyle) inspectStyleText(rootStyle);

  // Check all child elements including <stop> and <style>
  svgEl.querySelectorAll('*').forEach((el) => {
    const tag = el.tagName.toLowerCase();
    if (tag === 'style') {
      if (el.textContent) inspectStyleText(el.textContent);
      return;
    }
    record(el.getAttribute('fill'));
    record(el.getAttribute('stroke'));
    record(el.getAttribute('stop-color'));
    const st = el.getAttribute('style');
    if (st) inspectStyleText(st);
  });

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([hex]) => hex);
}

/**
 * Normalizes all color expressions inside an SVG tree to uppercase #RRGGBB so color replacement
 * works identically regardless of whether the source used #rgb, rgb(), or named colors.
 */
function canonicalizeSvgElementColors(svgEl: Element): void {
  const replaceProp = (el: Element, attr: string) => {
    const val = el.getAttribute(attr);
    const hex = normalizeSvgColorToken(val);
    if (hex) el.setAttribute(attr, hex);
  };

  svgEl.querySelectorAll('*').forEach((el) => {
    const tag = el.tagName.toLowerCase();
    if (tag === 'style' && el.textContent) {
      el.textContent = el.textContent.replace(
        /(fill|stroke|stop-color|color)\s*:\s*([^;}"']+)/gi,
        (full, prop: string, val: string) => {
          const hex = normalizeSvgColorToken(val);
          return hex ? `${prop}:${hex}` : full;
        }
      );
      return;
    }
    replaceProp(el, 'fill');
    replaceProp(el, 'stroke');
    replaceProp(el, 'stop-color');
    const st = el.getAttribute('style');
    if (st) {
      const updated = st.replace(
        /(fill|stroke|stop-color|color)\s*:\s*([^;]+)/gi,
        (full, prop: string, val: string) => {
          const hex = normalizeSvgColorToken(val);
          return hex ? `${prop}:${hex}` : full;
        }
      );
      el.setAttribute('style', updated);
    }
  });
}

/**
 * Prefixes all internal id="..." and url(#...) / href="#..." references inside an uploaded SVG
 * so complex multi-color SVGs with <linearGradient>, <clipPath>, or <mask> never collide across items.
 */
function scopeInternalSvgIds(innerSvg: string, prefix: string): string {
  const idMatches = Array.from(innerSvg.matchAll(/\bid="([^"]+)"/g)).map((m) => m[1]);
  if (idMatches.length === 0) return innerSvg;
  let scoped = innerSvg;
  const uniqueIds = Array.from(new Set(idMatches));
  uniqueIds.forEach((origId) => {
    const nextId = `${prefix}-${origId}`;
    const esc = origId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    scoped = scoped
      .replace(new RegExp(`\\bid="${esc}"`, 'g'), `id="${nextId}"`)
      .replace(new RegExp(`url\\(#${esc}\\)`, 'g'), `url(#${nextId})`)
      .replace(new RegExp(`href="#${esc}"`, 'g'), `href="#${nextId}"`);
  });
  return scoped;
}

function sanitizeSvgTree(svgEl: Element): void {
  DANGEROUS_TAGS.forEach((tag) => {
    svgEl.querySelectorAll(tag).forEach((el) => el.remove());
  });
  svgEl.querySelectorAll('*').forEach((el) => {
    Array.from(el.attributes).forEach((attr) => {
      if (attr.name.toLowerCase().startsWith('on')) {
        el.removeAttribute(attr.name);
      }
      if (
        (attr.name === 'href' || attr.name === 'xlink:href') &&
        attr.value.trim().toLowerCase().startsWith('javascript:')
      ) {
        el.removeAttribute(attr.name);
      }
    });
  });
}

function extractViewBox(svgEl: Element, defaultW: number, defaultH: number): { w: number; h: number } {
  const vbAttr = svgEl.getAttribute('viewBox');
  if (vbAttr) {
    const parts = vbAttr
      .trim()
      .split(/[\s,]+/)
      .map(Number)
      .filter((n) => Number.isFinite(n));
    if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
      return { w: parts[2], h: parts[3] };
    }
  }
  const w = parseFloat(svgEl.getAttribute('width') || '');
  const h = parseFloat(svgEl.getAttribute('height') || '');
  return {
    w: Number.isFinite(w) && w > 0 ? w : defaultW,
    h: Number.isFinite(h) && h > 0 ? h : defaultH,
  };
}

/**
 * Safely parses a user-uploaded .svg file as a Universal Custom Shape.
 * Enforces the 5-color recoloring rule:
 * - <= 5 unique colors: isRecolorable = true (supports palette matching & individual color overrides)
 * - > 5 unique colors: isRecolorable = false (complex illustration; original artwork colors locked)
 */
export function parseCustomSvgFile(rawText: string, fileName: string): CustomSvgShape {
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawText, 'image/svg+xml');
  const svgEl = doc.querySelector('svg');

  if (!svgEl || doc.querySelector('parsererror')) {
    throw new Error('Invalid or corrupted SVG file.');
  }

  sanitizeSvgTree(svgEl);
  const { w: vbW, h: vbH } = extractViewBox(svgEl, 700, 700);
  const detectedColors = detectSvgUniqueColors(svgEl);
  const colorCount = detectedColors.length;
  const isRecolorable = colorCount <= MAX_RECOLORABLE_SVG_COLORS;

  if (isRecolorable) {
    canonicalizeSvgElementColors(svgEl);
  }

  const rawInner = svgEl.innerHTML.trim();
  if (!rawInner) {
    throw new Error('The uploaded SVG file does not contain any vector paths or shapes.');
  }

  const prefix = `cshape-${Date.now().toString(36)}`;
  const scopedInner = scopeInternalSvgIds(rawInner, prefix);

  // Pick top 2 non-white/non-black colors if present, else top 2 detected colors
  const chromatic = detectedColors.filter((h) => h !== '#FFFFFF' && h !== '#000000');
  const sourcePool = chromatic.length > 0 ? chromatic : detectedColors;

  return {
    name: fileName.replace(/\.svg$/i, ''),
    rawInnerSvg: scopedInner,
    viewBoxWidth: vbW,
    viewBoxHeight: vbH,
    opticalX: 350,
    opticalY: 350,
    useColorReplace: isRecolorable,
    primarySourceColor: isRecolorable ? (sourcePool[0] ?? null) : null,
    secondarySourceColor: isRecolorable ? (sourcePool[1] ?? null) : null,
    detectedColors,
    colorCount,
    isRecolorable,
    colorOverrides: {},
  };
}

/**
 * Safely parses a user-uploaded SVG icon.
 * Enforces the 5-color recoloring rule:
 * - 0–1 color: recolorable monochrome icon (maps seamlessly to active Icon Paint & Stroke Width)
 * - 2–5 colors: recolorable multi-color icon (supports active Icon Paint or per-swatch overrides)
 * - > 5 colors: complex multi-color illustration (original colors locked; warning shown to user)
 */
export function parseCustomIconSvg(rawText: string, fileName: string): CustomIconData {
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawText, 'image/svg+xml');
  const svgEl = doc.querySelector('svg');

  if (!svgEl || doc.querySelector('parsererror')) {
    throw new Error('Invalid or corrupted SVG icon file. Please upload a valid .svg file.');
  }

  sanitizeSvgTree(svgEl);
  const { w: vbW, h: vbH } = extractViewBox(svgEl, 24, 24);
  const detectedColors = detectSvgUniqueColors(svgEl);
  const colorCount = detectedColors.length;
  const isRecolorable = colorCount <= MAX_RECOLORABLE_SVG_COLORS;

  const rootStroke = svgEl.getAttribute('stroke');
  const rootFill = svgEl.getAttribute('fill');
  let hasStroke = Boolean(rootStroke && rootStroke !== 'none' && rootStroke !== 'transparent');
  if (rootFill === 'none') hasStroke = true;

  if (isRecolorable) {
    canonicalizeSvgElementColors(svgEl);

    // For monochrome (0 or 1 color) icons, normalize fills & strokes to currentColor
    // and bind stroke-width to __DYNAMIC_SW__ so active Icon Paint & Stroke Width work seamlessly.
    if (colorCount <= 1) {
      svgEl.querySelectorAll('*').forEach((el) => {
        const style = el.getAttribute('style');
        if (style) {
          const cleaned = style
            .replace(/fill\s*:\s*(?!none|transparent)[^;]+/gi, 'fill:currentColor')
            .replace(/stroke\s*:\s*(?!none|transparent)[^;]+/gi, 'stroke:currentColor')
            .replace(/stroke-width\s*:\s*[^;]+/gi, 'stroke-width:__DYNAMIC_SW__');
          el.setAttribute('style', cleaned);
        }

        const fill = el.getAttribute('fill');
        if (fill && fill !== 'none' && fill !== 'transparent') {
          el.setAttribute('fill', 'currentColor');
        }
        const stroke = el.getAttribute('stroke');
        if (stroke && stroke !== 'none' && stroke !== 'transparent') {
          hasStroke = true;
          el.setAttribute('stroke', 'currentColor');
        }
        if (el.hasAttribute('stroke-width')) {
          hasStroke = true;
          el.setAttribute('stroke-width', '__DYNAMIC_SW__');
        }
      });
    } else {
      // 2..5 color recolorable icons: still bind stroke-width so user can tune line thickness
      svgEl.querySelectorAll('*').forEach((el) => {
        const stroke = el.getAttribute('stroke');
        if (stroke && stroke !== 'none' && stroke !== 'transparent') {
          hasStroke = true;
        }
        if (el.hasAttribute('stroke-width')) {
          hasStroke = true;
          el.setAttribute('stroke-width', '__DYNAMIC_SW__');
        }
      });
    }
  }

  const rawInner = svgEl.innerHTML.trim();
  if (!rawInner) {
    throw new Error('The uploaded SVG icon contains no drawable vector elements.');
  }

  const prefix = `cicon-${Date.now().toString(36)}-${Math.floor(Math.random() * 999)}`;
  const innerSvg = scopeInternalSvgIds(rawInner, prefix);

  return {
    id: `uicon-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    name: fileName.replace(/\.svg$/i, ''),
    innerSvg,
    viewBoxWidth: vbW,
    viewBoxHeight: vbH,
    hasStroke,
    detectedColors,
    colorCount,
    isRecolorable,
    colorOverrides: {},
  };
}

/**
 * Helper to apply user color overrides (or active paint fallback) to a recolorable 2..5 color SVG string.
 */
export function applySvgColorMap(
  svgMarkup: string,
  detectedColors: string[],
  overrides: Record<string, string> | undefined
): string {
  if (!overrides || Object.keys(overrides).length === 0) return svgMarkup;
  let out = svgMarkup;
  // Use temporary placeholders to prevent A->B->A cascading swaps
  const tokens: Array<{ placeholder: string; target: string }> = [];
  detectedColors.forEach((srcHex, idx) => {
    const next = overrides[srcHex];
    if (!next || next.toUpperCase() === srcHex.toUpperCase()) return;
    const placeholder = `__SVG_COL_${idx}__`;
    const esc = srcHex.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(esc, 'gi'), placeholder);
    tokens.push({ placeholder, target: next });
  });
  tokens.forEach(({ placeholder, target }) => {
    out = out.replace(new RegExp(placeholder, 'g'), target);
  });
  return out;
}
