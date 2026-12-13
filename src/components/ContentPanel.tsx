import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  GripVertical,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Bold,
  Italic,
  Underline,
  Search,
  ChevronDown,
  ChevronUp,
  Check,
  Sparkles,
  Palette,
  RotateCcw,
  Upload,
  AlertTriangle,
} from 'lucide-react';
import {
  ActiveFocusTarget,
  BadgeBoxConfig,
  BadgeBoxRenderStyle,
  BadgeBoxShapeId,
  DividerLineStyle,
  FontWeightValue,
  InfographicState,
  ItemPaintOverrides,
  MarkerPlacement,
  PageNumberPosition,
  PaintSpec,
  TextAlign,
  TextTransformCase,
} from '../types/infographic';
import { getTemplateMeta } from '../data/presets';
import { paintSpecToCss, resolveItemPalette } from '../engine/colorEngine';
import {
  MAX_RECOLORABLE_SVG_COLORS,
  parseCustomSvgFile,
  validateStrictSvgFile,
} from '../engine/customSvgParser';
import { BADGE_BOX_SHAPES, DEFAULT_BADGE_BOX } from '../engine/shapeEngine';
import {
  GOOGLE_FONTS_CATALOG,
  GoogleFontCategory,
  loadGoogleFont,
  normalizeFontName,
} from '../engine/googleFonts';
import { MetricSlider } from './MetricSlider';
import { IconPickerPopover } from './IconPickerPopover';
import { PaintEditor } from './PaintEditor';

interface Props {
  state: InfographicState;
  focusTarget: ActiveFocusTarget;
  onChange: (updater: (prev: InfographicState) => InfographicState) => void;
  onAddPoint: () => void;
  onAddSeriesRow: () => void;
  onAddVersusRow: () => void;
  onNotify: (msg: string, isError?: boolean) => void;
}

const FONT_CATEGORIES: Array<'All' | GoogleFontCategory> = [
  'All',
  'Sans Serif',
  'Serif',
  'Editorial',
  'Slab',
  'Display',
  'Monospace',
];

const FONT_WEIGHTS: Array<{ value: FontWeightValue; label: string }> = [
  { value: 400, label: 'Regular (400)' },
  { value: 500, label: 'Medium (500)' },
  { value: 600, label: 'SemiBold (600)' },
  { value: 700, label: 'Bold (700)' },
  { value: 800, label: 'ExtraBold (800)' },
  { value: 900, label: 'Black (900)' },
];

const TEXT_CASE_OPTIONS: Array<{ id: TextTransformCase; label: string }> = [
  { id: 'none', label: 'Normal' },
  { id: 'uppercase', label: 'UPPERCASE' },
  { id: 'lowercase', label: 'lowercase' },
  { id: 'capitalize', label: 'Title Case' },
];

const PLACEMENT_OPTS: Array<{ id: MarkerPlacement; label: string }> = [
  { id: 'shape', label: 'On Shape' },
  { id: 'text', label: 'Above Text' },
  { id: 'both', label: 'Both (Shape & Text)' },
];

const PAGE_POSITIONS: Array<{ id: PageNumberPosition; label: string }> = [
  { id: 'bottom-right', label: 'Bottom Right' },
  { id: 'bottom-center', label: 'Bottom Center' },
  { id: 'bottom-left', label: 'Bottom Left' },
  { id: 'top-right', label: 'Top Right' },
];

const DIVIDER_LINE_STYLES: Array<{ id: DividerLineStyle; label: string }> = [
  { id: 'solid', label: 'Solid Line' },
  { id: 'dashed', label: 'Dashed Line' },
  { id: 'dotted', label: 'Dotted Line' },
];

const POINT_OVERRIDE_TARGETS: Array<{
  key: keyof ItemPaintOverrides;
  label: string;
  fallback: string;
}> = [
  { key: 'titleColor', label: 'Point Title Text', fallback: '#0B0F14' },
  { key: 'bodyColor', label: 'Description Text', fallback: '#485673' },
  { key: 'iconColor', label: 'Icon Paint', fallback: '#FFFFFF' },
  { key: 'numberColor', label: 'Number Paint', fallback: '#FFFFFF' },
  { key: 'badgeBgColor', label: 'Number Badge Fill', fallback: '#0B1A5C' },
  { key: 'connectorColor', label: 'Connector Line', fallback: '#B8C6E8' },
  { key: 'anchorColor', label: 'Anchor Dot', fallback: '#2F5BFF' },
  { key: 'cardFillColor', label: 'Card Surface', fallback: '#F6F8FF' },
  { key: 'cardStrokeColor', label: 'Card Border', fallback: '#DCE4FA' },
];

const BADGE_BOX_RENDER_STYLES: Array<{ id: BadgeBoxRenderStyle; label: string }> = [
  { id: 'solid', label: 'Solid Fill' },
  { id: 'outline', label: 'Line (Outline)' },
  { id: 'filled-stroke', label: 'Fill + Stroke' },
  { id: 'none', label: 'No Background' },
];

