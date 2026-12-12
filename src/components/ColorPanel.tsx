import { useState } from 'react';
import { RotateCcw, ChevronDown, ChevronUp } from 'lucide-react';
import {
  CanvasBgMode,
  ColorMode,
  ElementColorOverrides,
  InfographicState,
  ObjectFillStyle,
  PaintSpec,
} from '../types/infographic';
import { getTemplateMeta } from '../data/presets';
import {
  BRAND_TOKENS,
  deriveColorSet,
  normalizeHex,
  OFFICIAL_DEMO_STOPS,
  paintSpecToCss,
  resolveCanvasTheme,
  resolveItemPalette,
  shiftLightness,
} from '../engine/colorEngine';
import { FigmaColorPicker } from './FigmaColorPicker';
import { MetricSlider } from './MetricSlider';
import { PaintEditor } from './PaintEditor';

interface Props {
  state: InfographicState;
  onChange: (updater: (prev: InfographicState) => InfographicState) => void;
}

const COLOR_MODES: Array<{ id: Exclude<ColorMode, 'demo'>; label: string }> = [
  { id: 'single', label: 'Single Color' },
  { id: 'gradient', label: '2-Stop Ramp' },
  { id: 'per-item', label: 'Per-Item' },
];

const FILL_STYLE_OPTIONS: Array<{ id: ObjectFillStyle; label: string }> = [
  { id: 'solid', label: 'Solid Fill' },
  { id: 'linear', label: 'Linear Gradient' },
  { id: 'radial', label: 'Radial Gradient' },
];

const BG_OPTIONS: Array<{ id: CanvasBgMode; label: string; swatch: string }> = [
  { id: 'white', label: 'White', swatch: '#FFFFFF' },
  { id: 'ice', label: 'Ice', swatch: '#F2F5FF' },
  { id: 'ink', label: 'Ink', swatch: '#0B0F14' },
  { id: 'custom', label: 'Custom', swatch: 'custom' },
  { id: 'transparent', label: 'Transp.', swatch: 'transparent' },
];

const ELEMENT_COLOR_ROWS: Array<{
  key: keyof ElementColorOverrides;
  label: string;
  desc: string;
}> = [
  { key: 'titleColor', label: 'Titles & Headings', desc: 'Main title & point headings' },
  { key: 'subtitleColor', label: 'Subtitle', desc: 'Header summary text' },
  { key: 'bodyColor', label: 'Body & Labels', desc: 'Descriptions & chart labels' },
  { key: 'iconColor', label: 'Vector Icons', desc: 'All shape & text icons' },
  { key: 'numberColor', label: 'Numbers & Metrics', desc: 'Point numbers & KPI values' },
  { key: 'badgeBgColor', label: 'Badge Background', desc: 'Number pills & context tag' },
  { key: 'lineColor', label: 'Connector Lines', desc: 'Leader lines, rails, & dividers' },
  { key: 'anchorColor', label: 'Anchor Dots', desc: 'Connector & chart anchor markers' },
  { key: 'cardFillColor', label: 'Card Surface', desc: 'Bento, Steps, & Timeline cards' },
  { key: 'cardStrokeColor', label: 'Card Border', desc: 'Card & container outlines' },
  { key: 'footerColor', label: 'Footer & Page #', desc: 'Source note, CTA, & page number' },
];

const EMPTY_ELEMENTS: ElementColorOverrides = {
  titleColor: null,
  subtitleColor: null,
  bodyColor: null,
  iconColor: null,
  numberColor: null,
  badgeBgColor: null,
  lineColor: null,
  anchorColor: null,
  cardFillColor: null,
  cardStrokeColor: null,
  footerColor: null,
};

