import {
  CanvasBgMode,
  ColorConfig,
  ElementColorOverrides,
  ObjectFillStyle,
  ObjectStyleConfig,
  PaintSpec,
} from '../types/infographic';

export const BRAND_TOKENS = {
  ink: '#0B0F14',
  navy: '#0B1A5C',
  royal: '#2F5BFF',
  lime: '#D4F53C',
  white: '#FFFFFF',
  ice: '#EEF2FF',
  iceSoft: '#F2F5FF',
} as const;

// Official Brand Demo ramp: Navy -> Deep Royal -> Royal -> Sky Royal -> Mint -> Lime
export const OFFICIAL_DEMO_STOPS = [
  '#0B1A5C',
  '#1B38B8',
  '#2F5BFF',
  '#5D84FF',
  '#84DF96',
  '#D4F53C',
] as const;

export interface DerivedItemColor {
  base: string;
  light: string;       // +10% L
  foldDark: string;    // -19% L for ribbon folds
  foldShadow: string;  // -31% L
  tintBg: string;      // 88% white mix
  opacity: number;     // 0..1 (Figma alpha support)
  textOnBase: '#0B0F14' | '#FFFFFF';
  textOnLight: '#0B0F14' | '#FFFFFF';
  textOnFold: '#0B0F14' | '#FFFFFF';
}

export interface CanvasTheme {
  bgFill: string | null; // null = transparent
  isDark: boolean;
  /** Generated SVG <defs> for any global element linear/radial gradient overrides. */
  defs: string;
  titleColor: string;
  subtitleColor: string;
  bodyColor: string;
  mutedColor: string;
  lineColor: string;
  connectorColor: string;
  cardFill: string;
  cardStroke: string;
  badgeBg: string;
  badgeText: string;
  accent: string;
  ctaColor: string;
  footerColor: string;
  iconColorOverride: string | null;
  numberColorOverride: string | null;
  badgeBgOverride: string | null;
  badgeBgPrimaryHex: string | null;
  anchorColorOverride: string | null;
}

export function normalizeHex(input: string, fallback = '#2F5BFF'): string {
  const clean = input.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return (
      '#' +
      clean
        .split('')
        .map((ch) => ch + ch)
        .join('')
        .toUpperCase()
    );
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return '#' + clean.toUpperCase();
  }
  return fallback;
}

export function isValidHex(input: string): boolean {
  return /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(input.trim());
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const norm = normalizeHex(hex);
  const num = parseInt(norm.slice(1), 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const { r: r255, g: g255, b: b255 } = hexToRgb(hex);
  const r = r255 / 255;
  const g = g255 / 255;
  const b = b255 / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h *= 60;
  }

  return { h, s: s * 100, l: l * 100 };
}