function BadgeBoxShapeIcon({ id, active }: { id: BadgeBoxShapeId; active: boolean }) {
  const stroke = active ? '#2F5BFF' : '#64748B';
  const fill = active ? 'rgba(47,91,255,0.16)' : 'rgba(100,116,139,0.12)';
  switch (id) {
    case 'circle':
      return (
        <svg viewBox="0 0 24 20" className="w-5 h-4">
          <circle cx="12" cy="10" r="7.5" fill={fill} stroke={stroke} strokeWidth="1.6" />
        </svg>
      );
    case 'rounded':
      return (
        <svg viewBox="0 0 24 20" className="w-5 h-4">
          <rect x="4" y="3" width="16" height="14" rx="3.5" fill={fill} stroke={stroke} strokeWidth="1.6" />
        </svg>
      );
    case 'sharp':
      return (
        <svg viewBox="0 0 24 20" className="w-5 h-4">
          <rect x="4" y="3" width="16" height="14" rx="0" fill={fill} stroke={stroke} strokeWidth="1.6" />
        </svg>
      );
    case 'diamond':
      return (
        <svg viewBox="0 0 24 20" className="w-5 h-4">
          <path d="M12 2 L20 10 L12 18 L4 10 Z" fill={fill} stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      );
    case 'hexagon':
      return (
        <svg viewBox="0 0 24 20" className="w-5 h-4">
          <polygon points="12,2 19,6 19,14 12,18 5,14 5,6" fill={fill} stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      );
    case 'shield':
      return (
        <svg viewBox="0 0 24 20" className="w-5 h-4">
          <path d="M6 2.5 H18 Q19.5 2.5 19.5 4 V12 L12 18 L4.5 12 V4 Q4.5 2.5 6 2.5 Z" fill={fill} stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
    case 'ribbon':
      return (
        <svg viewBox="0 0 24 20" className="w-5 h-4">
          <path d="M3 4 H17 L21.5 10 L17 16 H3 L6 10 Z" fill={fill} stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
    case 'pill':
    default:
      return (
        <svg viewBox="0 0 24 20" className="w-5 h-4">
          <rect x="2.5" y="4" width="19" height="12" rx="6" fill={fill} stroke={stroke} strokeWidth="1.6" />
        </svg>
      );
  }
}

export function ContentPanel({
  state,
  focusTarget,
  onChange,
  onAddPoint,
  onAddSeriesRow,
  onAddVersusRow,
  onNotify,
}: Props) {
  const meta = getTemplateMeta(state.template);
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  // Google Fonts picker popover state
  const [fontMenuOpen, setFontMenuOpen] = useState(false);
  const [fontQuery, setFontQuery] = useState('');
  const [fontCat, setFontCat] = useState<'All' | GoogleFontCategory>('All');
  const [customFontDraft, setCustomFontDraft] = useState('');

  // Paint drawer state for decoupled Icon/Number, dividers & per-item overrides
  const [dividerPaintOpen, setDividerPaintOpen] = useState(false);
  const [markerPaintOpen, setMarkerPaintOpen] = useState<
    'icon' | 'number' | 'badge-fill' | 'badge-stroke' | null
  >(null);
  const badgeSvgInputRef = useRef<HTMLInputElement | null>(null);
  const [openPointColorsIdx, setOpenPointColorsIdx] = useState<number | null>(null);
  const [pointOverrideKey, setPointOverrideKey] =
    useState<keyof ItemPaintOverrides>('titleColor');
  const [openSeriesColorsIdx, setOpenSeriesColorsIdx] = useState<number | null>(null);
  const [seriesOverrideKey, setSeriesOverrideKey] = useState<'labelColor' | 'valueColor'>(
    'labelColor'
  );

  const headerRef = useRef<HTMLInputElement | null>(null);
  const badgeRef = useRef<HTMLInputElement | null>(null);
  const footerRef = useRef<HTMLInputElement | null>(null);
  const itemRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const badgeBox: BadgeBoxConfig = state.markers.badgeBox ?? DEFAULT_BADGE_BOX;

  const updateBadgeBox = (patch: Partial<BadgeBoxConfig>) => {
    onChange((prev) => ({
      ...prev,
      markers: {
        ...prev.markers,
        badgeBox: { ...(prev.markers.badgeBox ?? DEFAULT_BADGE_BOX), ...patch },
      },
    }));
  };

  const handleBadgeSvgUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      validateStrictSvgFile(file);
      const text = await file.text();
      const parsed = parseCustomSvgFile(text, file.name);
      updateBadgeBox({
        shape: 'custom',
        customShape: parsed,
      });
      if (!parsed.isRecolorable) {
        onNotify(
          `Complex SVG detected (${parsed.colorCount} colors, max ${MAX_RECOLORABLE_SVG_COLORS}). Color editing is locked to preserve original artwork.`,
          true
        );
      } else {
        onNotify(
          `Custom number badge "${parsed.name}" applied (${parsed.colorCount} ${
            parsed.colorCount === 1 ? 'color' : 'colors'
          } — recolorable)`
        );
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to load SVG file.', true);
    }
  };

  useEffect(() => {
    if (!focusTarget) return;
    if (focusTarget.type === 'header') {
      headerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      headerRef.current?.focus();
    } else if (focusTarget.type === 'badge') {
      badgeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      badgeRef.current?.focus();
    } else if (focusTarget.type === 'footer') {
      footerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      footerRef.current?.focus();
    } else if (focusTarget.type === 'point') {
      itemRefs.current[`point-${focusTarget.index}`]?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    } else if (focusTarget.type === 'series') {
      itemRefs.current[`series-${focusTarget.index}`]?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    } else if (focusTarget.type === 'versus-row') {
      itemRefs.current[`versus-row-${focusTarget.index}`]?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [focusTarget]);

  const filteredFonts = useMemo(() => {
    const q = fontQuery.trim().toLowerCase();
    return GOOGLE_FONTS_CATALOG.filter((f) => {
      if (fontCat !== 'All' && f.category !== fontCat) return false;
      if (!q) return true;
      return f.name.toLowerCase().includes(q) || f.category.toLowerCase().includes(q);
    });
  }, [fontQuery, fontCat]);

  const applyGoogleFont = (family: string) => {
    const clean = normalizeFontName(family);
    if (!clean) return;
    loadGoogleFont(clean);
    onChange((prev) => ({
      ...prev,
      typography: { ...prev.typography, fontFamily: clean },
    }));
    setFontMenuOpen(false);
    setCustomFontDraft('');
  };

  const pointPalette = resolveItemPalette(state.colors, Math.max(1, state.points.length));
  const seriesPalette = resolveItemPalette(state.colors, Math.max(1, state.series.length));

  const movePoint = (from: number, to: number) => {
    if (to < 0 || to >= state.points.length || from === to) return;
    onChange((prev) => {
      const next = [...prev.points];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return { ...prev, points: next };
    });
  };

  const moveSeries = (from: number, to: number) => {
    if (to < 0 || to >= state.series.length || from === to) return;
    onChange((prev) => {
      const next = [...prev.series];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return { ...prev, series: next };
    });
  };

  const typo = state.typography;
  const markers = state.markers;
  const isBold = typo.titleWeight >= 700;

  return (
    <div className="space-y-5 pb-8">
      {/* 1. STRUCTURE & PAGE NUMBER */}
      <section className="rounded-xl border border-[#DCE4FA] bg-[#F7F9FF] p-3.5 space-y-3">
        <h3 className="text-xs font-bold text-[#0B1A5C]">Structure & Page Number</h3>

        <div className="grid grid-cols-2 gap-2">
          <label className="flex items-center justify-between px-2.5 py-2 rounded-lg bg-white border border-[#E6ECFA] text-xs font-semibold text-[#0B0F14] cursor-pointer">
            <span>Header Title</span>
            <input
              type="checkbox"
              checked={state.showHeader}
              onChange={(e) => onChange((prev) => ({ ...prev, showHeader: e.target.checked }))}
              className="h-3.5 w-3.5 accent-[#2F5BFF]"
            />
          </label>
          <label className="flex items-center justify-between px-2.5 py-2 rounded-lg bg-white border border-[#E6ECFA] text-xs font-semibold text-[#0B0F14] cursor-pointer">
            <span>Context Badge</span>
            <input
              type="checkbox"
              checked={state.showContextBadge}
              disabled={!state.showHeader}
              onChange={(e) => onChange((prev) => ({ ...prev, showContextBadge: e.target.checked }))}
              className="h-3.5 w-3.5 accent-[#2F5BFF]"
            />
          </label>
          <label className="flex items-center justify-between px-2.5 py-2 rounded-lg bg-white border border-[#E6ECFA] text-xs font-semibold text-[#0B0F14] cursor-pointer">
            <span>Footer</span>
            <input
              type="checkbox"
              checked={state.showFooter}
              onChange={(e) => onChange((prev) => ({ ...prev, showFooter: e.target.checked }))}
              className="h-3.5 w-3.5 accent-[#2F5BFF]"
            />
          </label>
          <label className="flex items-center justify-between px-2.5 py-2 rounded-lg bg-white border border-[#E6ECFA] text-xs font-semibold text-[#0B0F14] cursor-pointer">
            <span>Page Number</span>
            <input
              type="checkbox"
              checked={state.pageNumber.show}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  pageNumber: { ...prev.pageNumber, show: e.target.checked },
                }))
              }
              className="h-3.5 w-3.5 accent-[#2F5BFF]"
            />
          </label>
        </div>

        {state.pageNumber.show && (
          <div className="grid grid-cols-5 gap-2 pt-1">
            <input
              type="text"
              value={state.pageNumber.text}
              maxLength={12}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  pageNumber: { ...prev.pageNumber, text: e.target.value },
                }))
              }
              placeholder="01 / 05"
              className="col-span-2 px-2.5 py-1.5 text-xs font-mono font-bold rounded-lg border border-[#DCE4FA] bg-white text-[#0B1A5C]"
            />
            <select
              value={state.pageNumber.position}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  pageNumber: {
                    ...prev.pageNumber,
                    position: e.target.value as PageNumberPosition,
                  },
                }))
              }
              aria-label="Page number position"
              className="col-span-3 px-2 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-white text-[#2E3A52] cursor-pointer"
            >
              {PAGE_POSITIONS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Header & Footer Divider Line Controls */}
        <div className="pt-2.5 border-t border-[#DCE4FA] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#0B1A5C]">Section Divider Lines</span>
            {(state.dividers?.paint ||
              (state.dividers?.width ?? 1) !== 1 ||
              (state.dividers?.opacity ?? 1) !== 1 ||
              (state.dividers?.style ?? 'solid') !== 'solid' ||
              !(state.dividers?.showHeaderLine ?? true) ||
              !(state.dividers?.showFooterLine ?? true)) && (
              <button
                type="button"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    dividers: {
                      showHeaderLine: true,
                      showFooterLine: true,
                      style: 'solid',
                      width: 1,
                      opacity: 1,
                      paint: null,
                    },
                  }))
                }
                className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#5B6987] hover:text-[#2F5BFF] cursor-pointer"
                title="Reset divider lines to default"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white border border-[#E6ECFA] text-[11.5px] font-semibold text-[#0B0F14] cursor-pointer">
              <span>Header Line</span>
              <input
                type="checkbox"
                checked={state.dividers?.showHeaderLine ?? true}
                disabled={!state.showHeader}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    dividers: { ...prev.dividers, showHeaderLine: e.target.checked },
                  }))
                }
                className="h-3.5 w-3.5 accent-[#2F5BFF]"
              />
            </label>
            <label className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white border border-[#E6ECFA] text-[11.5px] font-semibold text-[#0B0F14] cursor-pointer">
              <span>Footer Line</span>
              <input
                type="checkbox"
                checked={state.dividers?.showFooterLine ?? true}
                disabled={!state.showFooter}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    dividers: { ...prev.dividers, showFooterLine: e.target.checked },
                  }))
                }
                className="h-3.5 w-3.5 accent-[#2F5BFF]"
              />
            </label>
          </div>

          {((state.dividers?.showHeaderLine ?? true) ||
            (state.dividers?.showFooterLine ?? true)) && (
            <div className="space-y-2.5 pt-0.5">
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="block text-[10.5px] font-medium text-[#485673]">Line Style</span>
                  <select
                    value={state.dividers?.style ?? 'solid'}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        dividers: {
                          ...prev.dividers,
                          style: e.target.value as DividerLineStyle,
                        },
                      }))
                    }
                    aria-label="Divider line style"
                    className="w-full px-2 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-white text-[#0B0F14] focus:border-[#2F5BFF] focus:outline-none cursor-pointer"
                  >
                    {DIVIDER_LINE_STYLES.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="space-y-1">
                  <span className="block text-[10.5px] font-medium text-[#485673]">Line Paint</span>
                  <button
                    type="button"
                    onClick={() => setDividerPaintOpen((v) => !v)}
                    className={`w-full flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg border text-left transition cursor-pointer ${
                      dividerPaintOpen
                        ? 'border-[#2F5BFF] bg-[#EEF2FF]'
                        : 'border-[#DCE4FA] bg-white hover:border-[#2F5BFF]/60'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="h-4 w-4 rounded border border-black/15 shrink-0"
                        style={{
                          background: paintSpecToCss(state.dividers?.paint, '#DCE4FA'),
                        }}
                      />
                      <span className="text-[11px] font-mono font-semibold text-[#0B0F14] truncate">
                        {!state.dividers?.paint
                          ? 'Auto'
                          : state.dividers.paint.style === 'linear'
                            ? 'Linear'
                            : state.dividers.paint.style === 'radial'
                              ? 'Radial'
                              : state.dividers.paint.color}
                      </span>
                    </span>
                    {dividerPaintOpen ? (
                      <ChevronUp className="w-3.5 h-3.5 text-[#6E7C99] shrink-0" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 text-[#6E7C99] shrink-0" />
                    )}
                  </button>
                </div>
              </div>

              {dividerPaintOpen && (
                <div className="rounded-lg border border-[#DCE4FA] bg-white p-2.5">
                  <PaintEditor
                    label="Divider Line Paint"
                    value={state.dividers?.paint ?? null}
                    fallbackHex="#DCE4FA"
                    compact
                    onChange={(paint) =>
                      onChange((prev) => ({
                        ...prev,
                        dividers: { ...prev.dividers, paint },
                      }))
                    }
                    onReset={() =>
                      onChange((prev) => ({
                        ...prev,
                        dividers: { ...prev.dividers, paint: null },
                      }))
                    }
                    savedSwatches={state.colors.savedSwatches}
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <MetricSlider
                  label="Thickness"
                  value={state.dividers?.width ?? 1}
                  min={0.5}
                  max={6}
                  step={0.5}
                  decimals={1}
                  unit="px"
                  compact
                  onChange={(width) =>
                    onChange((prev) => ({
                      ...prev,
                      dividers: { ...prev.dividers, width },
                    }))
                  }
                />
                <MetricSlider
                  label="Opacity"
                  value={state.dividers?.opacity ?? 1}
                  min={0.1}
                  max={1}
                  step={0.05}
                  displayScale={100}
                  unit="%"
                  compact
                  onChange={(opacity) =>
                    onChange((prev) => ({
                      ...prev,
                      dividers: { ...prev.dividers, opacity },
                    }))
                  }
                />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 2. GOOGLE FONTS & ESSENTIAL TYPOGRAPHY */}
      <section className="rounded-xl border border-[#DCE4FA] bg-white p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xs font-bold text-[#0B1A5C]">Typography & Google Fonts</h3>
            <p className="text-[10.5px] text-[#5B6987]">65+ curated Google Fonts + custom loader</p>
          </div>
          <div className="inline-flex rounded-lg border border-[#DCE4FA] bg-[#F7F9FF] p-0.5">
            {(
              [
                { id: 'left', icon: AlignLeft, label: 'Align Left' },
                { id: 'center', icon: AlignCenter, label: 'Align Center' },
                { id: 'right', icon: AlignRight, label: 'Align Right' },
              ] as Array<{ id: TextAlign; icon: React.ComponentType<{ className?: string }>; label: string }>
            ).map((a) => {
              const Icon = a.icon;
              const active = typo.titleAlign === a.id;
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      typography: { ...prev.typography, titleAlign: a.id },
                    }))
                  }
                  className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                    active ? 'bg-[#2F5BFF] text-white' : 'text-[#485673] hover:text-[#0B0F14]'
                  }`}
                  title={a.label}
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Searchable Google Fonts Picker Trigger + Popover */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setFontMenuOpen((v) => !v)}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[#DCE4FA] bg-[#F8FAFF] hover:border-[#2F5BFF] transition-colors text-left cursor-pointer"
          >
            <div className="min-w-0">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6E7C99]">
                Google Font Family
              </span>
              <span
                className="block text-xs font-bold text-[#0B0F14] truncate"
                style={{ fontFamily: `'${typo.fontFamily}', sans-serif` }}
              >
                {typo.fontFamily}
              </span>
            </div>
            <ChevronDown className="w-4 h-4 text-[#6E7C99] shrink-0" />
          </button>

          {fontMenuOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setFontMenuOpen(false)} />
              <div className="absolute left-0 right-0 top-full z-40 mt-1.5 rounded-xl border border-[#DCE4FA] bg-white p-2.5 shadow-xl space-y-2">
                <div className="flex items-center gap-1.5">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6E7C99]" />
                    <input
                      type="text"
                      value={fontQuery}
                      onChange={(e) => setFontQuery(e.target.value)}
                      placeholder="Search Google Fonts..."
                      className="w-full rounded-lg border border-[#DCE4FA] bg-[#F8FAFF] pl-7 pr-2 py-1.5 text-xs text-[#0B0F14] focus:border-[#2F5BFF] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <select
                    value={fontCat}
                    onChange={(e) => setFontCat(e.target.value as 'All' | GoogleFontCategory)}
                    aria-label="Filter font category"
                    className="rounded-lg border border-[#DCE4FA] bg-[#F8FAFF] px-2 py-1.5 text-[11px] font-semibold text-[#0B1A5C] focus:border-[#2F5BFF] focus:outline-none cursor-pointer"
                  >
                    {FONT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="max-h-48 overflow-y-auto studio-scroll divide-y divide-[#F1F5FD] rounded-lg border border-[#EEF2FF]">
                  {filteredFonts.map((f) => {
                    const active = typo.fontFamily.toLowerCase() === f.name.toLowerCase();
                    return (
                      <button
                        key={f.name}
                        type="button"
                        onMouseEnter={() => loadGoogleFont(f.name)}
                        onClick={() => applyGoogleFont(f.name)}
                        className={`w-full flex items-center justify-between px-2.5 py-2 text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#EEF2FF] text-[#0B1A5C]'
                            : 'bg-white text-[#0B0F14] hover:bg-[#F7F9FF]'
                        }`}
                      >
                        <div className="min-w-0">
                          <span
                            className="block text-xs font-bold truncate"
                            style={{ fontFamily: `'${f.name}', ${f.fallback}` }}
                          >
                            {f.name}
                          </span>
                          <span className="block text-[10px] text-[#6E7C99]">{f.category}</span>
                        </div>
                        {active && <Check className="w-3.5 h-3.5 text-[#2F5BFF] shrink-0" />}
                      </button>
                    );
                  })}
                  {filteredFonts.length === 0 && (
                    <div className="p-3 text-center text-[11px] text-[#6E7C99]">
                      No preset match — load any Google Font below.
                    </div>
                  )}
                </div>

                {/* Custom Google Font Name Loader */}
                <div className="pt-1.5 border-t border-[#EEF2FF] space-y-1">
                  <span className="flex items-center gap-1 text-[10px] font-semibold text-[#485673]">
                    <Sparkles className="w-3 h-3 text-[#2F5BFF]" />
                    Load Any Google Font by Exact Name
                  </span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={customFontDraft}
                      onChange={(e) => setCustomFontDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && customFontDraft.trim()) {
                          applyGoogleFont(customFontDraft);
                          onNotify(`Loaded Google Font "${normalizeFontName(customFontDraft)}"`);
                        }
                      }}
                      placeholder="e.g. Caveat, Kanit, Mulish"
                      className="flex-1 rounded-lg border border-[#DCE4FA] bg-[#F8FAFF] px-2 py-1 text-xs text-[#0B0F14] focus:border-[#2F5BFF] focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={!customFontDraft.trim()}
                      onClick={() => {
                        applyGoogleFont(customFontDraft);
                        onNotify(`Loaded Google Font "${normalizeFontName(customFontDraft)}"`);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#0B1A5C] text-white text-[11px] font-bold hover:bg-[#2F5BFF] disabled:opacity-40 cursor-pointer"
                    >
                      Load
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Essential Formatting Bar: Font Weight + B / I / U / Body Italic */}
        <div className="flex items-center gap-2">
          <select
            value={typo.titleWeight}
            onChange={(e) =>
              onChange((prev) => ({
                ...prev,
                typography: {
                  ...prev.typography,
                  titleWeight: Number(e.target.value) as FontWeightValue,
                },
              }))
            }
            aria-label="Heading font weight"
            className="flex-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-[#F8FAFF] text-[#0B0F14] focus:border-[#2F5BFF] focus:bg-white focus:outline-none cursor-pointer"
          >
            {FONT_WEIGHTS.map((w) => (
              <option key={w.value} value={w.value}>
                {w.label}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-lg border border-[#DCE4FA] bg-[#F7F9FF] p-0.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                onChange((prev) => ({
                  ...prev,
                  typography: {
                    ...prev.typography,
                    titleWeight: prev.typography.titleWeight >= 700 ? 400 : 700,
                  },
                }))
              }
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                isBold ? 'bg-[#0B1A5C] text-white' : 'text-[#485673] hover:text-[#0B0F14]'
              }`}
              title="Toggle Bold headings"
            >
              <Bold className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                onChange((prev) => ({
                  ...prev,
                  typography: { ...prev.typography, titleItalic: !prev.typography.titleItalic },
                }))
              }
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                typo.titleItalic ? 'bg-[#0B1A5C] text-white' : 'text-[#485673] hover:text-[#0B0F14]'
              }`}
              title="Toggle Italic headings"
            >
              <Italic className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                onChange((prev) => ({
                  ...prev,
                  typography: {
                    ...prev.typography,
                    titleUnderline: !prev.typography.titleUnderline,
                  },
                }))
              }
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                typo.titleUnderline
                  ? 'bg-[#0B1A5C] text-white'
                  : 'text-[#485673] hover:text-[#0B0F14]'
              }`}
              title="Toggle Underline headings"
            >
              <Underline className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Text Transform Dropdowns (Title Case & Body Case) + Body Italic */}
        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1">
            <span className="block text-[10.5px] font-medium text-[#485673]">Heading Case</span>
            <select
              value={typo.titleTransform}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  typography: {
                    ...prev.typography,
                    titleTransform: e.target.value as TextTransformCase,
                  },
                }))
              }
              aria-label="Heading text transform"
              className="w-full px-2 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-[#F8FAFF] text-[#0B0F14] focus:border-[#2F5BFF] focus:bg-white focus:outline-none cursor-pointer"
            >
              {TEXT_CASE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="flex items-center justify-between text-[10.5px] font-medium text-[#485673]">
              <span>Body Case</span>
              <button
                type="button"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    typography: { ...prev.typography, bodyItalic: !prev.typography.bodyItalic },
                  }))
                }
                className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold italic transition-colors cursor-pointer ${
                  typo.bodyItalic
                    ? 'bg-[#2F5BFF] text-white'
                    : 'bg-[#EEF2FF] text-[#485673] hover:text-[#0B0F14]'
                }`}
                title="Toggle Italic body text"
              >
                Italic
              </button>
            </span>
            <select
              value={typo.bodyTransform}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  typography: {
                    ...prev.typography,
                    bodyTransform: e.target.value as TextTransformCase,
                  },
                }))
              }
              aria-label="Body text transform"
              className="w-full px-2 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-[#F8FAFF] text-[#0B0F14] focus:border-[#2F5BFF] focus:bg-white focus:outline-none cursor-pointer"
            >
              {TEXT_CASE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Typography Numeric Metric Sliders */}
        <div className="space-y-2.5 pt-1">
          <MetricSlider
            label="Title Size"
            value={typo.titleSize}
            min={22}
            max={48}
            step={1}
            unit="px"
            compact
            onChange={(titleSize) =>
              onChange((prev) => ({ ...prev, typography: { ...prev.typography, titleSize } }))
            }
          />
          <MetricSlider
            label="Subtitle Size"
            value={typo.subtitleSize}
            min={11}
            max={22}
            step={1}
            unit="px"
            compact
            onChange={(subtitleSize) =>
              onChange((prev) => ({ ...prev, typography: { ...prev.typography, subtitleSize } }))
            }
          />
          <MetricSlider
            label="Title–Subtitle Gap"
            value={typo.titleSubtitleGap ?? 10}
            min={0}
            max={48}
            step={1}
            unit="px"
            compact
            onChange={(titleSubtitleGap) =>
              onChange((prev) => ({
                ...prev,
                typography: { ...prev.typography, titleSubtitleGap },
              }))
            }
          />
          <MetricSlider
            label="Body Size"
            value={typo.bodySize}
            min={10}
            max={18}
            step={0.5}
            decimals={1}
            unit="px"
            compact
            onChange={(bodySize) =>
              onChange((prev) => ({ ...prev, typography: { ...prev.typography, bodySize } }))
            }
          />
          <div className="grid grid-cols-2 gap-3">
            <MetricSlider
              label="Letter Spacing"
              value={typo.letterSpacing}
              min={-0.04}
              max={0.12}
              step={0.005}
              decimals={3}
              unit="em"
              compact
              onChange={(letterSpacing) =>
                onChange((prev) => ({ ...prev, typography: { ...prev.typography, letterSpacing } }))
              }
            />
            <MetricSlider
              label="Line Height"
              value={typo.lineHeight}
              min={1.05}
              max={1.8}
              step={0.05}
              decimals={2}
              compact
              onChange={(lineHeight) =>
                onChange((prev) => ({ ...prev, typography: { ...prev.typography, lineHeight } }))
              }
            />
          </div>
        </div>
      </section>

      {/* 3. DECOUPLED ICONS & NUMBERS (INDEPENDENT TOGGLES, PLACEMENT, SIZE, STROKE & PAINT) */}
      {meta.schema === 'points' && (
        <section className="rounded-xl border border-[#DCE4FA] bg-white p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-[#0B1A5C]">Icons & Numbers</h3>
            <span className="text-[10.5px] text-[#6E7C99]">Independent Controls</span>
          </div>

          {/* 3A. INDEPENDENT ICONS CARD */}
          <div className="rounded-lg border border-[#E6ECFA] bg-[#F8FAFF] p-2.5 space-y-2.5">
            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <span className="block text-xs font-bold text-[#0B1A5C]">Icons</span>
                <span className="block text-[10px] text-[#6E7C99]">
                  Show or hide vector icons independently
                </span>
              </div>
              <input
                type="checkbox"
                checked={markers.showIcon}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    markers: { ...prev.markers, showIcon: e.target.checked },
                  }))
                }
                className="h-4 w-4 accent-[#2F5BFF]"
              />
            </label>

            {markers.showIcon && (
              <div className="space-y-2.5 pt-2 border-t border-[#E6ECFA]">
                <label className="block space-y-1">
                  <span className="block text-[11px] font-medium text-[#485673]">
                    Icon Placement
                  </span>
                  <select
                    value={markers.iconPlacement}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        markers: {
                          ...prev.markers,
                          iconPlacement: e.target.value as MarkerPlacement,
                        },
                      }))
                    }
                    aria-label="Icon placement"
                    className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-white text-[#0B0F14] focus:border-[#2F5BFF] focus:outline-none cursor-pointer"
                  >
                    {PLACEMENT_OPTS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </label>

                <MetricSlider
                  label="Icon Size"
                  value={markers.iconSize}
                  min={12}
                  max={44}
                  step={1}
                  unit="px"
                  compact
                  onChange={(iconSize) =>
                    onChange((prev) => ({
                      ...prev,
                      markers: { ...prev.markers, iconSize },
                    }))
                  }
                />

                <MetricSlider
                  label="Icon Stroke Width"
                  value={markers.iconStrokeWidth ?? 2.1}
                  min={1}
                  max={3.5}
                  step={0.1}
                  decimals={1}
                  unit="px"
                  compact
                  onChange={(iconStrokeWidth) =>
                    onChange((prev) => ({
                      ...prev,
                      markers: { ...prev.markers, iconStrokeWidth },
                    }))
                  }
                />

                {/* Global Icon Paint (Solid / Linear / Radial) */}
                <div className="rounded-lg border border-[#DCE4FA] bg-white overflow-hidden">
                  <button
                    type="button"
                    onClick={() =>
                      setMarkerPaintOpen((v) => (v === 'icon' ? null : 'icon'))
                    }
                    className="w-full flex items-center justify-between px-2.5 py-1.5 text-left cursor-pointer"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-4 w-4 rounded border border-black/15 shrink-0"
                        style={{
                          background: paintSpecToCss(
                            state.colors.elements.iconColor,
                            '#2F5BFF'
                          ),
                        }}
                      />
                      <span className="text-[11px] font-bold text-[#0B0F14]">Icon Paint</span>
                      <span className="text-[10px] font-mono text-[#6E7C99]">
                        {state.colors.elements.iconColor
                          ? state.colors.elements.iconColor.style === 'solid'
                            ? state.colors.elements.iconColor.color
                            : state.colors.elements.iconColor.style
                          : 'Auto'}
                      </span>
                    </span>
                    {markerPaintOpen === 'icon' ? (
                      <ChevronUp className="w-3.5 h-3.5 text-[#6E7C99]" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 text-[#6E7C99]" />
                    )}
                  </button>
                  {markerPaintOpen === 'icon' && (
                    <div className="px-2.5 pb-2.5 pt-1 border-t border-[#EEF2FF]">
                      <PaintEditor
                        value={state.colors.elements.iconColor}
                        fallbackHex="#FFFFFF"
                        compact
                        onChange={(spec) =>
                          onChange((prev) => ({
                            ...prev,
                            colors: {
                              ...prev.colors,
                              elements: { ...prev.colors.elements, iconColor: spec },
                            },
                          }))
                        }
                        onReset={() =>
                          onChange((prev) => ({
                            ...prev,
                            colors: {
                              ...prev.colors,
                              elements: { ...prev.colors.elements, iconColor: null },
                            },
                          }))
                        }
                        savedSwatches={state.colors.savedSwatches}
                      />
                    </div>
                  )}
                </div>

                {/* Icon Box Orientation (Square / Horizontal / Vertical / Diagonal) & Icon Micro-Offset */}
                <div className="pt-2 border-t border-[#E6ECFA] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[#0B1A5C]">
                      Icon Box Orientation & Fit
                    </span>
                    {((markers.nodeWidthScale ?? 1) !== 1 ||
                      (markers.nodeHeightScale ?? 1) !== 1 ||
                      (markers.iconOffsetX ?? 0) !== 0 ||
                      (markers.iconOffsetY ?? 0) !== 0) && (
                      <button
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({
                            ...prev,
                            markers: {
                              ...prev.markers,
                              nodeWidthScale: 1,
                              nodeHeightScale: 1,
                              iconOffsetX: 0,
                              iconOffsetY: 0,
                            },
                            transform: { ...prev.transform, unitRotate: 0 },
                          }))
                        }
                        className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#5B6987] hover:text-[#2F5BFF] cursor-pointer"
                      >
                        <RotateCcw className="w-2.5 h-2.5" />
                        Reset
                      </button>
                    )}
                  </div>

                  {/* Quick Orientation Presets: Square, Horizontal, Vertical, Diagonal */}
                  <div className="grid grid-cols-4 gap-1">
                    {(
                      [
                        { id: 'square', label: 'Square', w: 1, h: 1, rot: 0 },
                        { id: 'horizontal', label: 'Horiz.', w: 1.4, h: 0.92, rot: 0 },
                        { id: 'vertical', label: 'Vert.', w: 0.92, h: 1.38, rot: 0 },
                        { id: 'diagonal', label: 'Diag. 45°', w: 1.05, h: 1.05, rot: 45 },
                      ] as const
                    ).map((preset) => {
                      const active =
                        Math.abs((markers.nodeWidthScale ?? 1) - preset.w) < 0.06 &&
                        Math.abs((markers.nodeHeightScale ?? 1) - preset.h) < 0.06 &&
                        Math.abs((state.transform?.unitRotate ?? 0) - preset.rot) < 5;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() =>
                            onChange((prev) => ({
                              ...prev,
                              markers: {
                                ...prev.markers,
                                nodeWidthScale: preset.w,
                                nodeHeightScale: preset.h,
                              },
                              transform: { ...prev.transform, unitRotate: preset.rot },
                            }))
                          }
                          className={`py-1 px-1 rounded-md text-[10px] font-bold border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#2F5BFF] text-white border-[#2F5BFF]'
                              : 'bg-white text-[#0B1A5C] border-[#DCE4FA] hover:border-[#2F5BFF]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <MetricSlider
                      label="Box Width"
                      value={markers.nodeWidthScale ?? 1}
                      min={0.7}
                      max={2.0}
                      step={0.05}
                      decimals={2}
                      unit="×"
                      compact
                      onChange={(nodeWidthScale) =>
                        onChange((prev) => ({
                          ...prev,
                          markers: { ...prev.markers, nodeWidthScale },
                        }))
                      }
                    />
                    <MetricSlider
                      label="Box Height"
                      value={markers.nodeHeightScale ?? 1}
                      min={0.7}
                      max={2.0}
                      step={0.05}
                      decimals={2}
                      unit="×"
                      compact
                      onChange={(nodeHeightScale) =>
                        onChange((prev) => ({
                          ...prev,
                          markers: { ...prev.markers, nodeHeightScale },
                        }))
                      }
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <MetricSlider
                      label="Icon Shift X"
                      value={markers.iconOffsetX ?? 0}
                      min={-24}
                      max={24}
                      step={1}
                      unit="px"
                      compact
                      onChange={(iconOffsetX) =>
                        onChange((prev) => ({
                          ...prev,
                          markers: { ...prev.markers, iconOffsetX },
                        }))
                      }
                    />
                    <MetricSlider
                      label="Icon Shift Y"
                      value={markers.iconOffsetY ?? 0}
                      min={-24}
                      max={24}
                      step={1}
                      unit="px"
                      compact
                      onChange={(iconOffsetY) =>
                        onChange((prev) => ({
                          ...prev,
                          markers: { ...prev.markers, iconOffsetY },
                        }))
                      }
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 3B. INDEPENDENT NUMBERS CARD */}
          <div className="rounded-lg border border-[#E6ECFA] bg-[#F8FAFF] p-2.5 space-y-2.5">
            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <span className="block text-xs font-bold text-[#0B1A5C]">Numbers</span>
                <span className="block text-[10px] text-[#6E7C99]">
                  Show or hide step numbers independently
                </span>
              </div>
              <input
                type="checkbox"
                checked={markers.showNumber}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    markers: { ...prev.markers, showNumber: e.target.checked },
                  }))
                }
                className="h-4 w-4 accent-[#2F5BFF]"
              />
            </label>

            {markers.showNumber && (
              <div className="space-y-2.5 pt-2 border-t border-[#E6ECFA]">
                <label className="block space-y-1">
                  <span className="block text-[11px] font-medium text-[#485673]">
                    Number Placement
                  </span>
                  <select
                    value={markers.numberPlacement}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        markers: {
                          ...prev.markers,
                          numberPlacement: e.target.value as MarkerPlacement,
                        },
                      }))
                    }
                    aria-label="Number placement"
                    className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-white text-[#0B0F14] focus:border-[#2F5BFF] focus:outline-none cursor-pointer"
                  >
                    {PLACEMENT_OPTS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </label>

                <MetricSlider
                  label="Number Size"
                  value={markers.numberSize}
                  min={10}
                  max={34}
                  step={1}
                  unit="px"
                  compact
                  onChange={(numberSize) =>
                    onChange((prev) => ({
                      ...prev,
                      markers: { ...prev.markers, numberSize },
                    }))
                  }
                />

                {/* Global Number Paint (Solid / Linear / Radial) */}
                <div className="rounded-lg border border-[#DCE4FA] bg-white overflow-hidden">
                  <button
                    type="button"
                    onClick={() =>
                      setMarkerPaintOpen((v) => (v === 'number' ? null : 'number'))
                    }
                    className="w-full flex items-center justify-between px-2.5 py-1.5 text-left cursor-pointer"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-4 w-4 rounded border border-black/15 shrink-0"
                        style={{
                          background: paintSpecToCss(
                            state.colors.elements.numberColor,
                            '#0B1A5C'
                          ),
                        }}
                      />
                      <span className="text-[11px] font-bold text-[#0B0F14]">Number Paint</span>
                      <span className="text-[10px] font-mono text-[#6E7C99]">
                        {state.colors.elements.numberColor
                          ? state.colors.elements.numberColor.style === 'solid'
                            ? state.colors.elements.numberColor.color
                            : state.colors.elements.numberColor.style
                          : 'Auto'}
                      </span>
                    </span>
                    {markerPaintOpen === 'number' ? (
                      <ChevronUp className="w-3.5 h-3.5 text-[#6E7C99]" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 text-[#6E7C99]" />
                    )}
                  </button>
                  {markerPaintOpen === 'number' && (
                    <div className="px-2.5 pb-2.5 pt-1 border-t border-[#EEF2FF]">
                      <PaintEditor
                        value={state.colors.elements.numberColor}
                        fallbackHex="#FFFFFF"
                        compact
                        onChange={(spec) =>
                          onChange((prev) => ({
                            ...prev,
                            colors: {
                              ...prev.colors,
                              elements: { ...prev.colors.elements, numberColor: spec },
                            },
                          }))
                        }
                        onReset={() =>
                          onChange((prev) => ({
                            ...prev,
                            colors: {
                              ...prev.colors,
                              elements: { ...prev.colors.elements, numberColor: null },
                            },
                          }))
                        }
                        savedSwatches={state.colors.savedSwatches}
                      />
                    </div>
                  )}
                </div>

                {/* Customizable Number Badge Background Shape, Upload SVG & Style */}
                <div className="pt-2 border-t border-[#E6ECFA] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#0B1A5C]">
                      Number Background Shape
                    </span>
                    <input
                      ref={badgeSvgInputRef}
                      type="file"
                      accept=".svg,image/svg+xml"
                      onChange={handleBadgeSvgUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => badgeSvgInputRef.current?.click()}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-bold rounded-md bg-[#0B1A5C] text-white hover:bg-[#2F5BFF] transition-colors whitespace-nowrap cursor-pointer"
                      title="Upload custom .svg background shape for step numbers"
                    >
                      <Upload className="w-3 h-3" />
                      Upload SVG
                    </button>
                  </div>

                  {/* 8 Built-in Number Badge Shapes */}
                  <div className="grid grid-cols-4 gap-1">
                    {BADGE_BOX_SHAPES.map((shape) => {
                      const active = badgeBox.shape === shape.id;
                      return (
                        <button
                          key={shape.id}
                          type="button"
                          onClick={() => updateBadgeBox({ shape: shape.id })}
                          className={`flex flex-col items-center gap-0.5 p-1.5 rounded-lg border text-center transition-all cursor-pointer ${
                            active
                              ? 'border-[#2F5BFF] bg-[#EEF2FF] ring-1 ring-[#2F5BFF]/30'
                              : 'border-[#DCE4FA] bg-white hover:border-[#2F5BFF]/60'
                          }`}
                          title={shape.desc}
                        >
                          <BadgeBoxShapeIcon id={shape.id} active={active} />
                          <span className="text-[9px] font-semibold text-[#0B0F14] leading-tight truncate max-w-full">
                            {shape.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Uploaded Custom Badge SVG Info */}
                  {badgeBox.customShape && (
                    <div className="rounded-lg border border-[#2F5BFF]/30 bg-white p-2 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => updateBadgeBox({ shape: 'custom' })}
                          className="text-[10.5px] font-bold text-[#0B1A5C] truncate text-left flex-1 cursor-pointer"
                        >
                          Custom SVG: {badgeBox.customShape.name}
                          {badgeBox.shape === 'custom' && (
                            <span className="ml-1 font-mono text-[9.5px] text-[#2F5BFF]">
                              · Active
                            </span>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => updateBadgeBox({ shape: 'pill', customShape: null })}
                          className="p-0.5 rounded text-[#6E7C99] hover:text-[#DC2626] cursor-pointer"
                          title="Remove custom badge SVG"
                        >
                          <RotateCcw className="w-3 h-3" />
                        </button>
                      </div>
                      {badgeBox.customShape.isRecolorable === false ? (
                        <div className="flex items-start gap-1.5 rounded border border-amber-300 bg-amber-50 p-1.5 text-[9.5px] text-amber-900">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600 mt-0.5" />
                          <span>
                            Locked ({badgeBox.customShape.colorCount} colors; max{' '}
                            {MAX_RECOLORABLE_SVG_COLORS}).
                          </span>
                        </div>
                      ) : (
                        <label className="flex items-center justify-between text-[10px] text-[#485673] cursor-pointer">
                          <span>Match item color automatically</span>
                          <input
                            type="checkbox"
                            checked={badgeBox.customShape.useColorReplace}
                            onChange={(e) =>
                              badgeBox.customShape &&
                              updateBadgeBox({
                                customShape: {
                                  ...badgeBox.customShape,
                                  useColorReplace: e.target.checked,
                                },
                              })
                            }
                            className="h-3.5 w-3.5 accent-[#2F5BFF]"
                          />
                        </label>
                      )}
                    </div>
                  )}

                  {/* Badge Mode + Scale */}
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="block text-[10.5px] font-medium text-[#485673]">
                        Background Mode
                      </span>
                      <select
                        value={badgeBox.renderStyle}
                        onChange={(e) =>
                          updateBadgeBox({
                            renderStyle: e.target.value as BadgeBoxRenderStyle,
                          })
                        }
                        aria-label="Number badge background mode"
                        className="w-full px-2 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-white text-[#0B0F14] focus:border-[#2F5BFF] focus:outline-none cursor-pointer"
                      >
                        {BADGE_BOX_RENDER_STYLES.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <div className="flex flex-col justify-end">
                      <MetricSlider
                        label="Badge Scale"
                        value={badgeBox.scale ?? 1}
                        min={0.75}
                        max={1.6}
                        step={0.05}
                        decimals={2}
                        unit="×"
                        compact
                        onChange={(scale) => updateBadgeBox({ scale })}
                      />
                    </div>
                  </div>

                  {(badgeBox.renderStyle === 'outline' ||
                    badgeBox.renderStyle === 'filled-stroke') && (
                    <MetricSlider
                      label="Badge Border Width"
                      value={badgeBox.strokeWidth ?? 1.6}
                      min={0.8}
                      max={4}
                      step={0.2}
                      decimals={1}
                      unit="px"
                      compact
                      onChange={(strokeWidth) => updateBadgeBox({ strokeWidth })}
                    />
                  )}

                  {/* Badge Fill & Border Paint Pickers (Solid / Linear / Radial) */}
                  {badgeBox.renderStyle !== 'none' && (
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        {badgeBox.renderStyle !== 'outline' && (
                          <button
                            type="button"
                            onClick={() =>
                              setMarkerPaintOpen((v) =>
                                v === 'badge-fill' ? null : 'badge-fill'
                              )
                            }
                            className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-left transition cursor-pointer ${
                              markerPaintOpen === 'badge-fill'
                                ? 'border-[#2F5BFF] bg-[#EEF2FF]'
                                : 'border-[#DCE4FA] bg-white hover:border-[#2F5BFF]/60'
                            }`}
                          >
                            <span
                              className="h-4 w-4 rounded border border-black/15 shrink-0"
                              style={{
                                background: paintSpecToCss(
                                  state.colors.elements.badgeBgColor,
                                  '#0B1A5C'
                                ),
                              }}
                            />
                            <div className="min-w-0">
                              <span className="block text-[10px] font-bold text-[#0B0F14] truncate">
                                Badge Fill
                              </span>
                              <span className="block text-[9px] font-mono text-[#6E7C99] truncate">
                                {state.colors.elements.badgeBgColor
                                  ? state.colors.elements.badgeBgColor.style === 'solid'
                                    ? state.colors.elements.badgeBgColor.color
                                    : state.colors.elements.badgeBgColor.style
                                  : 'Auto'}
                              </span>
                            </div>
                          </button>
                        )}

                        {(badgeBox.renderStyle === 'outline' ||
                          badgeBox.renderStyle === 'filled-stroke') && (
                          <button
                            type="button"
                            onClick={() =>
                              setMarkerPaintOpen((v) =>
                                v === 'badge-stroke' ? null : 'badge-stroke'
                              )
                            }
                            className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-left transition cursor-pointer ${
                              markerPaintOpen === 'badge-stroke'
                                ? 'border-[#2F5BFF] bg-[#EEF2FF]'
                                : 'border-[#DCE4FA] bg-white hover:border-[#2F5BFF]/60'
                            }`}
                          >
                            <span
                              className="h-4 w-4 rounded border border-black/15 shrink-0"
                              style={{
                                background: paintSpecToCss(badgeBox.strokePaint, '#2F5BFF'),
                              }}
                            />
                            <div className="min-w-0">
                              <span className="block text-[10px] font-bold text-[#0B0F14] truncate">
                                Badge Border
                              </span>
                              <span className="block text-[9px] font-mono text-[#6E7C99] truncate">
                                {badgeBox.strokePaint
                                  ? badgeBox.strokePaint.style === 'solid'
                                    ? badgeBox.strokePaint.color
                                    : badgeBox.strokePaint.style
                                  : 'Auto'}
                              </span>
                            </div>
                          </button>
                        )}
                      </div>

                      {markerPaintOpen === 'badge-fill' &&
                        badgeBox.renderStyle !== 'outline' && (
                          <div className="rounded-lg border border-[#DCE4FA] bg-white p-2.5">
                            <PaintEditor
                              label="Number Badge Fill (Solid / Gradient)"
                              value={state.colors.elements.badgeBgColor}
                              fallbackHex="#0B1A5C"
                              compact
                              onChange={(spec) =>
                                onChange((prev) => ({
                                  ...prev,
                                  colors: {
                                    ...prev.colors,
                                    elements: {
                                      ...prev.colors.elements,
                                      badgeBgColor: spec,
                                    },
                                  },
                                }))
                              }
                              onReset={() =>
                                onChange((prev) => ({
                                  ...prev,
                                  colors: {
                                    ...prev.colors,
                                    elements: {
                                      ...prev.colors.elements,
                                      badgeBgColor: null,
                                    },
                                  },
                                }))
                              }
                              savedSwatches={state.colors.savedSwatches}
                            />
                          </div>
                        )}

                      {markerPaintOpen === 'badge-stroke' &&
                        (badgeBox.renderStyle === 'outline' ||
                          badgeBox.renderStyle === 'filled-stroke') && (
                          <div className="rounded-lg border border-[#DCE4FA] bg-white p-2.5">
                            <PaintEditor
                              label="Number Badge Border (Solid / Gradient)"
                              value={badgeBox.strokePaint}
                              fallbackHex="#2F5BFF"
                              compact
                              onChange={(strokePaint) => updateBadgeBox({ strokePaint })}
                              onReset={() => updateBadgeBox({ strokePaint: null })}
                              savedSwatches={state.colors.savedSwatches}
                            />
                          </div>
                        )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 4. Z-TOP HEADER INPUTS */}
      {state.showHeader && (
        <section className="space-y-2.5">
          <h3 className="text-xs font-bold text-[#0B1A5C]">Title & Subtitle</h3>
          <input
            ref={headerRef}
            type="text"
            value={state.title}
            onChange={(e) => onChange((prev) => ({ ...prev, title: e.target.value }))}
            placeholder="Enter main infographic title..."
            className="w-full px-3 py-2 text-sm font-semibold rounded-lg border border-[#DCE4FA] bg-white text-[#0B0F14] focus:outline-none focus:border-[#2F5BFF]"
          />
          <textarea
            rows={2}
            value={state.subtitle}
            onChange={(e) => onChange((prev) => ({ ...prev, subtitle: e.target.value }))}
            placeholder="One-line context summary..."
            className="w-full px-3 py-2 text-xs rounded-lg border border-[#DCE4FA] bg-white text-[#2E3A52] focus:outline-none focus:border-[#2F5BFF] resize-none"
          />
          {state.showContextBadge && (
            <input
              ref={badgeRef}
              type="text"
              value={state.contextBadge}
              onChange={(e) => onChange((prev) => ({ ...prev, contextBadge: e.target.value }))}
              placeholder="Context Badge (e.g. STUDIO V1)"
              className="w-full px-3 py-2 text-xs font-mono font-semibold rounded-lg border border-[#DCE4FA] bg-white text-[#0B1A5C] focus:outline-none focus:border-[#2F5BFF]"
            />
          )}
        </section>
      )}

      <hr className="border-[#E6ECFA]" />

      {/* 5. SCHEMA A: POINT LIST EDITOR WITH VISUAL ICON GALLERY + PER-POINT PAINT OVERRIDES */}
      {meta.schema === 'points' && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xs font-bold text-[#0B1A5C]">
                Points ({state.points.length}/10)
              </h3>
              <p className="text-[11px] text-[#6E7C99]">
                Search 87+ icons, upload .svg, or style each point
              </p>
            </div>
            <button
              type="button"
              onClick={onAddPoint}
              disabled={state.points.length >= 10}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-[#0B1A5C] text-white hover:bg-[#2F5BFF] disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Point
            </button>
          </div>

          <div className="space-y-2.5">
            {state.points.map((pt, i) => {
              const color = pointPalette[i % pointPalette.length];
              const isFocused = focusTarget?.type === 'point' && focusTarget.index === i;
              const isColorDrawerOpen = openPointColorsIdx === i;
              const ptOverrides = pt.overrides ?? {};
              const overrideCount = Object.values(ptOverrides).filter((v) => v != null).length;
              const activeTargetMeta =
                POINT_OVERRIDE_TARGETS.find((t) => t.key === pointOverrideKey) ??
                POINT_OVERRIDE_TARGETS[0];

              const updatePointOverride = (
                key: keyof ItemPaintOverrides,
                spec: PaintSpec | null
              ) => {
                onChange((prev) => ({
                  ...prev,
                  points: prev.points.map((p, idx) =>
                    idx === i
                      ? { ...p, overrides: { ...(p.overrides ?? {}), [key]: spec } }
                      : p
                  ),
                }));
              };

              return (
                <div
                  key={pt.id}
                  ref={(el) => {
                    itemRefs.current[`point-${i}`] = el;
                  }}
                  draggable
                  onDragStart={() => setDragIdx(i)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIdx !== null) movePoint(dragIdx, i);
                    setDragIdx(null);
                  }}
                  onDragEnd={() => setDragIdx(null)}
                  className={`rounded-xl border p-3 space-y-2 transition-all ${
                    isFocused
                      ? 'border-[#2F5BFF] bg-[#F2F5FF] ring-2 ring-[#2F5BFF]/15'
                      : 'border-[#E6ECFA] bg-white'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="cursor-grab text-[#94A3B8] hover:text-[#485673]">
                      <GripVertical className="w-4 h-4" />
                    </span>
                    <span
                      className="h-5 w-5 rounded-md shrink-0 flex items-center justify-center font-mono text-[10px] font-bold"
                      style={{ backgroundColor: color.base, color: color.textOnBase }}
                    >
                      {i + 1}
                    </span>

                    <input
                      type="text"
                      value={pt.badge}
                      maxLength={6}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          points: prev.points.map((p, idx) =>
                            idx === i ? { ...p, badge: e.target.value } : p
                          ),
                        }))
                      }
                      aria-label={`Point ${i + 1} badge number`}
                      className="w-10 px-1.5 py-1 text-xs font-mono font-semibold rounded-md border border-[#DCE4FA] bg-white text-[#0B1A5C]"
                    />

                    <div className="flex-1 min-w-0 flex justify-end">
                      <IconPickerPopover
                        selectedIcon={pt.icon}
                        customIcon={pt.customIcon}
                        uploadedIcons={state.uploadedIcons}
                        strokeWidth={markers.iconStrokeWidth ?? 2.1}
                        onSelectIcon={(icon) =>
                          onChange((prev) => ({
                            ...prev,
                            points: prev.points.map((p, idx) =>
                              idx === i ? { ...p, icon, customIcon: null } : p
                            ),
                          }))
                        }
                        onUploadCustomIcon={(parsed) => {
                          onChange((prev) => {
                            const existing = prev.uploadedIcons ?? [];
                            const already = existing.some(
                              (u) =>
                                (parsed.id && u.id === parsed.id) ||
                                (u.name === parsed.name && u.innerSvg === parsed.innerSvg)
                            );
                            return {
                              ...prev,
                              uploadedIcons: already ? existing : [...existing, parsed],
                              points: prev.points.map((p, idx) =>
                                idx === i ? { ...p, customIcon: parsed } : p
                              ),
                            };
                          });
                          if (parsed.isRecolorable) {
                            onNotify(
                              `Custom SVG icon "${parsed.name}" applied to Point ${i + 1}`
                            );
                          }
                        }}
                        onSelectUploadedIcon={(uIcon) =>
                          onChange((prev) => ({
                            ...prev,
                            points: prev.points.map((p, idx) =>
                              idx === i ? { ...p, customIcon: { ...uIcon } } : p
                            ),
                          }))
                        }
                        onUpdateCustomIconColor={(srcHex, nextHex) =>
                          onChange((prev) => ({
                            ...prev,
                            points: prev.points.map((p, idx) =>
                              idx === i && p.customIcon
                                ? {
                                    ...p,
                                    customIcon: {
                                      ...p.customIcon,
                                      colorOverrides: {
                                        ...(p.customIcon.colorOverrides ?? {}),
                                        [srcHex]: nextHex,
                                      },
                                    },
                                  }
                                : p
                            ),
                          }))
                        }
                        onClearCustomIcon={() =>
                          onChange((prev) => ({
                            ...prev,
                            points: prev.points.map((p, idx) =>
                              idx === i ? { ...p, customIcon: null } : p
                            ),
                          }))
                        }
                        onError={(msg) => onNotify(msg, true)}
                        onWarn={(msg) => onNotify(msg, true)}
                      />
                    </div>

                    <div className="flex items-center shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenPointColorsIdx(isColorDrawerOpen ? null : i)
                        }
                        className={`relative p-1 rounded-md transition cursor-pointer ${
                          isColorDrawerOpen || overrideCount > 0
                            ? 'text-[#2F5BFF] bg-[#EEF2FF]'
                            : 'text-[#6E7C99] hover:text-[#0B0F14]'
                        }`}
                        title="Customize this point's independent colors (text, icon, number, connector)"
                      >
                        <Palette className="w-3.5 h-3.5" />
                        {overrideCount > 0 && (
                          <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-[#2F5BFF]" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => movePoint(i, i - 1)}
                        disabled={i === 0}
                        className="p-1 text-[#6E7C99] hover:text-[#0B0F14] disabled:opacity-30 cursor-pointer"
                        title="Move up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => movePoint(i, i + 1)}
                        disabled={i === state.points.length - 1}
                        className="p-1 text-[#6E7C99] hover:text-[#0B0F14] disabled:opacity-30 cursor-pointer"
                        title="Move down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({
                            ...prev,
                            points: prev.points.filter((_, idx) => idx !== i),
                          }))
                        }
                        disabled={state.points.length <= 1}
                        className="p-1 text-[#6E7C99] hover:text-[#DC2626] disabled:opacity-30 cursor-pointer"
                        title="Delete point"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Per-Point Independent Color Overrides Drawer */}
                  {isColorDrawerOpen && (
                    <div className="rounded-lg border border-[#2F5BFF]/35 bg-[#F7F9FF] p-2.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10.5px] font-bold text-[#0B1A5C]">
                          Point {i + 1} Independent Colors
                        </span>
                        {overrideCount > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              onChange((prev) => ({
                                ...prev,
                                points: prev.points.map((p, idx) =>
                                  idx === i ? { ...p, overrides: {} } : p
                                ),
                              }))
                            }
                            className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#DC2626] hover:underline cursor-pointer"
                          >
                            <RotateCcw className="w-2.5 h-2.5" />
                            Reset All ({overrideCount})
                          </button>
                        )}
                      </div>

                      <select
                        value={pointOverrideKey}
                        onChange={(e) =>
                          setPointOverrideKey(e.target.value as keyof ItemPaintOverrides)
                        }
                        aria-label="Select point element to recolor"
                        className="w-full px-2 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-white text-[#0B0F14] focus:border-[#2F5BFF] focus:outline-none cursor-pointer"
                      >
                        {POINT_OVERRIDE_TARGETS.map((t) => {
                          const hasVal = ptOverrides[t.key] != null;
                          return (
                            <option key={t.key} value={t.key}>
                              {t.label}
                              {hasVal ? ' • Custom' : ' (Auto)'}
                            </option>
                          );
                        })}
                      </select>

                      <PaintEditor
                        value={ptOverrides[pointOverrideKey] ?? null}
                        fallbackHex={activeTargetMeta.fallback}
                        compact
                        onChange={(spec) => updatePointOverride(pointOverrideKey, spec)}
                        onReset={() => updatePointOverride(pointOverrideKey, null)}
                        savedSwatches={state.colors.savedSwatches}
                      />
                    </div>
                  )}

                  <input
                    type="text"
                    value={pt.title}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        points: prev.points.map((p, idx) =>
                          idx === i ? { ...p, title: e.target.value } : p
                        ),
                      }))
                    }
                    placeholder="Point heading..."
                    className="w-full px-2.5 py-1.5 text-xs font-bold rounded-md border border-[#DCE4FA] bg-white text-[#0B0F14] focus:outline-none focus:border-[#2F5BFF]"
                  />

                  <textarea
                    rows={2}
                    value={pt.desc}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        points: prev.points.map((p, idx) =>
                          idx === i ? { ...p, desc: e.target.value } : p
                        ),
                      }))
                    }
                    placeholder="Concise description..."
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-[#DCE4FA] bg-white text-[#485673] focus:outline-none focus:border-[#2F5BFF] resize-none"
                  />
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* SCHEMA B: SERIES WITH PER-ROW TEXT & VALUE PAINT OVERRIDES */}
      {meta.schema === 'series' && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-[#0B1A5C]">
              Numeric Series ({state.series.length}/10)
            </h3>
            <button
              type="button"
              onClick={onAddSeriesRow}
              disabled={state.series.length >= 10}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-[#0B1A5C] text-white hover:bg-[#2F5BFF] disabled:opacity-40 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Row
            </button>
          </div>

          <label className="flex items-center justify-between gap-3 rounded-lg border border-[#DCE4FA] bg-[#F7F9FF] px-3 py-2">
            <span className="text-xs font-semibold text-[#485673]">Value Unit</span>
            <input
              type="text"
              value={state.seriesUnit}
              maxLength={8}
              onChange={(e) => onChange((prev) => ({ ...prev, seriesUnit: e.target.value }))}
              placeholder="%, M, K, $"
              className="w-24 px-2 py-1 text-xs font-mono font-semibold text-right rounded border border-[#DCE4FA] bg-white text-[#0B1A5C]"
            />
          </label>

          <div className="space-y-2">
            {state.series.map((row, i) => {
              const color = seriesPalette[i % seriesPalette.length];
              const isFocused = focusTarget?.type === 'series' && focusTarget.index === i;
              const isRowColorsOpen = openSeriesColorsIdx === i;
              const rowOverrides = row.overrides ?? {};
              const rowOverrideCount = Object.values(rowOverrides).filter((v) => v != null).length;

              const updateRowOverride = (
                key: 'labelColor' | 'valueColor',
                spec: PaintSpec | null
              ) => {
                onChange((prev) => ({
                  ...prev,
                  series: prev.series.map((s, idx) =>
                    idx === i
                      ? { ...s, overrides: { ...(s.overrides ?? {}), [key]: spec } }
                      : s
                  ),
                }));
              };

              return (
                <div
                  key={row.id}
                  ref={(el) => {
                    itemRefs.current[`series-${i}`] = el;
                  }}
                  className={`rounded-lg border p-2 space-y-2 transition-all ${
                    isFocused
                      ? 'border-[#2F5BFF] bg-[#F2F5FF] ring-2 ring-[#2F5BFF]/15'
                      : 'border-[#E6ECFA] bg-white'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-5 w-5 rounded shrink-0"
                      style={{ backgroundColor: color.base }}
                    />
                    <input
                      type="text"
                      value={row.label}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          series: prev.series.map((s, idx) =>
                            idx === i ? { ...s, label: e.target.value } : s
                          ),
                        }))
                      }
                      className="flex-1 min-w-0 px-2 py-1 text-xs font-semibold rounded border border-[#DCE4FA] bg-white text-[#0B0F14]"
                    />
                    <input
                      type="number"
                      value={row.value}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          series: prev.series.map((s, idx) =>
                            idx === i ? { ...s, value: Number(e.target.value) || 0 } : s
                          ),
                        }))
                      }
                      className="w-18 px-2 py-1 text-xs font-mono font-semibold tabular-nums text-right rounded border border-[#DCE4FA] bg-white text-[#0B1A5C]"
                    />
                    <div className="flex items-center">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenSeriesColorsIdx(isRowColorsOpen ? null : i)
                        }
                        className={`relative p-1 rounded-md transition cursor-pointer ${
                          isRowColorsOpen || rowOverrideCount > 0
                            ? 'text-[#2F5BFF] bg-[#EEF2FF]'
                            : 'text-[#6E7C99] hover:text-[#0B0F14]'
                        }`}
                        title="Customize this row's label & value colors"
                      >
                        <Palette className="w-3.5 h-3.5" />
                        {rowOverrideCount > 0 && (
                          <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-[#2F5BFF]" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSeries(i, i - 1)}
                        disabled={i === 0}
                        className="p-1 text-[#6E7C99] hover:text-[#0B0F14] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({
                            ...prev,
                            series: prev.series.filter((_, idx) => idx !== i),
                          }))
                        }
                        disabled={state.series.length <= 1}
                        className="p-1 text-[#6E7C99] hover:text-[#DC2626] disabled:opacity-30 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {isRowColorsOpen && (
                    <div className="rounded-lg border border-[#2F5BFF]/35 bg-[#F7F9FF] p-2.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10.5px] font-bold text-[#0B1A5C]">
                          Row "{row.label}" Text Colors
                        </span>
                        {rowOverrideCount > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              onChange((prev) => ({
                                ...prev,
                                series: prev.series.map((s, idx) =>
                                  idx === i ? { ...s, overrides: {} } : s
                                ),
                              }))
                            }
                            className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#DC2626] hover:underline cursor-pointer"
                          >
                            <RotateCcw className="w-2.5 h-2.5" />
                            Reset
                          </button>
                        )}
                      </div>
                      <select
                        value={seriesOverrideKey}
                        onChange={(e) =>
                          setSeriesOverrideKey(e.target.value as 'labelColor' | 'valueColor')
                        }
                        aria-label="Select series text target"
                        className="w-full px-2 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-white text-[#0B0F14] focus:border-[#2F5BFF] focus:outline-none cursor-pointer"
                      >
                        <option value="labelColor">
                          Label Text{rowOverrides.labelColor ? ' • Custom' : ' (Auto)'}
                        </option>
                        <option value="valueColor">
                          Value Metric{rowOverrides.valueColor ? ' • Custom' : ' (Auto)'}
                        </option>
                      </select>

                      <PaintEditor
                        value={rowOverrides[seriesOverrideKey] ?? null}
                        fallbackHex={seriesOverrideKey === 'valueColor' ? '#0B1A5C' : '#0B0F14'}
                        compact
                        onChange={(spec) => updateRowOverride(seriesOverrideKey, spec)}
                        onReset={() => updateRowOverride(seriesOverrideKey, null)}
                        savedSwatches={state.colors.savedSwatches}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* SCHEMA C: VERSUS */}
      {meta.schema === 'versus' && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-[#0B1A5C]">
              Comparison ({state.versus.rows.length}/8 Rows)
            </h3>
            <button
              type="button"
              onClick={onAddVersusRow}
              disabled={state.versus.rows.length >= 8}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-[#0B1A5C] text-white hover:bg-[#2F5BFF] disabled:opacity-40 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Row
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#E6ECFA] bg-[#F7F9FF] p-3">
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-[#0B1A5C]">Left Side</span>
              <input
                type="text"
                value={state.versus.leftTitle}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    versus: { ...prev.versus, leftTitle: e.target.value },
                  }))
                }
                className="w-full px-2 py-1.5 text-xs font-semibold rounded border border-[#DCE4FA] bg-white"
              />
              <input
                type="text"
                value={state.versus.leftTag}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    versus: { ...prev.versus, leftTag: e.target.value },
                  }))
                }
                className="w-full px-2 py-1 text-[11px] font-mono rounded border border-[#DCE4FA] bg-white"
              />
            </div>

            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-[#0B1A5C]">Right Side</span>
              <input
                type="text"
                value={state.versus.rightTitle}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    versus: { ...prev.versus, rightTitle: e.target.value },
                  }))
                }
                className="w-full px-2 py-1.5 text-xs font-semibold rounded border border-[#DCE4FA] bg-white"
              />
              <input
                type="text"
                value={state.versus.rightTag}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    versus: { ...prev.versus, rightTag: e.target.value },
                  }))
                }
                className="w-full px-2 py-1 text-[11px] font-mono rounded border border-[#DCE4FA] bg-white"
              />
            </div>
          </div>

          <div className="space-y-2.5">
            {state.versus.rows.map((row, i) => {
              const isFocused = focusTarget?.type === 'versus-row' && focusTarget.index === i;
              return (
                <div
                  key={row.id}
                  ref={(el) => {
                    itemRefs.current[`versus-row-${i}`] = el;
                  }}
                  className={`rounded-xl border p-2.5 space-y-2 ${
                    isFocused ? 'border-[#2F5BFF] bg-[#F2F5FF]' : 'border-[#E6ECFA] bg-white'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={row.aspect}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          versus: {
                            ...prev.versus,
                            rows: prev.versus.rows.map((r, idx) =>
                              idx === i ? { ...r, aspect: e.target.value } : r
                            ),
                          },
                        }))
                      }
                      className="flex-1 px-2 py-1 text-xs font-mono font-semibold rounded border border-[#DCE4FA] bg-[#F7F9FF] text-[#0B1A5C]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          versus: {
                            ...prev.versus,
                            rows: prev.versus.rows.filter((_, idx) => idx !== i),
                          },
                        }))
                      }
                      disabled={state.versus.rows.length <= 2}
                      className="p-1 text-[#6E7C99] hover:text-[#DC2626] disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={row.leftText}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        versus: {
                          ...prev.versus,
                          rows: prev.versus.rows.map((r, idx) =>
                            idx === i ? { ...r, leftText: e.target.value } : r
                          ),
                        },
                      }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs rounded border border-[#DCE4FA] bg-white"
                  />
                  <input
                    type="text"
                    value={row.rightText}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        versus: {
                          ...prev.versus,
                          rows: prev.versus.rows.map((r, idx) =>
                            idx === i ? { ...r, rightText: e.target.value } : r
                          ),
                        },
                      }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs rounded border border-[#DCE4FA] bg-white"
                  />
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 6. Z-BOTTOM FOOTER INPUTS */}
      {state.showFooter && (
        <>
          <hr className="border-[#E6ECFA]" />
          <section className="space-y-2.5">
            <h3 className="text-xs font-bold text-[#0B1A5C]">Footer · Source & Takeaway</h3>
            <input
              ref={footerRef}
              type="text"
              value={state.sourceNote}
              onChange={(e) => onChange((prev) => ({ ...prev, sourceNote: e.target.value }))}
              placeholder="Data source or footnote..."
              className="w-full px-3 py-2 text-xs rounded-lg border border-[#DCE4FA] bg-white text-[#485673]"
            />
            <input
              type="text"
              value={state.takeaway}
              onChange={(e) => onChange((prev) => ({ ...prev, takeaway: e.target.value }))}
              placeholder="Key takeaway or bottom-right CTA..."
              className="w-full px-3 py-2 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-white text-[#0B1A5C]"
            />
          </section>
        </>
      )}
    </div>
  );
}