export function ColorPanel({ state, onChange }: Props) {
  const meta = getTemplateMeta(state.template);
  const itemCount =
    meta.schema === 'points'
      ? Math.max(1, state.points.length)
      : meta.schema === 'series'
        ? Math.max(1, state.series.length)
        : 2;

  const [activeGradientStop, setActiveGradientStop] = useState<'start' | 'end'>('start');
  const [activePerItemIdx, setActivePerItemIdx] = useState(0);
  const [activePerItemStop, setActivePerItemStop] = useState<'start' | 'end'>('start');
  const [expandedElementKey, setExpandedElementKey] = useState<keyof ElementColorOverrides | null>(null);

  const resolvedPalette = resolveItemPalette(state.colors, itemCount);
  const resolvedTheme = resolveCanvasTheme(
    state.colors.canvasBg,
    state.colors.customBgHex,
    resolvedPalette,
    state.colors.elements
  );
  const singleDerived = deriveColorSet(state.colors.singleHex, state.colors.singleAlpha);
  const savedSwatches = state.colors.savedSwatches ?? ['#0B1A5C', '#2F5BFF', '#D4F53C', '#0B0F14'];
  const elements = state.colors.elements ?? EMPTY_ELEMENTS;
  const hasElementOverrides = Object.values(elements).some((v) => v !== null);

  const handleSaveSwatch = (hex: string) => {
    const norm = normalizeHex(hex);
    onChange((prev) => {
      const existing = prev.colors.savedSwatches ?? [];
      if (existing.includes(norm)) return prev;
      return {
        ...prev,
        colors: {
          ...prev.colors,
          savedSwatches: [...existing.slice(-11), norm],
        },
      };
    });
  };

  const handleRemoveSwatch = (hex: string) => {
    onChange((prev) => ({
      ...prev,
      colors: {
        ...prev.colors,
        savedSwatches: (prev.colors.savedSwatches ?? []).filter((s) => s !== hex),
      },
    }));
  };

  const resetToOfficialDemo = () => {
    onChange((prev) => ({
      ...prev,
      colors: {
        ...prev.colors,
        mode: 'demo',
        fillStyle: 'linear',
        gradientAngle: 135,
        singleHex: BRAND_TOKENS.royal,
        singleAlpha: 100,
        gradientStart: BRAND_TOKENS.navy,
        gradientStartAlpha: 100,
        gradientEnd: BRAND_TOKENS.lime,
        gradientEndAlpha: 100,
        perItemHex: [...OFFICIAL_DEMO_STOPS],
        perItemAlpha: OFFICIAL_DEMO_STOPS.map(() => 100),
        perItemFillStyle: OFFICIAL_DEMO_STOPS.map(() => 'linear'),
        perItemGradientEndHex: OFFICIAL_DEMO_STOPS.map((h) => shiftLightness(h, -16)),
        perItemGradientAngle: OFFICIAL_DEMO_STOPS.map(() => 135),
        elements: { ...EMPTY_ELEMENTS },
      },
    }));
  };

  const setColorMode = (mode: ColorMode) => {
    onChange((prev) => {
      if (mode === 'per-item') {
        const currentPal = resolveItemPalette(prev.colors, itemCount);
        const baseFill = prev.colors.fillStyle ?? 'linear';
        const baseAngle = prev.colors.gradientAngle ?? 135;
        return {
          ...prev,
          colors: {
            ...prev.colors,
            mode,
            perItemHex: currentPal.map((c) => c.base),
            perItemAlpha: currentPal.map((c) => Math.round(c.opacity * 100)),
            perItemFillStyle: currentPal.map(
              (_, i) => prev.colors.perItemFillStyle?.[i] ?? baseFill
            ),
            perItemGradientEndHex: currentPal.map(
              (c, i) => prev.colors.perItemGradientEndHex?.[i] ?? shiftLightness(c.base, -16)
            ),
            perItemGradientAngle: currentPal.map(
              (_, i) => prev.colors.perItemGradientAngle?.[i] ?? baseAngle
            ),
          },
        };
      }
      return { ...prev, colors: { ...prev.colors, mode } };
    });
  };

  const updateElementColor = (key: keyof ElementColorOverrides, spec: PaintSpec | null) => {
    onChange((prev) => ({
      ...prev,
      colors: {
        ...prev.colors,
        elements: { ...(prev.colors.elements ?? EMPTY_ELEMENTS), [key]: spec },
      },
    }));
  };

  const safeHexOr = (val: string | null | undefined, fallback: string): string =>
    val && val.startsWith('#') ? val : fallback;

  const getFallbackPreviewColor = (key: keyof ElementColorOverrides): string => {
    switch (key) {
      case 'titleColor':
        return safeHexOr(resolvedTheme.titleColor, resolvedTheme.isDark ? '#FFFFFF' : '#0B0F14');
      case 'subtitleColor':
        return safeHexOr(resolvedTheme.subtitleColor, resolvedTheme.isDark ? '#B7C2D9' : '#485673');
      case 'bodyColor':
        return safeHexOr(resolvedTheme.bodyColor, resolvedTheme.isDark ? '#C7D1E5' : '#485673');
      case 'iconColor':
        return resolvedPalette[0]?.textOnBase ?? '#FFFFFF';
      case 'numberColor':
        return resolvedPalette[0]?.textOnBase ?? '#FFFFFF';
      case 'badgeBgColor':
        return resolvedTheme.badgeBgPrimaryHex ?? resolvedPalette[0]?.base ?? '#0B1A5C';
      case 'lineColor':
        return safeHexOr(resolvedTheme.connectorColor, '#B8C6E8');
      case 'anchorColor':
        return resolvedPalette[0]?.base ?? '#2F5BFF';
      case 'cardFillColor':
        return safeHexOr(resolvedTheme.cardFill, resolvedTheme.isDark ? '#141B26' : '#F6F8FF');
      case 'cardStrokeColor':
        return safeHexOr(resolvedTheme.cardStroke, '#DCE4FA');
      case 'footerColor':
        return safeHexOr(resolvedTheme.footerColor, '#6E7C99');
    }
  };

  const clampedPerItemIdx = Math.min(activePerItemIdx, resolvedPalette.length - 1);
  const activePerItemColor = resolvedPalette[clampedPerItemIdx];
  const activePerItemHex =
    state.colors.perItemHex[clampedPerItemIdx] ?? activePerItemColor?.base ?? '#2F5BFF';
  const activePerItemAlpha = state.colors.perItemAlpha?.[clampedPerItemIdx] ?? 100;
  const activePerItemFillStyle: ObjectFillStyle =
    state.colors.perItemFillStyle?.[clampedPerItemIdx] ?? state.colors.fillStyle ?? 'linear';
  const activePerItemEndHex =
    state.colors.perItemGradientEndHex?.[clampedPerItemIdx] ?? shiftLightness(activePerItemHex, -16);
  const activePerItemAngle =
    state.colors.perItemGradientAngle?.[clampedPerItemIdx] ?? state.colors.gradientAngle ?? 135;

  const updatePerItemFillField = (
    idx: number,
    patch: {
      hex?: string;
      alpha?: number;
      fillStyle?: ObjectFillStyle;
      endHex?: string;
      angle?: number;
    }
  ) => {
    onChange((prev) => {
      const len = Math.max(resolvedPalette.length, idx + 1);
      const hexArr = [...prev.colors.perItemHex];
      const alphaArr = [...(prev.colors.perItemAlpha ?? [])];
      const styleArr = [...(prev.colors.perItemFillStyle ?? [])];
      const endArr = [...(prev.colors.perItemGradientEndHex ?? [])];
      const angleArr = [...(prev.colors.perItemGradientAngle ?? [])];

      while (hexArr.length < len) hexArr.push(resolvedPalette[hexArr.length]?.base ?? '#2F5BFF');
      while (alphaArr.length < len) alphaArr.push(100);
      while (styleArr.length < len) styleArr.push(prev.colors.fillStyle ?? 'linear');
      while (endArr.length < len) {
        endArr.push(shiftLightness(hexArr[endArr.length] ?? '#2F5BFF', -16));
      }
      while (angleArr.length < len) angleArr.push(prev.colors.gradientAngle ?? 135);

      if (patch.hex !== undefined) hexArr[idx] = patch.hex;
      if (patch.alpha !== undefined) alphaArr[idx] = patch.alpha;
      if (patch.fillStyle !== undefined) styleArr[idx] = patch.fillStyle;
      if (patch.endHex !== undefined) endArr[idx] = patch.endHex;
      if (patch.angle !== undefined) angleArr[idx] = patch.angle;

      return {
        ...prev,
        colors: {
          ...prev.colors,
          perItemHex: hexArr,
          perItemAlpha: alphaArr,
          perItemFillStyle: styleArr,
          perItemGradientEndHex: endArr,
          perItemGradientAngle: angleArr,
        },
      };
    });
  };

  const getChipPreviewBackground = (idx: number, baseHex: string): string => {
    const fStyle = state.colors.perItemFillStyle?.[idx] ?? state.colors.fillStyle ?? 'linear';
    const endHex = state.colors.perItemGradientEndHex?.[idx] ?? shiftLightness(baseHex, -16);
    const angle = state.colors.perItemGradientAngle?.[idx] ?? state.colors.gradientAngle ?? 135;
    if (fStyle === 'solid') return baseHex;
    if (fStyle === 'radial') return `radial-gradient(circle at 35% 30%, ${baseHex}, ${endHex})`;
    return `linear-gradient(${angle}deg, ${baseHex}, ${endHex})`;
  };

  return (
    <div className="space-y-5 pb-8">
      {/* 1. OBJECT FILL & COLOR SYSTEM (SOLID / LINEAR GRADIENT / RADIAL GRADIENT) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold text-[#0B1A5C]">Object Fill & Colors</h3>
            <p className="text-[11px] text-[#5B6987]">Full HEX / RGB / HSL / HSB + Gradients</p>
          </div>
          <button
            type="button"
            onClick={resetToOfficialDemo}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold border border-[#DCE4FA] bg-white text-[#485673] hover:text-[#0B1A5C] hover:border-[#2F5BFF] transition-colors whitespace-nowrap cursor-pointer"
            title="Reset to default demo palette"
          >
            <RotateCcw className="w-3 h-3" />
            Demo
          </button>
        </div>

        {/* Palette Mode Selector */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#EEF2FF] border border-[#DCE4FA]">
          {COLOR_MODES.map((m) => {
            const active = state.colors.mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setColorMode(m.id)}
                className={`py-2 px-1.5 text-[11.5px] font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-white text-[#0B1A5C] shadow-xs'
                    : 'text-[#485673] hover:text-[#0B0F14]'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        {/* Global Fill Type (Solid / Linear Gradient / Radial Gradient) for Demo, Single & 2-Stop Ramp */}
        {state.colors.mode !== 'per-item' && (
          <div className="rounded-xl border border-[#DCE4FA] bg-[#F7F9FF] p-3 space-y-2.5">
            <label className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-[#0B1A5C]">Object Fill Style</span>
              <select
                value={state.colors.fillStyle ?? 'linear'}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    colors: { ...prev.colors, fillStyle: e.target.value as ObjectFillStyle },
                  }))
                }
                aria-label="Global object fill style"
                className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-white text-[#0B0F14] focus:border-[#2F5BFF] focus:outline-none cursor-pointer"
              >
                {FILL_STYLE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            {(state.colors.fillStyle ?? 'linear') === 'linear' && (
              <MetricSlider
                label="Gradient Angle"
                value={state.colors.gradientAngle ?? 135}
                min={0}
                max={360}
                step={1}
                unit="°"
                compact
                onChange={(gradientAngle) =>
                  onChange((prev) => ({
                    ...prev,
                    colors: { ...prev.colors, gradientAngle },
                  }))
                }
              />
            )}
          </div>
        )}

        {/* Demo / Single Picker */}
        {(state.colors.mode === 'demo' || state.colors.mode === 'single') && (
          <div className="space-y-3">
            <FigmaColorPicker
              hex={state.colors.singleHex}
              alpha={state.colors.singleAlpha}
              onChange={(nextHex, nextAlpha) =>
                onChange((prev) => ({
                  ...prev,
                  colors: {
                    ...prev.colors,
                    mode: 'single',
                    singleHex: nextHex,
                    singleAlpha: nextAlpha ?? prev.colors.singleAlpha,
                  },
                }))
              }
              savedSwatches={savedSwatches}
              onSaveSwatch={handleSaveSwatch}
              onRemoveSwatch={handleRemoveSwatch}
            />

            {state.colors.mode === 'single' && (
              <div className="rounded-xl border border-[#E6ECFA] bg-[#FAFBFD] p-2.5 space-y-1.5">
                <span className="text-[10.5px] font-semibold text-[#5B6987]">
                  Derived Highlights & Fold Shades
                </span>
                <div className="grid grid-cols-5 gap-1.5">
                  {[
                    { label: '+10%L', hex: singleDerived.light },
                    { label: 'Base', hex: singleDerived.base },
                    { label: '-19%L', hex: singleDerived.foldDark },
                    { label: '-31%L', hex: singleDerived.foldShadow },
                    { label: 'Tint', hex: singleDerived.tintBg },
                  ].map((sw) => (
                    <div key={sw.label} className="text-center space-y-1">
                      <div
                        className="h-5 rounded border border-black/10"
                        style={{ backgroundColor: sw.hex, opacity: singleDerived.opacity }}
                      />
                      <span className="block text-[9.5px] font-mono text-[#6E7C99]">{sw.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Mode 2: 2-Stop Gradient Ramp */}
        {state.colors.mode === 'gradient' && (
          <div className="space-y-3">
            <div className="rounded-xl border border-[#DCE4FA] bg-white p-3 space-y-2.5">
              <div
                className="h-7 rounded-lg border border-black/10"
                style={{
                  background: `linear-gradient(to right, ${normalizeHex(state.colors.gradientStart)}, ${normalizeHex(state.colors.gradientEnd)})`,
                }}
              />
              <div className="grid grid-cols-2 gap-2">
                {(['start', 'end'] as const).map((stop) => {
                  const hexVal = stop === 'start' ? state.colors.gradientStart : state.colors.gradientEnd;
                  const active = activeGradientStop === stop;
                  return (
                    <button
                      key={stop}
                      type="button"
                      onClick={() => setActiveGradientStop(stop)}
                      className={`flex items-center gap-2 p-2 rounded-lg border text-left transition-all cursor-pointer ${
                        active
                          ? 'border-[#2F5BFF] bg-[#EEF2FF] ring-1 ring-[#2F5BFF]/30'
                          : 'border-[#E6ECFA] bg-white hover:border-[#B8C6E8]'
                      }`}
                    >
                      <span
                        className="h-5 w-5 rounded border border-black/15 shrink-0"
                        style={{ backgroundColor: normalizeHex(hexVal) }}
                      />
                      <div className="min-w-0">
                        <span className="block text-[10px] font-semibold text-[#5B6987]">
                          {stop === 'start' ? 'Start' : 'End'}
                        </span>
                        <span className="block text-xs font-mono font-bold text-[#0B0F14] truncate">
                          {normalizeHex(hexVal)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <FigmaColorPicker
              hex={
                activeGradientStop === 'start'
                  ? state.colors.gradientStart
                  : state.colors.gradientEnd
              }
              alpha={
                activeGradientStop === 'start'
                  ? state.colors.gradientStartAlpha
                  : state.colors.gradientEndAlpha
              }
              onChange={(nextHex, nextAlpha) =>
                onChange((prev) => ({
                  ...prev,
                  colors:
                    activeGradientStop === 'start'
                      ? {
                          ...prev.colors,
                          gradientStart: nextHex,
                          gradientStartAlpha: nextAlpha ?? prev.colors.gradientStartAlpha,
                        }
                      : {
                          ...prev.colors,
                          gradientEnd: nextHex,
                          gradientEndAlpha: nextAlpha ?? prev.colors.gradientEndAlpha,
                        },
                }))
              }
              savedSwatches={savedSwatches}
              onSaveSwatch={handleSaveSwatch}
              onRemoveSwatch={handleRemoveSwatch}
            />
          </div>
        )}

        {/* Mode 3: Per-Item Override WITH INDIVIDUAL SOLID / LINEAR / RADIAL FILL */}
        {state.colors.mode === 'per-item' && (
          <div className="space-y-3">
            <div className="grid grid-cols-5 gap-1.5">
              {resolvedPalette.map((c, idx) => {
                const active = clampedPerItemIdx === idx;
                const itemStyle =
                  state.colors.perItemFillStyle?.[idx] ?? state.colors.fillStyle ?? 'linear';
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setActivePerItemIdx(idx);
                      setActivePerItemStop('start');
                    }}
                    className={`flex flex-col items-center gap-1 p-1.5 rounded-lg border transition-all cursor-pointer ${
                      active
                        ? 'border-[#2F5BFF] bg-[#EEF2FF] ring-1 ring-[#2F5BFF]/30'
                        : 'border-[#E6ECFA] bg-white hover:border-[#B8C6E8]'
                    }`}
                  >
                    <span
                      className="h-6 w-full rounded flex items-center justify-center font-mono text-[10px] font-bold border border-black/10"
                      style={{
                        background: getChipPreviewBackground(idx, c.base),
                        color: c.textOnBase,
                        opacity: c.opacity,
                      }}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="text-[9px] font-mono uppercase text-[#5B6987]">
                      {itemStyle === 'solid' ? 'Solid' : itemStyle === 'radial' ? 'Radial' : 'Linear'}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Per-Item Fill Style (Solid / Linear Gradient / Radial Gradient) */}
            <div className="rounded-xl border border-[#DCE4FA] bg-[#F7F9FF] p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#0B1A5C]">
                  Item {String(clampedPerItemIdx + 1).padStart(2, '0')} Fill
                </span>
                <select
                  value={activePerItemFillStyle}
                  onChange={(e) => {
                    const nextStyle = e.target.value as ObjectFillStyle;
                    updatePerItemFillField(clampedPerItemIdx, { fillStyle: nextStyle });
                    if (nextStyle === 'solid') setActivePerItemStop('start');
                  }}
                  aria-label="Per-item fill style"
                  className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-white text-[#0B0F14] focus:border-[#2F5BFF] focus:outline-none cursor-pointer"
                >
                  {FILL_STYLE_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {activePerItemFillStyle !== 'solid' && (
                <>
                  <div
                    className="h-6 rounded-lg border border-black/10"
                    style={{
                      background:
                        activePerItemFillStyle === 'radial'
                          ? `radial-gradient(circle at 35% 30%, ${normalizeHex(activePerItemHex)}, ${normalizeHex(activePerItemEndHex)})`
                          : `linear-gradient(${activePerItemAngle}deg, ${normalizeHex(activePerItemHex)}, ${normalizeHex(activePerItemEndHex)})`,
                    }}
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['start', 'end'] as const).map((stop) => {
                      const stopHex = stop === 'start' ? activePerItemHex : activePerItemEndHex;
                      const isSel = activePerItemStop === stop;
                      return (
                        <button
                          key={stop}
                          type="button"
                          onClick={() => setActivePerItemStop(stop)}
                          className={`flex items-center gap-1.5 p-1.5 rounded-lg border text-left transition-all cursor-pointer ${
                            isSel
                              ? 'border-[#2F5BFF] bg-white ring-1 ring-[#2F5BFF]/30'
                              : 'border-[#DCE4FA] bg-white/70 hover:bg-white'
                          }`}
                        >
                          <span
                            className="h-4 w-4 rounded border border-black/15 shrink-0"
                            style={{ backgroundColor: normalizeHex(stopHex) }}
                          />
                          <div className="min-w-0">
                            <span className="block text-[9.5px] font-semibold text-[#5B6987]">
                              {stop === 'start' ? 'Start Stop' : 'End Stop'}
                            </span>
                            <span className="block text-[11px] font-mono font-bold text-[#0B0F14] truncate">
                              {normalizeHex(stopHex)}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {activePerItemFillStyle === 'linear' && (
                <MetricSlider
                  label="Gradient Angle"
                  value={activePerItemAngle}
                  min={0}
                  max={360}
                  step={1}
                  unit="°"
                  compact
                  onChange={(angle) =>
                    updatePerItemFillField(clampedPerItemIdx, { angle })
                  }
                />
              )}
            </div>

            <FigmaColorPicker
              hex={
                activePerItemFillStyle !== 'solid' && activePerItemStop === 'end'
                  ? activePerItemEndHex
                  : activePerItemHex
              }
              alpha={activePerItemAlpha}
              showAlpha={activePerItemFillStyle === 'solid' || activePerItemStop === 'start'}
              label={
                activePerItemFillStyle === 'solid'
                  ? `Item ${String(clampedPerItemIdx + 1).padStart(2, '0')}`
                  : `Item ${String(clampedPerItemIdx + 1).padStart(2, '0')} · ${
                      activePerItemStop === 'start' ? 'Start' : 'End'
                    }`
              }
              onChange={(nextHex, nextAlpha) => {
                if (activePerItemFillStyle !== 'solid' && activePerItemStop === 'end') {
                  updatePerItemFillField(clampedPerItemIdx, { endHex: nextHex });
                } else {
                  updatePerItemFillField(clampedPerItemIdx, {
                    hex: nextHex,
                    alpha: nextAlpha,
                  });
                }
              }}
              savedSwatches={savedSwatches}
              onSaveSwatch={handleSaveSwatch}
              onRemoveSwatch={handleRemoveSwatch}
            />
          </div>
        )}
      </section>

      <hr className="border-[#E6ECFA]" />

      {/* 2. CANVAS BACKGROUND */}
      <section className="space-y-3">
        <h3 className="text-xs font-bold text-[#0B1A5C]">Canvas Background</h3>
        <div className="grid grid-cols-5 gap-1.5">
          {BG_OPTIONS.map((opt) => {
            const active = state.colors.canvasBg === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    colors: { ...prev.colors, canvasBg: opt.id },
                  }))
                }
                className={`flex flex-col items-center gap-1 p-1.5 rounded-xl border transition-all cursor-pointer ${
                  active
                    ? 'border-[#2F5BFF] bg-[#EEF2FF] ring-1 ring-[#2F5BFF]/30'
                    : 'border-[#E6ECFA] bg-white hover:border-[#B8C6E8]'
                }`}
              >
                <span
                  className={`h-5 w-full rounded border border-black/15 ${
                    opt.id === 'transparent' ? 'canvas-checkerboard' : ''
                  }`}
                  style={
                    opt.id === 'transparent'
                      ? undefined
                      : {
                          backgroundColor:
                            opt.id === 'custom'
                              ? normalizeHex(state.colors.customBgHex, '#FFFFFF')
                              : opt.swatch,
                        }
                  }
                />
                <span className="text-[10px] font-semibold text-[#2E3A52] truncate max-w-full">
                  {opt.label}
                </span>
              </button>
            );
          })}
        </div>

        {state.colors.canvasBg === 'custom' && (
          <FigmaColorPicker
            hex={state.colors.customBgHex}
            showAlpha={false}
            compact
            label="Custom Background"
            onChange={(nextHex) =>
              onChange((prev) => ({
                ...prev,
                colors: { ...prev.colors, customBgHex: nextHex },
              }))
            }
          />
        )}
      </section>

      <hr className="border-[#E6ECFA]" />

      {/* 3. FULL CUSTOM PAINT (SOLID / LINEAR / RADIAL) FOR EVERY CANVAS ELEMENT */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xs font-bold text-[#0B1A5C]">All Canvas Elements</h3>
            <p className="text-[11px] text-[#5B6987]">
              Solid, linear & radial paint for every element
            </p>
          </div>
          {hasElementOverrides && (
            <button
              type="button"
              onClick={() =>
                onChange((prev) => ({
                  ...prev,
                  colors: { ...prev.colors, elements: { ...EMPTY_ELEMENTS } },
                }))
              }
              className="text-[11px] font-semibold text-[#DC2626] hover:underline whitespace-nowrap cursor-pointer"
            >
              Reset Auto
            </button>
          )}
        </div>

        <div className="space-y-1.5">
          {ELEMENT_COLOR_ROWS.map((row) => {
            const val = elements[row.key];
            const isOpen = expandedElementKey === row.key;
            const fallbackHex = getFallbackPreviewColor(row.key);
            const previewBg = paintSpecToCss(val, fallbackHex);
            const statusLabel = !val
              ? 'Auto'
              : val.style === 'linear'
                ? `Linear · ${val.color} → ${val.endColor}`
                : val.style === 'radial'
                  ? `Radial · ${val.color} → ${val.endColor}`
                  : normalizeHex(val.color);

            return (
              <div
                key={row.key}
                className={`rounded-xl border transition-colors ${
                  isOpen ? 'border-[#2F5BFF] bg-[#F7F9FF]' : 'border-[#E6ECFA] bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2 px-2.5 py-2">
                  <button
                    type="button"
                    onClick={() => setExpandedElementKey(isOpen ? null : row.key)}
                    className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <span
                      className="h-6 w-6 rounded-md border border-black/15 shrink-0"
                      style={{ background: previewBg }}
                    />
                    <div className="min-w-0">
                      <span className="block text-xs font-bold text-[#0B0F14] truncate">
                        {row.label}
                      </span>
                      <span className="block text-[10px] font-mono text-[#6E7C99] truncate">
                        {statusLabel}
                      </span>
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    {val && (
                      <button
                        type="button"
                        onClick={() => updateElementColor(row.key, null)}
                        className="px-1.5 py-0.5 rounded text-[10px] font-semibold text-[#5B6987] hover:bg-[#EEF2FF] hover:text-[#0B1A5C] cursor-pointer"
                      >
                        Auto
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setExpandedElementKey(isOpen ? null : row.key)}
                      className="p-1 rounded text-[#6E7C99] hover:text-[#0B0F14] cursor-pointer"
                    >
                      {isOpen ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="px-2.5 pb-2.5">
                    <PaintEditor
                      value={val}
                      fallbackHex={fallbackHex}
                      compact
                      onChange={(nextSpec) => updateElementColor(row.key, nextSpec)}
                      onReset={() => updateElementColor(row.key, null)}
                      savedSwatches={savedSwatches}
                      onSaveSwatch={handleSaveSwatch}
                      onRemoveSwatch={handleRemoveSwatch}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <hr className="border-[#E6ECFA]" />

      {/* Z-Guide Toggle */}
      <label className="flex items-center justify-between rounded-xl border border-[#E6ECFA] bg-white px-3 py-2.5 cursor-pointer">
        <div>
          <span className="block text-xs font-semibold text-[#0B0F14]">Z-Flow Guide Overlay</span>
          <span className="block text-[11px] text-[#6E7C99]">
            Reading direction overlay (never exported)
          </span>
        </div>
        <input
          type="checkbox"
          checked={state.showZGuide}
          onChange={(e) => onChange((prev) => ({ ...prev, showZGuide: e.target.checked }))}
          className="h-4 w-4 accent-[#2F5BFF] rounded"
        />
      </label>
    </div>
  );
}