export function hslToHex(h: number, s: number, l: number): string {
  const hh = ((h % 360) + 360) % 360;
  const ss = Math.max(0, Math.min(100, s)) / 100;
  const ll = Math.max(0, Math.min(100, l)) / 100;

  const c = (1 - Math.abs(2 * ll - 1)) * ss;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = ll - c / 2;

  let r = 0,
    g = 0,
    b = 0;
  if (hh < 60) {
    r = c;
    g = x;
  } else if (hh < 120) {
    r = x;
    g = c;
  } else if (hh < 180) {
    g = c;
    b = x;
  } else if (hh < 240) {
    g = x;
    b = c;
  } else if (hh < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }

  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

/**
 * HSV / HSB conversions for Figma-style 2D SV Picker
 */
export function rgbToHsv(r255: number, g255: number, b255: number): { h: number; s: number; v: number } {
  const r = r255 / 255;
  const g = g255 / 255;
  const b = b255 / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  const s = max === 0 ? 0 : d / max;
  const v = max;

  if (d !== 0) {
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h *= 60;
  }
  return { h: Math.round(h), s: Math.round(s * 100), v: Math.round(v * 100) };
}

export function hsvToRgb(h: number, s100: number, v100: number): { r: number; g: number; b: number } {
  const hh = ((h % 360) + 360) % 360;
  const s = Math.max(0, Math.min(100, s100)) / 100;
  const v = Math.max(0, Math.min(100, v100)) / 100;
  const c = v * s;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = v - c;

  let r = 0,
    g = 0,
    b = 0;
  if (hh < 60) {
    r = c;
    g = x;
  } else if (hh < 120) {
    r = x;
    g = c;
  } else if (hh < 180) {
    g = c;
    b = x;
  } else if (hh < 240) {
    g = x;
    b = c;
  } else if (hh < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }

  return {
    r: Math.round((r + m) * 255),
    g: Math.round((g + m) * 255),
    b: Math.round((b + m) * 255),
  };
}

export function hexToHsv(hex: string): { h: number; s: number; v: number } {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHsv(r, g, b);
}

export function hsvToHex(h: number, s: number, v: number): string {
  const { r, g, b } = hsvToRgb(h, s, v);
  return rgbToHex(r, g, b);
}

export function mixHex(hexA: string, hexB: string, t: number): string {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const u = Math.max(0, Math.min(1, t));
  return rgbToHex(
    a.r + (b.r - a.r) * u,
    a.g + (b.g - a.g) * u,
    a.b + (b.b - a.b) * u
  );
}

export function shiftLightness(hex: string, deltaL: number): string {
  const { h, s, l } = hexToHsl(hex);
  return hslToHex(h, s, Math.max(4, Math.min(96, l + deltaL)));
}

/**
 * Creates a clean PaintSpec from a single HEX color.
 */
export function createSolidPaint(hex: string): PaintSpec {
  const norm = normalizeHex(hex);
  return {
    style: 'solid',
    color: norm,
    endColor: shiftLightness(norm, -18),
    angle: 135,
  };
}

/**
 * Safely migrates legacy HEX strings or partial objects into a full PaintSpec (or null).
 */
export function normalizePaintSpec(val: PaintSpec | string | null | undefined): PaintSpec | null {
  if (!val) return null;
  if (typeof val === 'string') {
    return isValidHex(val) ? createSolidPaint(val) : null;
  }
  if (typeof val === 'object' && typeof val.color === 'string' && isValidHex(val.color)) {
    const start = normalizeHex(val.color);
    const end =
      typeof val.endColor === 'string' && isValidHex(val.endColor)
        ? normalizeHex(val.endColor)
        : shiftLightness(start, -18);
    const style: ObjectFillStyle =
      val.style === 'linear' || val.style === 'radial' ? val.style : 'solid';
    const angle = Number.isFinite(val.angle) ? Math.max(0, Math.min(360, val.angle)) : 135;
    return { style, color: start, endColor: end, angle };
  }
  return null;
}

/**
 * Formats a PaintSpec as a CSS background value for live UI swatches.
 */
export function paintSpecToCss(spec: PaintSpec | null | undefined, fallbackHex = '#2F5BFF'): string {
  if (!spec) return fallbackHex;
  const start = normalizeHex(spec.color, fallbackHex);
  if (spec.style === 'solid') return start;
  const end = normalizeHex(spec.endColor, shiftLightness(start, -18));
  if (spec.style === 'radial') {
    return `radial-gradient(circle at 35% 30%, ${start} 0%, ${end} 100%)`;
  }
  const angle = Number.isFinite(spec.angle) ? spec.angle : 135;
  return `linear-gradient(${angle}deg, ${start} 0%, ${end} 100%)`;
}

export interface UserSpaceBounds {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ResolvedPaint {
  def: string;
  paint: string;
  primaryHex: string;
  isGradient: boolean;
}

/**
 * Resolves any PaintSpec (Solid / Linear Gradient / Radial Gradient) into an SVG paint value + optional <defs>.
 * When userSpaceBounds is supplied, uses gradientUnits="userSpaceOnUse" so horizontal/vertical lines,
 * thin strokes, and 1D connectors render gradients crisply without disappearing.
 */
export function resolvePaintSpec(
  id: string,
  spec: PaintSpec | string | null | undefined,
  fallback: string,
  userSpaceBounds?: UserSpaceBounds
): ResolvedPaint {
  const norm = normalizePaintSpec(spec);
  if (!norm) {
    return {
      def: '',
      paint: fallback,
      primaryHex: isValidHex(fallback) ? normalizeHex(fallback) : '#2F5BFF',
      isGradient: false,
    };
  }

  if (norm.style === 'solid') {
    return {
      def: '',
      paint: norm.color,
      primaryHex: norm.color,
      isGradient: false,
    };
  }

  const start = norm.color;
  const end = norm.endColor;
  const mid = mixHex(start, end, 0.5);

  if (norm.style === 'radial') {
    if (userSpaceBounds) {
      const cx = userSpaceBounds.x + userSpaceBounds.w * 0.5;
      const cy = userSpaceBounds.y + userSpaceBounds.h * 0.5;
      const r = Math.max(20, Math.hypot(userSpaceBounds.w, userSpaceBounds.h) * 0.52);
      const def = `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}">
        <stop offset="0%" stop-color="${start}" />
        <stop offset="55%" stop-color="${mid}" />
        <stop offset="100%" stop-color="${end}" />
      </radialGradient>`;
      return { def, paint: `url(#${id})`, primaryHex: start, isGradient: true };
    }
    const def = `<radialGradient id="${id}" cx="35%" cy="30%" r="75%" fx="30%" fy="25%">
      <stop offset="0%" stop-color="${start}" />
      <stop offset="55%" stop-color="${mid}" />
      <stop offset="100%" stop-color="${end}" />
    </radialGradient>`;
    return { def, paint: `url(#${id})`, primaryHex: start, isGradient: true };
  }

  // Linear gradient
  const rad = ((norm.angle - 90) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  if (userSpaceBounds) {
    const cx = userSpaceBounds.x + userSpaceBounds.w * 0.5;
    const cy = userSpaceBounds.y + userSpaceBounds.h * 0.5;
    const rx = userSpaceBounds.w * 0.5;
    const ry = userSpaceBounds.h * 0.5;
    const x1 = cx - cos * rx;
    const y1 = cy - sin * ry;
    const x2 = cx + cos * rx;
    const y2 = cy + sin * ry;
    const def = `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}">
      <stop offset="0%" stop-color="${start}" />
      <stop offset="50%" stop-color="${mid}" />
      <stop offset="100%" stop-color="${end}" />
    </linearGradient>`;
    return { def, paint: `url(#${id})`, primaryHex: start, isGradient: true };
  }

  const x1 = Math.round((0.5 - cos * 0.5) * 100);
  const y1 = Math.round((0.5 - sin * 0.5) * 100);
  const x2 = Math.round((0.5 + cos * 0.5) * 100);
  const y2 = Math.round((0.5 + sin * 0.5) * 100);
  const def = `<linearGradient id="${id}" x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%">
    <stop offset="0%" stop-color="${start}" />
    <stop offset="50%" stop-color="${mid}" />
    <stop offset="100%" stop-color="${end}" />
  </linearGradient>`;
  return { def, paint: `url(#${id})`, primaryHex: start, isGradient: true };
}

/**
 * Exact WCAG 2.1 relative luminance calculation.
 * Returns #0B0F14 on bright fills (like Lime #D4F53C) and #FFFFFF on dark fills (like Navy/Royal).
 */
export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function getContrastText(hex: string): '#0B0F14' | '#FFFFFF' {
  const lum = getRelativeLuminance(hex);
  const inkLum = getRelativeLuminance('#0B0F14');
  const whiteLum = 1.0;
  const contrastInk = (lum + 0.05) / (inkLum + 0.05);
  const contrastWhite = (whiteLum + 0.05) / (lum + 0.05);
  return contrastInk >= contrastWhite ? '#0B0F14' : '#FFFFFF';
}

export function deriveColorSet(baseHex: string, alphaPercent = 100): DerivedItemColor {
  const base = normalizeHex(baseHex);
  const light = shiftLightness(base, 10);
  const foldDark = shiftLightness(base, -19);
  const foldShadow = shiftLightness(base, -31);
  const tintBg = mixHex(base, '#FFFFFF', 0.88);
  const opacity = Math.max(0.05, Math.min(1, (Number.isFinite(alphaPercent) ? alphaPercent : 100) / 100));
  return {
    base,
    light,
    foldDark,
    foldShadow,
    tintBg,
    opacity,
    textOnBase: getContrastText(base),
    textOnLight: getContrastText(light),
    textOnFold: getContrastText(foldDark),
  };
}

export function sampleMultiStopRamp(stops: readonly string[], count: number): string[] {
  const n = Math.max(1, count);
  if (n === 1) return [stops[2] ?? stops[0]];
  const result: string[] = [];
  const lastIdx = stops.length - 1;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const scaled = t * lastIdx;
    const lo = Math.floor(scaled);
    const hi = Math.min(lastIdx, lo + 1);
    const frac = scaled - lo;
    result.push(mixHex(stops[lo], stops[hi], frac));
  }
  return result;
}

/**
 * Computes derived palette for N items according to active ColorConfig mode (including Figma opacity).
 */
export function resolveItemPalette(config: ColorConfig, count: number): DerivedItemColor[] {
  const n = Math.max(1, count);
  const items: Array<{ hex: string; alpha: number }> = [];

  if (config.mode === 'demo') {
    const hexes = sampleMultiStopRamp(OFFICIAL_DEMO_STOPS, n);
    hexes.forEach((hex) => items.push({ hex, alpha: 100 }));
  } else if (config.mode === 'single') {
    const center = normalizeHex(config.singleHex, BRAND_TOKENS.royal);
    const alpha = config.singleAlpha ?? 100;
    const { h, s, l } = hexToHsl(center);
    const spread = n <= 1 ? 0 : Math.min(26, 8 + n * 2.2);
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0.5 : i / (n - 1);
      const offset = (t - 0.5) * spread * 2;
      const itemL = Math.max(16, Math.min(82, l + offset));
      const itemS = Math.max(18, Math.min(100, s + (0.5 - Math.abs(t - 0.5)) * 6));
      items.push({ hex: hslToHex(h, itemS, itemL), alpha });
    }
  } else if (config.mode === 'gradient') {
    const start = normalizeHex(config.gradientStart, BRAND_TOKENS.navy);
    const end = normalizeHex(config.gradientEnd, BRAND_TOKENS.lime);
    const a0 = config.gradientStartAlpha ?? 100;
    const a1 = config.gradientEndAlpha ?? 100;
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0 : i / (n - 1);
      items.push({ hex: mixHex(start, end, t), alpha: a0 + (a1 - a0) * t });
    }
  } else {
    const fallbackRamp = sampleMultiStopRamp(OFFICIAL_DEMO_STOPS, n);
    for (let i = 0; i < n; i++) {
      const custom = config.perItemHex[i];
      const hex = custom && isValidHex(custom) ? normalizeHex(custom) : fallbackRamp[i];
      const alpha = config.perItemAlpha?.[i] ?? 100;
      items.push({ hex, alpha });
    }
  }

  return items.map(({ hex, alpha }) => deriveColorSet(hex, alpha));
}

export function resolveCanvasTheme(
  bgMode: CanvasBgMode,
  customBgHex: string,
  palette: DerivedItemColor[],
  elements?: ElementColorOverrides,
  canvasBounds: UserSpaceBounds = { x: 0, y: 0, w: 1200, h: 900 }
): CanvasTheme {
  let bgFill: string | null = '#FFFFFF';
  if (bgMode === 'ice') bgFill = '#F2F5FF';
  else if (bgMode === 'ink') bgFill = '#0B0F14';
  else if (bgMode === 'custom') bgFill = normalizeHex(customBgHex, '#FFFFFF');
  else if (bgMode === 'transparent') bgFill = null;

  const isDark = bgFill !== null ? getRelativeLuminance(bgFill) < 0.25 : false;
  const primary = palette[0]?.base ?? BRAND_TOKENS.royal;
  const accent = palette[Math.min(2, palette.length - 1)]?.base ?? BRAND_TOKENS.royal;

  const baseTheme: CanvasTheme = isDark
    ? {
        bgFill,
        isDark: true,
        defs: '',
        titleColor: '#FFFFFF',
        subtitleColor: '#A9B6D3',
        bodyColor: '#D6DFEF',
        mutedColor: '#8B99B8',
        lineColor: 'rgba(255,255,255,0.16)',
        connectorColor: 'rgba(255,255,255,0.30)',
        cardFill: '#131A26',
        cardStroke: 'rgba(255,255,255,0.12)',
        badgeBg: '#1A2438',
        badgeText: '#D4F53C',
        accent,
        ctaColor: '#D4F53C',
        footerColor: '#8B99B8',
        iconColorOverride: null,
        numberColorOverride: null,
        badgeBgOverride: null,
        badgeBgPrimaryHex: null,
        anchorColorOverride: null,
      }
    : {
        bgFill,
        isDark: false,
        defs: '',
        titleColor: '#0B0F14',
        subtitleColor: '#485673',
        bodyColor: '#2E3A52',
        mutedColor: '#6E7C99',
        lineColor: '#D7E0F5',
        connectorColor: '#B8C6E8',
        cardFill: bgMode === 'ice' ? '#FFFFFF' : '#F6F8FF',
        cardStroke: '#DCE4FA',
        badgeBg: BRAND_TOKENS.navy,
        badgeText: '#FFFFFF',
        accent: primary === '#0B1A5C' ? BRAND_TOKENS.royal : primary,
        ctaColor: BRAND_TOKENS.navy,
        footerColor: '#6E7C99',
        iconColorOverride: null,
        numberColorOverride: null,
        badgeBgOverride: null,
        badgeBgPrimaryHex: null,
        anchorColorOverride: null,
      };

  if (!elements) return baseTheme;

  const defsArr: string[] = [];
  const pick = (
    key: string,
    spec: PaintSpec | string | null | undefined,
    fallback: string,
    useUserSpace = false
  ): { paint: string; primaryHex: string; hasOverride: boolean } => {
    const norm = normalizePaintSpec(spec);
    if (!norm) return { paint: fallback, primaryHex: fallback, hasOverride: false };
    const resolved = resolvePaintSpec(
      `theme-el-${key}`,
      norm,
      fallback,
      useUserSpace ? canvasBounds : undefined
    );
    if (resolved.def) defsArr.push(resolved.def);
    return { paint: resolved.paint, primaryHex: resolved.primaryHex, hasOverride: true };
  };

  // Use userSpaceBounds for text, connectors, icons, numbers, and borders so linear/radial gradients
  // always render cleanly on 1D lines, SVG <text>, and stroked icon paths!
  const titleR = pick('title', elements.titleColor, baseTheme.titleColor, true);
  const subtitleR = pick('subtitle', elements.subtitleColor, baseTheme.subtitleColor, true);
  const bodyR = pick('body', elements.bodyColor, baseTheme.bodyColor, true);
  const footerR = pick('footer', elements.footerColor, baseTheme.footerColor, true);
  const lineR = pick('line', elements.lineColor, baseTheme.connectorColor, true);
  const anchorR = pick('anchor', elements.anchorColor, '#2F5BFF', false);
  const cardFillR = pick('card-fill', elements.cardFillColor, baseTheme.cardFill, false);
  const cardStrokeR = pick('card-stroke', elements.cardStrokeColor, baseTheme.cardStroke, true);
  const badgeBgR = pick('badge-bg', elements.badgeBgColor, baseTheme.badgeBg, false);
  const iconR = pick('icon', elements.iconColor, '#FFFFFF', true);
  const numberR = pick('number', elements.numberColor, '#FFFFFF', true);

  const badgeBgOverride = badgeBgR.hasOverride ? badgeBgR.paint : null;
  const badgeBgPrimaryHex = badgeBgR.hasOverride ? badgeBgR.primaryHex : null;
  const numberColorOverride = numberR.hasOverride ? numberR.paint : null;

  return {
    ...baseTheme,
    defs: defsArr.join('\n'),
    titleColor: titleR.paint,
    subtitleColor: subtitleR.paint,
    bodyColor: bodyR.paint,
    mutedColor: footerR.hasOverride ? footerR.paint : baseTheme.mutedColor,
    footerColor: footerR.paint,
    ctaColor: footerR.hasOverride ? footerR.paint : baseTheme.ctaColor,
    connectorColor: lineR.paint,
    lineColor: lineR.hasOverride ? lineR.paint : baseTheme.lineColor,
    cardFill: cardFillR.paint,
    cardStroke: cardStrokeR.paint,
    badgeBg: badgeBgOverride ?? baseTheme.badgeBg,
    badgeText:
      numberColorOverride ??
      (badgeBgPrimaryHex ? getContrastText(badgeBgPrimaryHex) : baseTheme.badgeText),
    iconColorOverride: iconR.hasOverride ? iconR.paint : null,
    numberColorOverride,
    badgeBgOverride,
    badgeBgPrimaryHex,
    anchorColorOverride: anchorR.hasOverride ? anchorR.paint : null,
  };
}

export interface ResolvedItemFill {
  style: ObjectFillStyle;
  def: string;
  fill: string;
  foldFill: string;
}

/**
 * Resolves Solid, Linear Gradient, or Radial Gradient fill for any item/object across all templates.
 * Respects both global fillStyle/gradientAngle AND per-item fillStyle/gradientEndHex/gradientAngle overrides.
 */
export function resolveItemFill(
  id: string,
  color: DerivedItemColor,
  config: ColorConfig,
  index: number
): ResolvedItemFill {
  const isPerItem = config.mode === 'per-item';
  const style: ObjectFillStyle = isPerItem
    ? (config.perItemFillStyle?.[index] ?? config.fillStyle ?? 'linear')
    : (config.fillStyle ?? 'linear');
  const angleDeg = isPerItem
    ? (config.perItemGradientAngle?.[index] ?? config.gradientAngle ?? 135)
    : (config.gradientAngle ?? 135);
  const rawEnd = isPerItem ? config.perItemGradientEndHex?.[index] : null;
  const customEnd = rawEnd && isValidHex(rawEnd) ? normalizeHex(rawEnd) : null;

  if (style === 'solid') {
    return {
      style,
      def: '',
      fill: color.base,
      foldFill: color.foldDark,
    };
  }

  const startColor = customEnd ? color.base : color.light;
  const endColor = customEnd ?? shiftLightness(color.base, -12);
  const midColor = customEnd ? mixHex(color.base, customEnd, 0.5) : color.base;
  const foldFill = customEnd ? shiftLightness(customEnd, -18) : color.foldDark;

  if (style === 'radial') {
    const def = `<radialGradient id="${id}" cx="35%" cy="30%" r="72%" fx="30%" fy="25%">
      <stop offset="0%" stop-color="${startColor}" />
      <stop offset="55%" stop-color="${midColor}" />
      <stop offset="100%" stop-color="${endColor}" />
    </radialGradient>`;
    return {
      style,
      def,
      fill: `url(#${id})`,
      foldFill,
    };
  }

  const rad = ((angleDeg - 90) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const x1 = Math.round((0.5 - cos * 0.5) * 100);
  const y1 = Math.round((0.5 - sin * 0.5) * 100);
  const x2 = Math.round((0.5 + cos * 0.5) * 100);
  const y2 = Math.round((0.5 + sin * 0.5) * 100);

  const def = `<linearGradient id="${id}" x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%">
    <stop offset="0%" stop-color="${startColor}" />
    <stop offset="55%" stop-color="${midColor}" />
    <stop offset="100%" stop-color="${endColor}" />
  </linearGradient>`;

  return {
    style,
    def,
    fill: `url(#${id})`,
    foldFill,
  };
}

export interface ObjectRenderStyleResult {
  def: string;
  isOutline: boolean;
  isFilledStroke: boolean;
  strokeWidth: number;
  strokePaint: string;
  /** Ready-to-inject SVG attributes for the primary shape fill/stroke. */
  mainAttrs: string;
  /** Ready-to-inject SVG attributes for secondary fold/shadow layers. */
  secondaryAttrs: string;
  /** Smart readable contrast color for markers/text placed inside this object. */
  innerContrastColor: string;
}

/**
 * Transforms any infographic shape/bar/stage into Solid, Line (Outline), or Fill + Stroke
 * with automatic inner marker contrast protection.
 */
export function resolveObjectRenderAttrs(opts: {
  idPrefix: string;
  fillPaint: string;
  foldPaint: string;
  color: DerivedItemColor;
  objectStyle?: ObjectStyleConfig | null;
  theme: CanvasTheme;
  canvasBounds?: UserSpaceBounds;
}): ObjectRenderStyleResult {
  const style = opts.objectStyle?.renderStyle ?? 'solid';
  const strokeWidth = Math.max(
    1,
    Math.min(8, Number.isFinite(opts.objectStyle?.strokeWidth) ? opts.objectStyle!.strokeWidth : 2.5)
  );

  if (style === 'solid') {
    return {
      def: '',
      isOutline: false,
      isFilledStroke: false,
      strokeWidth: 0,
      strokePaint: 'none',
      mainAttrs: `fill="${opts.fillPaint}"`,
      secondaryAttrs: `fill="${opts.foldPaint}"`,
      innerContrastColor: opts.color.textOnBase,
    };
  }

  const autoStroke =
    style === 'outline'
      ? opts.fillPaint
      : opts.theme.isDark
      ? '#FFFFFF'
      : opts.color.foldDark;

  const strokeRes = opts.objectStyle?.strokePaint
    ? resolvePaintSpec(
        `${opts.idPrefix}-ostroke`,
        opts.objectStyle.strokePaint,
        autoStroke,
        opts.canvasBounds
      )
    : { def: '', paint: autoStroke, primaryHex: opts.color.base, isGradient: false };

  if (style === 'outline') {
    // In Line/Outline mode, canvas background shows through the shape; ensure marker legibility!
    const outlineInnerContrast = opts.theme.isDark
      ? getRelativeLuminance(opts.color.base) < 0.18
        ? '#FFFFFF'
        : opts.color.base
      : getRelativeLuminance(opts.color.base) > 0.72
      ? '#0B0F14'
      : opts.color.base;

    return {
      def: strokeRes.def,
      isOutline: true,
      isFilledStroke: false,
      strokeWidth,
      strokePaint: strokeRes.paint,
      mainAttrs: `fill="none" stroke="${strokeRes.paint}" stroke-width="${strokeWidth.toFixed(2)}" stroke-linejoin="round" stroke-linecap="round"`,
      secondaryAttrs: `fill="none" stroke="${opts.objectStyle?.strokePaint ? strokeRes.paint : opts.foldPaint}" stroke-width="${Math.max(1, strokeWidth * 0.75).toFixed(2)}" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="5 3"`,
      innerContrastColor: outlineInnerContrast,
    };
  }

  // 'filled-stroke'
  return {
    def: strokeRes.def,
    isOutline: false,
    isFilledStroke: true,
    strokeWidth,
    strokePaint: strokeRes.paint,
    mainAttrs: `fill="${opts.fillPaint}" stroke="${strokeRes.paint}" stroke-width="${strokeWidth.toFixed(2)}" stroke-linejoin="round" stroke-linecap="round"`,
    secondaryAttrs: `fill="${opts.foldPaint}" stroke="${strokeRes.paint}" stroke-width="${Math.max(1, strokeWidth * 0.7).toFixed(2)}" stroke-linejoin="round" stroke-linecap="round"`,
    innerContrastColor: opts.color.textOnBase,
  };
}
