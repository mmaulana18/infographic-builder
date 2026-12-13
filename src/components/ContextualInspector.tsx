import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Upload,
  RotateCcw,
  FlipHorizontal2,
  FlipVertical2,
  RotateCw,
  Trash2,
  Type,
  Shapes,
  Hash,
  GitBranch,
  BarChart3,
  Columns2,
  Tag,
  PanelBottom,
} from 'lucide-react';
import {
  ActiveFocusTarget,
  AnchorDotStyle,
  BadgeBoxConfig,
  BadgeBoxRenderStyle,
  BarSkin,
  CardBoxColorMode,
  CardBoxConfig,
  CardBoxRenderStyle,
  ConnectorStyle,
  FocusPart,
  FontWeightValue,
  InfographicState,
  ItemPaintOverrides,
  LineSkin,
  ObjectRenderStyle,
  ObjectTransform,
  PageNumberPosition,
  PaintSpec,
  ProportionSkin,
  ShapeGeometryConfig,
  TextAlign,
} from '../types/infographic';
import {
  BADGE_BOX_SHAPES,
  CARD_BOX_SHAPES,
  DEFAULT_BADGE_BOX,
  DEFAULT_SHAPE_GEOMETRY,
  DEFAULT_TRANSFORM,
  getPresetGeometryPatch,
  isPolygonShapePreset,
  SHAPE_PRESETS,
  supportsCornerRadiusPreset,
} from '../engine/shapeEngine';
import {
  MAX_RECOLORABLE_SVG_COLORS,
  parseCustomSvgFile,
  validateStrictSvgFile,
} from '../engine/customSvgParser';
import { paintSpecToCss } from '../engine/colorEngine';
import { MetricSlider } from './MetricSlider';
import { PaintEditor } from './PaintEditor';
import { IconPickerPopover } from './IconPickerPopover';
import { CardBoxShapeIcon, ShapePresetIcon } from './TemplatePanel';

interface Props {
  state: InfographicState;
  focusTarget: NonNullable<ActiveFocusTarget>;
  onSelectFocus: (next: ActiveFocusTarget) => void;
  onChange: (updater: (prev: InfographicState) => InfographicState) => void;
  onDeleteItem: (target: ActiveFocusTarget) => void;
  onNotify: (msg: string, isError?: boolean) => void;
}

const OBJECT_RENDER_STYLES: Array<{ id: ObjectRenderStyle; label: string }> = [
  { id: 'solid', label: 'Solid Fill' },
  { id: 'outline', label: 'Line (Outline)' },
  { id: 'filled-stroke', label: 'Fill + Stroke' },
];

const CARD_BOX_RENDER_STYLES: Array<{ id: CardBoxRenderStyle; label: string }> = [
  { id: 'filled-stroke', label: 'Fill + Stroke' },
  { id: 'solid', label: 'Solid Fill' },
  { id: 'outline', label: 'Line (Outline)' },
  { id: 'none', label: 'Borderless (None)' },
];

const CARD_BOX_COLOR_MODES: Array<{ id: CardBoxColorMode; label: string }> = [
  { id: 'item-tinted', label: 'Item Tinted (Auto)' },
  { id: 'item-solid', label: 'Item Solid (Auto)' },
  { id: 'neutral', label: 'Neutral Card' },
];

const BADGE_RENDER_STYLES: Array<{ id: BadgeBoxRenderStyle; label: string }> = [
  { id: 'solid', label: 'Solid Fill' },
  { id: 'outline', label: 'Line (Outline)' },
  { id: 'filled-stroke', label: 'Fill + Stroke' },
  { id: 'none', label: 'Text Only (None)' },
];

const CONNECTOR_STYLES: Array<{ id: ConnectorStyle; label: string }> = [
  { id: 'solid', label: 'Solid Line' },
  { id: 'dashed', label: 'Dashed Line' },
  { id: 'dotted', label: 'Dotted Line' },
  { id: 'curved', label: 'Curved Bezier' },
  { id: 'none', label: 'Hidden (None)' },
];

const ANCHOR_DOT_STYLES: Array<{ id: AnchorDotStyle; label: string }> = [
  { id: 'solid', label: 'Solid Fill' },
  { id: 'outline', label: 'Outline (Line)' },
  { id: 'none', label: 'Hidden (None)' },
];

const BAR_SKINS: Array<{ id: BarSkin; label: string }> = [
  { id: 'folded-ribbon', label: 'Folded Ribbon' },
  { id: 'capsule-pill', label: 'Capsule Pill' },
  { id: 'cone-peak', label: 'Cone Peak' },
  { id: 'classic-bar', label: 'Classic Bar' },
  { id: 'lollipop-pin', label: 'Lollipop Pin' },
  { id: 'segmented-stack', label: 'Segmented Stack' },
];

const LINE_SKINS: Array<{ id: LineSkin; label: string }> = [
  { id: 'smooth-wave', label: 'Smooth Wave Area' },
  { id: 'sharp-polyline', label: 'Sharp Polyline' },
  { id: 'stepped-area', label: 'Stepped Area' },
  { id: 'ribbon-band', label: 'Ribbon Band' },
];

const PROPORTION_SKINS: Array<{ id: ProportionSkin; label: string }> = [
  { id: 'donut-ring', label: 'Donut Ring KPI' },
  { id: 'waffle-10x10', label: 'Waffle Grid 10×10' },
];

function PaintRow({
  label,
  value,
  fallbackHex,
  open,
  onToggle,
  onChange,
  onReset,
  savedSwatches,
}: {
  label: string;
  value: PaintSpec | null | undefined;
  fallbackHex: string;
  open: boolean;
  onToggle: () => void;
  onChange: (spec: PaintSpec) => void;
  onReset: () => void;
  savedSwatches: string[];
}) {
  return (
    <div className="rounded-lg border border-[#E6ECFA] bg-[#F8FAFF] overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-left cursor-pointer hover:bg-[#EEF2FF]/60 transition-colors"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="h-4 w-4 rounded border border-black/15 shrink-0"
            style={{ background: paintSpecToCss(value ?? null, fallbackHex) }}
          />
          <span className="text-[11px] font-semibold text-[#0B0F14] truncate">{label}</span>
        </div>
        <span className="font-mono text-[10px] text-[#6E7C99] shrink-0">
          {!value ? 'Auto' : value.style === 'solid' ? value.color : value.style}
        </span>
      </button>
      {open && (
        <div className="p-2.5 border-t border-[#E6ECFA] bg-white">
          <PaintEditor
            value={value ?? null}
            fallbackHex={fallbackHex}
            compact
            onChange={onChange}
            onReset={onReset}
            savedSwatches={savedSwatches}
          />
        </div>
      )}
    </div>
  );
}

export function ContextualInspector({
  state,
  focusTarget,
  onSelectFocus,
  onChange,
  onDeleteItem,
  onNotify,
}: Props) {
  const [openPaintKey, setOpenPaintKey] = useState<string | null>(null);
  const shapeFileRef = useRef<HTMLInputElement | null>(null);
  const cardBoxFileRef = useRef<HTMLInputElement | null>(null);
  const badgeBoxFileRef = useRef<HTMLInputElement | null>(null);

  const savedSwatches = state.colors.savedSwatches ?? ['#0B1A5C', '#2F5BFF', '#D4F53C', '#0B0F14'];
  const t: ObjectTransform = state.transform ?? DEFAULT_TRANSFORM;
  const cardBox: CardBoxConfig = state.cardBox ?? {
    shape: 'rounded',
    renderStyle: 'filled-stroke',
    colorMode: 'item-tinted',
    strokeWidth: 1.4,
    cornerRadius: 14,
    textAlign: 'left',
    paddingX: 14,
    paddingY: 13,
    textOffsetY: 0,
    autoCollapseBadgeGap: true,
    customShape: null,
  };
  const badgeBox: BadgeBoxConfig = state.markers.badgeBox ?? DEFAULT_BADGE_BOX;

  const togglePaint = (key: string) =>
    setOpenPaintKey((prev) => (prev === key ? null : key));

  const shapeGeom: ShapeGeometryConfig = {
    ...DEFAULT_SHAPE_GEOMETRY,
    ...(state.shapeGeometry ?? {}),
  };

  const updateShapeGeometry = (patch: Partial<ShapeGeometryConfig>) => {
    onChange((prev) => ({
      ...prev,
      shapeGeometry: {
        ...DEFAULT_SHAPE_GEOMETRY,
        ...(prev.shapeGeometry ?? {}),
        ...patch,
      },
    }));
  };

  const updateTransform = (patch: Partial<ObjectTransform>) => {
    onChange((prev) => ({
      ...prev,
      transform: { ...(prev.transform ?? DEFAULT_TRANSFORM), ...patch },
    }));
  };

  const updateCardBox = (patch: Partial<CardBoxConfig>) => {
    onChange((prev) => ({
      ...prev,
      cardBox: { ...(prev.cardBox ?? cardBox), ...patch },
    }));
  };

  const updateBadgeBox = (patch: Partial<BadgeBoxConfig>) => {
    onChange((prev) => ({
      ...prev,
      markers: {
        ...prev.markers,
        badgeBox: { ...(prev.markers.badgeBox ?? DEFAULT_BADGE_BOX), ...patch },
      },
    }));
  };

  const updateElementPaint = (
    key: keyof InfographicState['colors']['elements'],
    spec: PaintSpec | null
  ) => {
    onChange((prev) => ({
      ...prev,
      colors: {
        ...prev.colors,
        elements: { ...prev.colors.elements, [key]: spec },
      },
    }));
  };

  const updatePointOverride = (
    idx: number,
    key: keyof ItemPaintOverrides,
    spec: PaintSpec | null
  ) => {
    onChange((prev) => ({
      ...prev,
      points: prev.points.map((pt, i) =>
        i === idx
          ? {
              ...pt,
              overrides: { ...(pt.overrides ?? {}), [key]: spec },
            }
          : pt
      ),
    }));
  };

  const handleUploadSvg = async (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: 'shape' | 'card' | 'badge'
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      validateStrictSvgFile(file);
      const text = await file.text();
      const parsed = parseCustomSvgFile(text, file.name);
      if (kind === 'shape') {
        onChange((prev) => ({ ...prev, shapePreset: 'custom', customShape: parsed }));
      } else if (kind === 'card') {
        updateCardBox({ shape: 'custom', customShape: parsed });
      } else {
        updateBadgeBox({ shape: 'custom', customShape: parsed });
      }
      if (!parsed.isRecolorable) {
        onNotify(
          `Complex SVG detected (${parsed.colorCount} colors, max ${MAX_RECOLORABLE_SVG_COLORS}). Original colors preserved.`,
          true
        );
      } else {
        onNotify(`Custom SVG "${parsed.name}" applied`);
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to load SVG file.', true);
    }
  };

  // Determine contextual header metadata
  let headerTitle = 'Selected Object';
  let headerSub = 'Editing active canvas element';
  let HeaderIcon = Shapes;
  let canDelete = false;

  const activePointPart: FocusPart =
    focusTarget.type === 'point' ? (focusTarget.part ?? 'textbox') : 'textbox';

  if (focusTarget.type === 'header') {
    headerTitle = 'Title & Header';
    headerSub = 'Headline, subtitle, typography & header line';
    HeaderIcon = Type;
  } else if (focusTarget.type === 'badge') {
    headerTitle = 'Context Badge';
    headerSub = 'Top-right tag pill & colors';
    HeaderIcon = Tag;
  } else if (focusTarget.type === 'footer') {
    headerTitle = 'Footer & Takeaway';
    headerSub = 'Source note, CTA, page number & divider';
    HeaderIcon = PanelBottom;
  } else if (focusTarget.type === 'point') {
    const num = String(focusTarget.index + 1).padStart(2, '0');
    canDelete = state.points.length > 1;
    if (activePointPart === 'shape') {
      headerTitle = `Icon Shape · ${num}`;
      headerSub = 'Geometry, stretch size, rotation & icon';
      HeaderIcon = Shapes;
    } else if (activePointPart === 'badge') {
      headerTitle = `Number Badge · ${num}`;
      headerSub = 'Badge shape, style, size & colors';
      HeaderIcon = Hash;
    } else if (activePointPart === 'connector') {
      headerTitle = `Connector · ${num}`;
      headerSub = 'Leader line, anchor dot & drag sync';
      HeaderIcon = GitBranch;
    } else {
      headerTitle = `Text Box · ${num}`;
      headerSub = 'Content, card shape, alignment & spacing';
      HeaderIcon = Type;
    }
  } else if (focusTarget.type === 'series') {
    headerTitle = `Data Series · #${focusTarget.index + 1}`;
    headerSub = 'Data value, chart skin & bar/point colors';
    HeaderIcon = BarChart3;
    canDelete = state.series.length > 1;
  } else if (focusTarget.type === 'versus-header') {
    headerTitle = focusTarget.side === 'left' ? 'Left Column Header' : 'Right Column Header';
    headerSub = 'Comparison column title, tag & badge';
    HeaderIcon = Columns2;
  } else if (focusTarget.type === 'versus-row') {
    headerTitle = `Comparison Row · #${focusTarget.index + 1}`;
    headerSub = 'Criteria label & side-by-side arguments';
    HeaderIcon = Columns2;
    canDelete = state.versus.rows.length > 2;
  }

  return (
    <div className="space-y-4 pb-8">
      {/* Contextual Selection Banner */}
      <div className="rounded-xl border border-[#2F5BFF]/30 bg-[#EEF2FF]/80 p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onSelectFocus(null)}
            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2F5BFF] hover:text-[#0B1A5C] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            All Controls
          </button>
          {canDelete && (
            <button
              type="button"
              onClick={() => onDeleteItem(focusTarget)}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-bold text-[#DC2626] hover:bg-red-50 transition-colors cursor-pointer"
              title="Delete selected item"
            >
              <Trash2 className="w-3 h-3" />
              Delete
            </button>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-[#0B1A5C] text-white flex items-center justify-center shrink-0">
            <HeaderIcon className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs font-extrabold text-[#0B1A5C] truncate">{headerTitle}</h3>
            <p className="text-[10.5px] text-[#485673] truncate">{headerSub}</p>
          </div>
        </div>

        {/* Sub-part switcher when any Point is selected */}
        {focusTarget.type === 'point' && (
          <div className="grid grid-cols-4 gap-1 pt-1">
            {(
              [
                { id: 'textbox', label: 'Text Box' },
                { id: 'shape', label: 'Shape' },
                { id: 'badge', label: 'Number' },
                { id: 'connector', label: 'Line' },
              ] as const
            ).map((tab) => {
              const active = activePointPart === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() =>
                    onSelectFocus({
                      type: 'point',
                      index: focusTarget.index,
                      part: tab.id,
                    })
                  }
                  className={`py-1.5 rounded-lg text-[10.5px] font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#2F5BFF] text-white shadow-xs'
                      : 'bg-white/85 text-[#485673] hover:text-[#0B1A5C] hover:bg-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* ── HEADER CONTEXT ── */}
      {focusTarget.type === 'header' && (
        <div className="space-y-3.5">
          <section className="rounded-xl border border-[#DCE4FA] bg-white p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#0B1A5C]">Header Copy</span>
              <label className="flex items-center gap-1.5 text-[11px] font-semibold text-[#485673] cursor-pointer">
                <input
                  type="checkbox"
                  checked={state.showHeader}
                  onChange={(e) => onChange((prev) => ({ ...prev, showHeader: e.target.checked }))}
                  className="accent-[#2F5BFF]"
                />
                Visible
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-[#485673]">Main Title</span>
              <input
                type="text"
                value={state.title}
                onChange={(e) => onChange((prev) => ({ ...prev, title: e.target.value }))}
                className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-[#F8FAFF] focus:border-[#2F5BFF] focus:bg-white focus:outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-[#485673]">Subtitle</span>
              <textarea
                rows={2}
                value={state.subtitle}
                onChange={(e) => onChange((prev) => ({ ...prev, subtitle: e.target.value }))}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE4FA] bg-[#F8FAFF] focus:border-[#2F5BFF] focus:bg-white focus:outline-none resize-none"
              />
            </label>
          </section>

          <section className="rounded-xl border border-[#DCE4FA] bg-white p-3.5 space-y-3">
            <span className="block text-xs font-bold text-[#0B1A5C]">Header Typography</span>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'left' as TextAlign, label: 'Left', icon: AlignLeft },
                  { id: 'center' as TextAlign, label: 'Center', icon: AlignCenter },
                  { id: 'right' as TextAlign, label: 'Right', icon: AlignRight },
                ] as const
              ).map((al) => {
                const Icon = al.icon;
                const active = state.typography.titleAlign === al.id;
                return (
                  <button
                    key={al.id}
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        typography: { ...prev.typography, titleAlign: al.id },
                      }))
                    }
                    className={`flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#2F5BFF] text-white border-[#2F5BFF]'
                        : 'bg-[#F8FAFF] text-[#485673] border-[#DCE4FA] hover:border-[#2F5BFF]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {al.label}
                  </button>
                );
              })}
            </div>

            <MetricSlider
              label="Title Size"
              value={state.typography.titleSize}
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
              value={state.typography.subtitleSize}
              min={11}
              max={22}
              step={0.5}
              decimals={1}
              unit="px"
              compact
              onChange={(subtitleSize) =>
                onChange((prev) => ({ ...prev, typography: { ...prev.typography, subtitleSize } }))
              }
            />
            <MetricSlider
              label="Title–Subtitle Gap"
              value={state.typography.titleSubtitleGap}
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
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-[#485673]">Title Weight</span>
              <select
                value={state.typography.titleWeight}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    typography: {
                      ...prev.typography,
                      titleWeight: Number(e.target.value) as FontWeightValue,
                    },
                  }))
                }
                className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-[#F8FAFF]"
              >
                {[400, 500, 600, 700, 800, 900].map((w) => (
                  <option key={w} value={w}>
                    Weight {w}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center justify-between text-[11px] font-semibold text-[#485673] pt-1 border-t border-[#EEF2FF] cursor-pointer">
              <span>Show Header Divider Line</span>
              <input
                type="checkbox"
                checked={state.dividers.showHeaderLine}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    dividers: { ...prev.dividers, showHeaderLine: e.target.checked },
                  }))
                }
                className="accent-[#2F5BFF]"
              />
            </label>

            <div className="space-y-2 pt-1">
              <PaintRow
                label="Title Color"
                value={state.colors.elements.titleColor}
                fallbackHex="#0B1A5C"
                open={openPaintKey === 'hdr-title'}
                onToggle={() => togglePaint('hdr-title')}
                onChange={(spec) => updateElementPaint('titleColor', spec)}
                onReset={() => updateElementPaint('titleColor', null)}
                savedSwatches={savedSwatches}
              />
              <PaintRow
                label="Subtitle Color"
                value={state.colors.elements.subtitleColor}
                fallbackHex="#5B6987"
                open={openPaintKey === 'hdr-sub'}
                onToggle={() => togglePaint('hdr-sub')}
                onChange={(spec) => updateElementPaint('subtitleColor', spec)}
                onReset={() => updateElementPaint('subtitleColor', null)}
                savedSwatches={savedSwatches}
              />
            </div>
          </section>
        </div>
      )}

      {/* ── CONTEXT BADGE ── */}
      {focusTarget.type === 'badge' && (
        <section className="rounded-xl border border-[#DCE4FA] bg-white p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#0B1A5C]">Context Badge Settings</span>
            <label className="flex items-center gap-1.5 text-[11px] font-semibold text-[#485673] cursor-pointer">
              <input
                type="checkbox"
                checked={state.showContextBadge}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, showContextBadge: e.target.checked }))
                }
                className="accent-[#2F5BFF]"
              />
              Visible
            </label>
          </div>
          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-[#485673]">Badge Text</span>
            <input
              type="text"
              value={state.contextBadge}
              onChange={(e) => onChange((prev) => ({ ...prev, contextBadge: e.target.value }))}
              className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-[#F8FAFF] focus:border-[#2F5BFF] focus:bg-white focus:outline-none"
            />
          </label>
          <PaintRow
            label="Badge Fill"
            value={state.colors.elements.badgeBgColor}
            fallbackHex="#0B1A5C"
            open={openPaintKey === 'ctx-bg'}
            onToggle={() => togglePaint('ctx-bg')}
            onChange={(spec) => updateElementPaint('badgeBgColor', spec)}
            onReset={() => updateElementPaint('badgeBgColor', null)}
            savedSwatches={savedSwatches}
          />
          <PaintRow
            label="Badge Text Color"
            value={state.colors.elements.numberColor}
            fallbackHex="#FFFFFF"
            open={openPaintKey === 'ctx-txt'}
            onToggle={() => togglePaint('ctx-txt')}
            onChange={(spec) => updateElementPaint('numberColor', spec)}
            onReset={() => updateElementPaint('numberColor', null)}
            savedSwatches={savedSwatches}
          />
        </section>
      )}

      {/* ── FOOTER CONTEXT ── */}
      {focusTarget.type === 'footer' && (
        <section className="rounded-xl border border-[#DCE4FA] bg-white p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#0B1A5C]">Footer & Page Number</span>
            <label className="flex items-center gap-1.5 text-[11px] font-semibold text-[#485673] cursor-pointer">
              <input
                type="checkbox"
                checked={state.showFooter}
                onChange={(e) => onChange((prev) => ({ ...prev, showFooter: e.target.checked }))}
                className="accent-[#2F5BFF]"
              />
              Visible
            </label>
          </div>
          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-[#485673]">Source Note</span>
            <input
              type="text"
              value={state.sourceNote}
              onChange={(e) => onChange((prev) => ({ ...prev, sourceNote: e.target.value }))}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE4FA] bg-[#F8FAFF]"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-[#485673]">Key Takeaway / CTA</span>
            <input
              type="text"
              value={state.takeaway}
              onChange={(e) => onChange((prev) => ({ ...prev, takeaway: e.target.value }))}
              className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-[#F8FAFF]"
            />
          </label>
          <label className="flex items-center justify-between text-[11px] font-semibold text-[#485673] cursor-pointer">
            <span>Show Footer Divider Line</span>
            <input
              type="checkbox"
              checked={state.dividers.showFooterLine}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  dividers: { ...prev.dividers, showFooterLine: e.target.checked },
                }))
              }
              className="accent-[#2F5BFF]"
            />
          </label>
          <div className="pt-2 border-t border-[#EEF2FF] space-y-2">
            <label className="flex items-center justify-between text-[11px] font-semibold text-[#485673] cursor-pointer">
              <span>Show Page Number</span>
              <input
                type="checkbox"
                checked={state.pageNumber.show}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    pageNumber: { ...prev.pageNumber, show: e.target.checked },
                  }))
                }
                className="accent-[#2F5BFF]"
              />
            </label>
            {state.pageNumber.show && (
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={state.pageNumber.text}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      pageNumber: { ...prev.pageNumber, text: e.target.value },
                    }))
                  }
                  placeholder="01 / 05"
                  className="px-2 py-1 text-xs font-mono rounded-lg border border-[#DCE4FA] bg-[#F8FAFF]"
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
                  className="px-2 py-1 text-xs rounded-lg border border-[#DCE4FA] bg-[#F8FAFF]"
                >
                  <option value="bottom-right">Bottom Right</option>
                  <option value="bottom-center">Bottom Center</option>
                  <option value="bottom-left">Bottom Left</option>
                  <option value="top-right">Top Right</option>
                </select>
              </div>
            )}
          </div>
          <PaintRow
            label="Footer Text Color"
            value={state.colors.elements.footerColor}
            fallbackHex="#6E7C99"
            open={openPaintKey === 'ftr-col'}
            onToggle={() => togglePaint('ftr-col')}
            onChange={(spec) => updateElementPaint('footerColor', spec)}
            onReset={() => updateElementPaint('footerColor', null)}
            savedSwatches={savedSwatches}
          />
        </section>
      )}

      {/* ── POINT → TEXT BOX CONTEXT ── */}
      {focusTarget.type === 'point' &&
        activePointPart === 'textbox' &&
        state.points[focusTarget.index] && (() => {
          const idx = focusTarget.index;
          const pt = state.points[idx];
          return (
            <div className="space-y-3.5">
              {/* Item Copy */}
              <section className="rounded-xl border border-[#DCE4FA] bg-white p-3.5 space-y-2.5">
                <span className="block text-xs font-bold text-[#0B1A5C]">
                  Text Box Content ({String(idx + 1).padStart(2, '0')})
                </span>
                <label className="block space-y-1">
                  <span className="text-[11px] font-medium text-[#485673]">Heading</span>
                  <input
                    type="text"
                    value={pt.title}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        points: prev.points.map((p, i) =>
                          i === idx ? { ...p, title: e.target.value } : p
                        ),
                      }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-[#F8FAFF] focus:border-[#2F5BFF] focus:bg-white focus:outline-none"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] font-medium text-[#485673]">Description</span>
                  <textarea
                    rows={3}
                    value={pt.desc}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        points: prev.points.map((p, i) =>
                          i === idx ? { ...p, desc: e.target.value } : p
                        ),
                      }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE4FA] bg-[#F8FAFF] focus:border-[#2F5BFF] focus:bg-white focus:outline-none resize-none"
                  />
                </label>
              </section>

              {/* Text Box Frame & Alignment */}
              <section className="rounded-xl border border-[#DCE4FA] bg-white p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0B1A5C]">Text Box Shape & Style</span>
                  <input
                    ref={cardBoxFileRef}
                    type="file"
                    accept=".svg,image/svg+xml"
                    onChange={(e) => handleUploadSvg(e, 'card')}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => cardBoxFileRef.current?.click()}
                    className="inline-flex items-center gap-1 px-2 py-1 text-[10.5px] font-bold rounded-lg bg-[#0B1A5C] text-white hover:bg-[#2F5BFF] transition-colors cursor-pointer"
                  >
                    <Upload className="w-3 h-3" />
                    SVG
                  </button>
                </div>

                <div className="grid grid-cols-4 gap-1.5">
                  {CARD_BOX_SHAPES.map((shape) => {
                    const active = cardBox.shape === shape.id;
                    return (
                      <button
                        key={shape.id}
                        type="button"
                        onClick={() => updateCardBox({ shape: shape.id })}
                        className={`flex flex-col items-center gap-1 p-1.5 rounded-lg border text-center transition-all cursor-pointer ${
                          active
                            ? 'border-[#2F5BFF] bg-[#EEF2FF]/70 ring-1 ring-[#2F5BFF]/30'
                            : 'border-[#E6ECFA] bg-[#F8FAFF] hover:border-[#B8C6E8] hover:bg-white'
                        }`}
                        title={shape.desc}
                      >
                        <CardBoxShapeIcon id={shape.id} active={active} />
                        <span className="text-[9px] font-semibold text-[#0B0F14] leading-tight truncate max-w-full">
                          {shape.label}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="block text-[10.5px] font-medium text-[#485673]">Box Mode</span>
                    <select
                      value={cardBox.renderStyle}
                      onChange={(e) =>
                        updateCardBox({ renderStyle: e.target.value as CardBoxRenderStyle })
                      }
                      className="w-full px-2 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-[#F8FAFF]"
                    >
                      {CARD_BOX_RENDER_STYLES.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="block text-[10.5px] font-medium text-[#485673]">Color Mode</span>
                    <select
                      value={cardBox.colorMode}
                      onChange={(e) =>
                        updateCardBox({ colorMode: e.target.value as CardBoxColorMode })
                      }
                      className="w-full px-2 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-[#F8FAFF]"
                    >
                      {CARD_BOX_COLOR_MODES.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {/* Text Alignment */}
                <div className="space-y-1">
                  <span className="block text-[10.5px] font-medium text-[#485673]">
                    Text Alignment
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'left' as TextAlign, label: 'Left', icon: AlignLeft },
                        { id: 'center' as TextAlign, label: 'Center', icon: AlignCenter },
                        { id: 'right' as TextAlign, label: 'Right', icon: AlignRight },
                      ] as const
                    ).map((al) => {
                      const Icon = al.icon;
                      const active = cardBox.textAlign === al.id;
                      return (
                        <button
                          key={al.id}
                          type="button"
                          onClick={() => updateCardBox({ textAlign: al.id })}
                          className={`flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#2F5BFF] text-white border-[#2F5BFF]'
                              : 'bg-[#F8FAFF] text-[#485673] border-[#DCE4FA] hover:border-[#2F5BFF]'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          {al.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <MetricSlider
                    label="Padding X"
                    value={cardBox.paddingX ?? 14}
                    min={6}
                    max={28}
                    step={1}
                    unit="px"
                    compact
                    onChange={(paddingX) => updateCardBox({ paddingX })}
                  />
                  <MetricSlider
                    label="Padding Y"
                    value={cardBox.paddingY ?? 13}
                    min={6}
                    max={28}
                    step={1}
                    unit="px"
                    compact
                    onChange={(paddingY) => updateCardBox({ paddingY })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <MetricSlider
                    label="Text Shift Y"
                    value={cardBox.textOffsetY ?? 0}
                    min={-20}
                    max={24}
                    step={1}
                    unit="px"
                    compact
                    onChange={(textOffsetY) => updateCardBox({ textOffsetY })}
                  />
                  <MetricSlider
                    label="Body Size"
                    value={state.typography.bodySize}
                    min={10}
                    max={18}
                    step={0.5}
                    decimals={1}
                    unit="px"
                    compact
                    onChange={(bodySize) =>
                      onChange((prev) => ({
                        ...prev,
                        typography: { ...prev.typography, bodySize },
                      }))
                    }
                  />
                </div>

                <label className="flex items-center justify-between text-[11px] text-[#485673] cursor-pointer">
                  <span>Auto-fit space when badge moves</span>
                  <input
                    type="checkbox"
                    checked={cardBox.autoCollapseBadgeGap !== false}
                    onChange={(e) => updateCardBox({ autoCollapseBadgeGap: e.target.checked })}
                    className="accent-[#2F5BFF]"
                  />
                </label>

                <label className="flex items-center justify-between text-[11px] font-semibold text-[#0B1A5C] pt-1 border-t border-[#EEF2FF] cursor-pointer">
                  <span>Show Shape–Box Connector Line</span>
                  <input
                    type="checkbox"
                    checked={state.connector.showConnectorLine !== false}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        connector: { ...prev.connector, showConnectorLine: e.target.checked },
                      }))
                    }
                    className="accent-[#2F5BFF]"
                  />
                </label>
              </section>

              {/* Per-Item Text Box Paints */}
              <section className="rounded-xl border border-[#DCE4FA] bg-white p-3.5 space-y-2">
                <span className="block text-xs font-bold text-[#0B1A5C]">
                  Item {String(idx + 1).padStart(2, '0')} Colors
                </span>
                <PaintRow
                  label="Box Fill"
                  value={pt.overrides?.cardFillColor}
                  fallbackHex="#F8FAFF"
                  open={openPaintKey === 'pt-cfill'}
                  onToggle={() => togglePaint('pt-cfill')}
                  onChange={(spec) => updatePointOverride(idx, 'cardFillColor', spec)}
                  onReset={() => updatePointOverride(idx, 'cardFillColor', null)}
                  savedSwatches={savedSwatches}
                />
                <PaintRow
                  label="Box Border"
                  value={pt.overrides?.cardStrokeColor}
                  fallbackHex="#2F5BFF"
                  open={openPaintKey === 'pt-cstroke'}
                  onToggle={() => togglePaint('pt-cstroke')}
                  onChange={(spec) => updatePointOverride(idx, 'cardStrokeColor', spec)}
                  onReset={() => updatePointOverride(idx, 'cardStrokeColor', null)}
                  savedSwatches={savedSwatches}
                />
                <PaintRow
                  label="Heading Color"
                  value={pt.overrides?.titleColor}
                  fallbackHex="#0B1A5C"
                  open={openPaintKey === 'pt-title'}
                  onToggle={() => togglePaint('pt-title')}
                  onChange={(spec) => updatePointOverride(idx, 'titleColor', spec)}
                  onReset={() => updatePointOverride(idx, 'titleColor', null)}
                  savedSwatches={savedSwatches}
                />
                <PaintRow
                  label="Description Color"
                  value={pt.overrides?.bodyColor}
                  fallbackHex="#485673"
                  open={openPaintKey === 'pt-body'}
                  onToggle={() => togglePaint('pt-body')}
                  onChange={(spec) => updatePointOverride(idx, 'bodyColor', spec)}
                  onReset={() => updatePointOverride(idx, 'bodyColor', null)}
                  savedSwatches={savedSwatches}
                />
              </section>
            </div>
          );
        })()}

      {/* ── POINT → SHAPE & ICON CONTEXT ── */}
      {focusTarget.type === 'point' &&
        activePointPart === 'shape' &&
        state.points[focusTarget.index] && (() => {
          const idx = focusTarget.index;
          const pt = state.points[idx];
          const wScale = state.markers.nodeWidthScale ?? 1;
          const hScale = state.markers.nodeHeightScale ?? 1;
          return (
            <div className="space-y-3.5">
              {/* Geometric Shape Library */}
              <section className="rounded-xl border border-[#DCE4FA] bg-white p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0B1A5C]">Geometric Shape Library</span>
                  <input
                    ref={shapeFileRef}
                    type="file"
                    accept=".svg,image/svg+xml"
                    onChange={(e) => handleUploadSvg(e, 'shape')}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => shapeFileRef.current?.click()}
                    className="inline-flex items-center gap-1 px-2 py-1 text-[10.5px] font-bold rounded-lg bg-[#0B1A5C] text-white hover:bg-[#2F5BFF] transition-colors cursor-pointer"
                  >
                    <Upload className="w-3 h-3" />
                    Upload SVG
                  </button>
                </div>

                <div className="grid grid-cols-4 gap-1.5">
                  {SHAPE_PRESETS.map((preset) => {
                    const active = state.shapePreset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({
                            ...prev,
                            shapePreset: preset.id,
                            shapeGeometry: getPresetGeometryPatch(preset.id, prev.shapeGeometry),
                          }))
                        }
                        className={`flex flex-col items-center gap-1 px-1 py-1.5 rounded-lg border text-center transition-all cursor-pointer ${
                          active
                            ? 'border-[#2F5BFF] bg-[#EEF2FF]/70 ring-1 ring-[#2F5BFF]/30'
                            : 'border-[#E6ECFA] bg-[#F8FAFF] hover:border-[#B8C6E8] hover:bg-white'
                        }`}
                        title={preset.desc}
                      >
                        <ShapePresetIcon id={preset.id} active={active} />
                        <span className="text-[9px] font-semibold text-[#0B0F14] leading-tight truncate max-w-full">
                          {preset.label}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {(supportsCornerRadiusPreset(state.shapePreset) || state.template === 'timeline') && (
                  <div className="pt-2.5 border-t border-[#EEF2FF] space-y-2.5">
                    {supportsCornerRadiusPreset(state.shapePreset) && (
                      <MetricSlider
                        label="Corner Radius"
                        value={shapeGeom.cornerRadius}
                        min={0}
                        max={100}
                        step={1}
                        unit="%"
                        compact
                        onChange={(cornerRadius) => updateShapeGeometry({ cornerRadius })}
                      />
                    )}
                    {isPolygonShapePreset(state.shapePreset) && (
                      <MetricSlider
                        label="Polygon Sides"
                        value={shapeGeom.polygonSides}
                        min={3}
                        max={16}
                        step={1}
                        unit=""
                        compact
                        onChange={(polygonSides) => updateShapeGeometry({ polygonSides })}
                      />
                    )}
                    {state.shapePreset === 'star' && (
                      <div className="grid grid-cols-2 gap-2.5">
                        <MetricSlider
                          label="Star Points"
                          value={shapeGeom.starPoints}
                          min={3}
                          max={16}
                          step={1}
                          unit=""
                          compact
                          onChange={(starPoints) => updateShapeGeometry({ starPoints })}
                        />
                        <MetricSlider
                          label="Inner Depth"
                          value={Math.round(shapeGeom.starInnerRatio * 100)}
                          min={20}
                          max={85}
                          step={1}
                          unit="%"
                          compact
                          onChange={(pct) => updateShapeGeometry({ starInnerRatio: pct / 100 })}
                        />
                      </div>
                    )}
                    {state.template === 'timeline' && (
                      <label className="flex items-center justify-between text-[11px] font-medium text-[#485673] cursor-pointer">
                        <span>Auto-Flip Return Row (Z-Flow)</span>
                        <input
                          type="checkbox"
                          checked={shapeGeom.autoFlipReturnRow !== false}
                          onChange={(e) =>
                            updateShapeGeometry({ autoFlipReturnRow: e.target.checked })
                          }
                          className="accent-[#2F5BFF]"
                        />
                      </label>
                    )}
                  </div>
                )}
              </section>

              {/* Direct Stretch / Proportions & Orientation */}
              <section className="rounded-xl border border-[#DCE4FA] bg-white p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="block text-xs font-bold text-[#0B1A5C]">
                      Stretch & Orientation
                    </span>
                    <span className="block text-[10px] text-[#6E7C99]">
                      Drag blue handles on canvas or slide below
                    </span>
                  </div>
                  {(wScale !== 1 || hScale !== 1) && (
                    <button
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          markers: {
                            ...prev.markers,
                            nodeWidthScale: 1,
                            nodeHeightScale: 1,
                          },
                        }))
                      }
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10.5px] font-semibold border border-[#DCE4FA] text-[#485673] hover:border-[#2F5BFF] cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      1:1
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <MetricSlider
                    label="Width Stretch"
                    value={wScale}
                    min={0.55}
                    max={2.4}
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
                    label="Height Stretch"
                    value={hScale}
                    min={0.55}
                    max={2.4}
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

                <div className="grid grid-cols-4 gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateTransform({ unitFlipH: !t.unitFlipH })}
                    className={`flex items-center justify-center gap-1 py-1.5 rounded-lg text-[10.5px] font-bold border cursor-pointer ${
                      t.unitFlipH
                        ? 'bg-[#2F5BFF] text-white border-[#2F5BFF]'
                        : 'bg-[#F8FAFF] text-[#0B1A5C] border-[#DCE4FA]'
                    }`}
                  >
                    <FlipHorizontal2 className="w-3 h-3" />
                    Flip H
                  </button>
                  <button
                    type="button"
                    onClick={() => updateTransform({ unitFlipV: !t.unitFlipV })}
                    className={`flex items-center justify-center gap-1 py-1.5 rounded-lg text-[10.5px] font-bold border cursor-pointer ${
                      t.unitFlipV
                        ? 'bg-[#2F5BFF] text-white border-[#2F5BFF]'
                        : 'bg-[#F8FAFF] text-[#0B1A5C] border-[#DCE4FA]'
                    }`}
                  >
                    <FlipVertical2 className="w-3 h-3" />
                    Flip V
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateTransform({ unitRotate: ((t.unitRotate - 45 + 540) % 360) - 180 })
                    }
                    className="py-1.5 rounded-lg text-[10.5px] font-mono font-bold border border-[#DCE4FA] bg-[#F8FAFF] text-[#0B1A5C] cursor-pointer"
                  >
                    -45°
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateTransform({ unitRotate: ((t.unitRotate + 45 + 540) % 360) - 180 })
                    }
                    className="flex items-center justify-center gap-0.5 py-1.5 rounded-lg text-[10.5px] font-mono font-bold border border-[#DCE4FA] bg-[#F8FAFF] text-[#0B1A5C] cursor-pointer"
                  >
                    <RotateCw className="w-3 h-3" />
                    +45°
                  </button>
                </div>

                <label className="block space-y-1">
                  <span className="text-[10.5px] font-medium text-[#485673]">Shape Render Style</span>
                  <select
                    value={state.objectStyle.renderStyle}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        objectStyle: {
                          ...prev.objectStyle,
                          renderStyle: e.target.value as ObjectRenderStyle,
                        },
                      }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-[#F8FAFF]"
                  >
                    {OBJECT_RENDER_STYLES.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>

                {state.objectStyle.renderStyle !== 'solid' && (
                  <MetricSlider
                    label="Stroke Width"
                    value={state.objectStyle.strokeWidth}
                    min={1}
                    max={8}
                    step={0.5}
                    decimals={1}
                    unit="px"
                    compact
                    onChange={(strokeWidth) =>
                      onChange((prev) => ({
                        ...prev,
                        objectStyle: { ...prev.objectStyle, strokeWidth },
                      }))
                    }
                  />
                )}
              </section>

              {/* Icon Selection & Alignment inside Shape */}
              <section className="rounded-xl border border-[#DCE4FA] bg-white p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#0B1A5C]">Icon Settings</span>
                  <label className="flex items-center gap-1.5 text-[11px] font-semibold text-[#485673] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={state.markers.showIcon}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          markers: { ...prev.markers, showIcon: e.target.checked },
                        }))
                      }
                      className="accent-[#2F5BFF]"
                    />
                    Show Icon
                  </label>
                </div>

                {state.markers.showIcon && (
                  <>
                    <IconPickerPopover
                      selectedIcon={pt.icon}
                      customIcon={pt.customIcon}
                      uploadedIcons={state.uploadedIcons}
                      strokeWidth={state.markers.iconStrokeWidth}
                      onSelectIcon={(icon) =>
                        onChange((prev) => ({
                          ...prev,
                          points: prev.points.map((p, i) =>
                            i === idx ? { ...p, icon, customIcon: null } : p
                          ),
                        }))
                      }
                      onUploadCustomIcon={(customIcon) =>
                        onChange((prev) => ({
                          ...prev,
                          uploadedIcons: [
                            customIcon,
                            ...(prev.uploadedIcons ?? []).filter(
                              (u) => u.name !== customIcon.name
                            ),
                          ],
                          points: prev.points.map((p, i) =>
                            i === idx ? { ...p, customIcon } : p
                          ),
                        }))
                      }
                      onSelectUploadedIcon={(customIcon) =>
                        onChange((prev) => ({
                          ...prev,
                          points: prev.points.map((p, i) =>
                            i === idx ? { ...p, customIcon } : p
                          ),
                        }))
                      }
                      onUpdateCustomIconColor={(srcHex, nextHex) =>
                        onChange((prev) => ({
                          ...prev,
                          points: prev.points.map((p, i) =>
                            i === idx && p.customIcon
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
                          points: prev.points.map((p, i) =>
                            i === idx ? { ...p, customIcon: null } : p
                          ),
                        }))
                      }
                      onError={(msg) => onNotify(msg, true)}
                      onWarn={(msg) => onNotify(msg, true)}
                    />

                    <div className="grid grid-cols-2 gap-2.5">
                      <MetricSlider
                        label="Icon Size"
                        value={state.markers.iconSize}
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
                        label="Icon Stroke"
                        value={state.markers.iconStrokeWidth}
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
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <MetricSlider
                        label="Icon Offset X"
                        value={state.markers.iconOffsetX ?? 0}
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
                        label="Icon Offset Y"
                        value={state.markers.iconOffsetY ?? 0}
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

                    <PaintRow
                      label={`Item ${String(idx + 1).padStart(2, '0')} Icon Color`}
                      value={pt.overrides?.iconColor}
                      fallbackHex="#FFFFFF"
                      open={openPaintKey === 'pt-icon'}
                      onToggle={() => togglePaint('pt-icon')}
                      onChange={(spec) => updatePointOverride(idx, 'iconColor', spec)}
                      onReset={() => updatePointOverride(idx, 'iconColor', null)}
                      savedSwatches={savedSwatches}
                    />
                  </>
                )}
              </section>
            </div>
          );
        })()}

      {/* ── POINT → NUMBER BADGE CONTEXT ── */}
      {focusTarget.type === 'point' &&
        activePointPart === 'badge' &&
        state.points[focusTarget.index] && (() => {
          const idx = focusTarget.index;
          const pt = state.points[idx];
          return (
            <section className="rounded-xl border border-[#DCE4FA] bg-white p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#0B1A5C]">Number Badge Settings</span>
                <label className="flex items-center gap-1.5 text-[11px] font-semibold text-[#485673] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={state.markers.showNumber}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        markers: { ...prev.markers, showNumber: e.target.checked },
                      }))
                    }
                    className="accent-[#2F5BFF]"
                  />
                  Visible
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-[#485673]">
                  Item {String(idx + 1).padStart(2, '0')} Label
                </span>
                <input
                  type="text"
                  maxLength={6}
                  value={pt.badge}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      points: prev.points.map((p, i) =>
                        i === idx ? { ...p, badge: e.target.value } : p
                      ),
                    }))
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono font-bold rounded-lg border border-[#DCE4FA] bg-[#F8FAFF]"
                />
              </label>

              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#0B1A5C]">Badge Shape</span>
                <input
                  ref={badgeBoxFileRef}
                  type="file"
                  accept=".svg,image/svg+xml"
                  onChange={(e) => handleUploadSvg(e, 'badge')}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => badgeBoxFileRef.current?.click()}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[10.5px] font-bold rounded-lg bg-[#0B1A5C] text-white hover:bg-[#2F5BFF] cursor-pointer"
                >
                  <Upload className="w-3 h-3" />
                  Upload SVG
                </button>
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {BADGE_BOX_SHAPES.map((bs) => {
                  const active = badgeBox.shape === bs.id;
                  return (
                    <button
                      key={bs.id}
                      type="button"
                      onClick={() => updateBadgeBox({ shape: bs.id })}
                      className={`py-2 px-1 rounded-lg border text-[9.5px] font-semibold transition-all cursor-pointer truncate ${
                        active
                          ? 'border-[#2F5BFF] bg-[#EEF2FF] text-[#0B1A5C] ring-1 ring-[#2F5BFF]/30'
                          : 'border-[#E6ECFA] bg-[#F8FAFF] text-[#485673] hover:bg-white'
                      }`}
                      title={bs.desc}
                    >
                      {bs.label}
                    </button>
                  );
                })}
              </div>

              <label className="block space-y-1">
                <span className="text-[10.5px] font-medium text-[#485673]">Background Style</span>
                <select
                  value={badgeBox.renderStyle}
                  onChange={(e) =>
                    updateBadgeBox({ renderStyle: e.target.value as BadgeBoxRenderStyle })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-[#F8FAFF]"
                >
                  {BADGE_RENDER_STYLES.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                <MetricSlider
                  label="Number Size"
                  value={state.markers.numberSize}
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
                <MetricSlider
                  label="Badge Scale"
                  value={badgeBox.scale}
                  min={0.75}
                  max={1.6}
                  step={0.05}
                  decimals={2}
                  unit="×"
                  compact
                  onChange={(scale) => updateBadgeBox({ scale })}
                />
              </div>

              <div className="space-y-2">
                <PaintRow
                  label="Badge Fill"
                  value={pt.overrides?.badgeBgColor ?? state.colors.elements.badgeBgColor}
                  fallbackHex="#2F5BFF"
                  open={openPaintKey === 'bdg-fill'}
                  onToggle={() => togglePaint('bdg-fill')}
                  onChange={(spec) => updatePointOverride(idx, 'badgeBgColor', spec)}
                  onReset={() => updatePointOverride(idx, 'badgeBgColor', null)}
                  savedSwatches={savedSwatches}
                />
                <PaintRow
                  label="Number Text Color"
                  value={pt.overrides?.numberColor ?? state.colors.elements.numberColor}
                  fallbackHex="#FFFFFF"
                  open={openPaintKey === 'bdg-txt'}
                  onToggle={() => togglePaint('bdg-txt')}
                  onChange={(spec) => updatePointOverride(idx, 'numberColor', spec)}
                  onReset={() => updatePointOverride(idx, 'numberColor', null)}
                  savedSwatches={savedSwatches}
                />
                {badgeBox.renderStyle !== 'solid' && badgeBox.renderStyle !== 'none' && (
                  <PaintRow
                    label="Badge Border Paint"
                    value={badgeBox.strokePaint}
                    fallbackHex="#2F5BFF"
                    open={openPaintKey === 'bdg-stroke'}
                    onToggle={() => togglePaint('bdg-stroke')}
                    onChange={(spec) => updateBadgeBox({ strokePaint: spec })}
                    onReset={() => updateBadgeBox({ strokePaint: null })}
                    savedSwatches={savedSwatches}
                  />
                )}
              </div>

              {state.markers.badgeSyncOffset &&
                (state.markers.badgeSyncOffset.du !== 0 ||
                  state.markers.badgeSyncOffset.dv !== 0) && (
                  <button
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        markers: { ...prev.markers, badgeSyncOffset: { du: 0, dv: 0 } },
                      }))
                    }
                    className="w-full py-1.5 rounded-lg border border-[#DCE4FA] text-[11px] font-semibold text-[#2F5BFF] hover:bg-[#EEF2FF] cursor-pointer"
                  >
                    Reset All Badge Positions
                  </button>
                )}
            </section>
          );
        })()}

      {/* ── POINT → CONNECTOR & ANCHOR CONTEXT ── */}
      {focusTarget.type === 'point' && activePointPart === 'connector' && (
        <section className="rounded-xl border border-[#DCE4FA] bg-white p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#0B1A5C]">Connector & Anchor</span>
            <button
              type="button"
              onClick={() => {
                onChange((prev) => ({
                  ...prev,
                  connector: { ...prev.connector, syncAnchorOffset: { du: 0, dv: 0 } },
                  points: prev.points.map((p) =>
                    p.anchorOffset ? { ...p, anchorOffset: undefined } : p
                  ),
                }));
                onNotify('All anchor positions reset');
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10.5px] font-semibold border border-[#DCE4FA] text-[#485673] hover:border-[#2F5BFF] cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="flex items-center justify-between px-2.5 py-2 rounded-lg bg-[#F8FAFF] border border-[#DCE4FA] text-[11px] font-semibold text-[#0B0F14] cursor-pointer">
              <span>Shape–Box Line</span>
              <input
                type="checkbox"
                checked={state.connector.showConnectorLine !== false}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    connector: { ...prev.connector, showConnectorLine: e.target.checked },
                  }))
                }
                className="accent-[#2F5BFF]"
              />
            </label>
            <label className="flex items-center justify-between px-2.5 py-2 rounded-lg bg-[#F8FAFF] border border-[#DCE4FA] text-[11px] font-semibold text-[#0B0F14] cursor-pointer">
              <span>Flow Rail Line</span>
              <input
                type="checkbox"
                checked={state.connector.showRailLine !== false}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    connector: { ...prev.connector, showRailLine: e.target.checked },
                  }))
                }
                className="accent-[#2F5BFF]"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-[10.5px] font-medium text-[#485673]">Anchor Drag Mode</span>
            <select
              value={state.connector.anchorSync ?? true ? 'sync' : 'single'}
              onChange={(e) => {
                const nextSync = e.target.value === 'sync';
                onChange((prev) => ({
                  ...prev,
                  connector: { ...prev.connector, anchorSync: nextSync },
                }));
              }}
              className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-[#F8FAFF]"
            >
              <option value="sync">Synced Across All Shapes</option>
              <option value="single">Independent (Single Anchor)</option>
            </select>
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="text-[10.5px] font-medium text-[#485673]">Line Style</span>
              <select
                value={state.connector.style}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    connector: { ...prev.connector, style: e.target.value as ConnectorStyle },
                  }))
                }
                className="w-full px-2 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-[#F8FAFF]"
              >
                {CONNECTOR_STYLES.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[10.5px] font-medium text-[#485673]">Anchor Dot</span>
              <select
                value={state.connector.dotStyle}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    connector: { ...prev.connector, dotStyle: e.target.value as AnchorDotStyle },
                  }))
                }
                className="w-full px-2 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-[#F8FAFF]"
              >
                {ANCHOR_DOT_STYLES.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <MetricSlider
            label="Line Thickness"
            value={state.connector.width}
            min={1}
            max={4}
            step={0.2}
            decimals={1}
            unit="px"
            compact
            onChange={(width) =>
              onChange((prev) => ({ ...prev, connector: { ...prev.connector, width } }))
            }
          />

          <PaintRow
            label="Connector Line Color"
            value={state.colors.elements.lineColor}
            fallbackHex="#B8C6E8"
            open={openPaintKey === 'conn-line'}
            onToggle={() => togglePaint('conn-line')}
            onChange={(spec) => updateElementPaint('lineColor', spec)}
            onReset={() => updateElementPaint('lineColor', null)}
            savedSwatches={savedSwatches}
          />
          <PaintRow
            label="Anchor Dot Color"
            value={state.colors.elements.anchorColor}
            fallbackHex="#2F5BFF"
            open={openPaintKey === 'conn-dot'}
            onToggle={() => togglePaint('conn-dot')}
            onChange={(spec) => updateElementPaint('anchorColor', spec)}
            onReset={() => updateElementPaint('anchorColor', null)}
            savedSwatches={savedSwatches}
          />
        </section>
      )}

      {/* ── SERIES ROW CONTEXT (Bar / Line / Proportion Charts) ── */}
      {focusTarget.type === 'series' && state.series[focusTarget.index] && (() => {
        const idx = focusTarget.index;
        const row = state.series[idx];
        return (
          <div className="space-y-3.5">
            <section className="rounded-xl border border-[#DCE4FA] bg-white p-3.5 space-y-2.5">
              <span className="block text-xs font-bold text-[#0B1A5C]">
                Series Row #{idx + 1} Data
              </span>
              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-[#485673]">Label</span>
                <input
                  type="text"
                  value={row.label}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      series: prev.series.map((s, i) =>
                        i === idx ? { ...s, label: e.target.value } : s
                      ),
                    }))
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-[#F8FAFF]"
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[#485673]">Value</span>
                  <input
                    type="number"
                    value={row.value}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        series: prev.series.map((s, i) =>
                          i === idx ? { ...s, value: Number(e.target.value) || 0 } : s
                        ),
                      }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono font-bold rounded-lg border border-[#DCE4FA] bg-[#F8FAFF]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[#485673]">Unit Suffix</span>
                  <input
                    type="text"
                    value={state.seriesUnit}
                    onChange={(e) => onChange((prev) => ({ ...prev, seriesUnit: e.target.value }))}
                    className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-[#DCE4FA] bg-[#F8FAFF]"
                  />
                </label>
              </div>
            </section>

            <section className="rounded-xl border border-[#DCE4FA] bg-white p-3.5 space-y-2.5">
              <span className="block text-xs font-bold text-[#0B1A5C]">Chart Style</span>
              {state.template === 'bar-chart' && (
                <select
                  value={state.barSkin}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, barSkin: e.target.value as BarSkin }))
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-[#F8FAFF]"
                >
                  {BAR_SKINS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              )}
              {state.template === 'line-chart' && (
                <select
                  value={state.lineSkin}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, lineSkin: e.target.value as LineSkin }))
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-[#F8FAFF]"
                >
                  {LINE_SKINS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              )}
              {state.template === 'proportion-chart' && (
                <select
                  value={state.proportionSkin}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      proportionSkin: e.target.value as ProportionSkin,
                    }))
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-[#F8FAFF]"
                >
                  {PROPORTION_SKINS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              )}
              <select
                value={state.objectStyle.renderStyle}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    objectStyle: {
                      ...prev.objectStyle,
                      renderStyle: e.target.value as ObjectRenderStyle,
                    },
                  }))
                }
                className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-[#F8FAFF]"
              >
                {OBJECT_RENDER_STYLES.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </section>
          </div>
        );
      })()}

      {/* ── VERSUS HEADER CONTEXT ── */}
      {focusTarget.type === 'versus-header' && (
        <section className="rounded-xl border border-[#DCE4FA] bg-white p-3.5 space-y-2.5">
          <span className="block text-xs font-bold text-[#0B1A5C]">
            {focusTarget.side === 'left' ? 'Left Column' : 'Right Column'} Header
          </span>
          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-[#485673]">Column Title</span>
            <input
              type="text"
              value={
                focusTarget.side === 'left' ? state.versus.leftTitle : state.versus.rightTitle
              }
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  versus: {
                    ...prev.versus,
                    [focusTarget.side === 'left' ? 'leftTitle' : 'rightTitle']: e.target.value,
                  },
                }))
              }
              className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-[#F8FAFF]"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-[#485673]">Tagline / Subtitle</span>
            <input
              type="text"
              value={focusTarget.side === 'left' ? state.versus.leftTag : state.versus.rightTag}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  versus: {
                    ...prev.versus,
                    [focusTarget.side === 'left' ? 'leftTag' : 'rightTag']: e.target.value,
                  },
                }))
              }
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE4FA] bg-[#F8FAFF]"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-[#485673]">Center Badge</span>
            <input
              type="text"
              value={state.versus.centerBadge}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  versus: { ...prev.versus, centerBadge: e.target.value },
                }))
              }
              className="w-full px-2.5 py-1.5 text-xs font-mono font-bold rounded-lg border border-[#DCE4FA] bg-[#F8FAFF]"
            />
          </label>
        </section>
      )}

      {/* ── VERSUS ROW CONTEXT ── */}
      {focusTarget.type === 'versus-row' && state.versus.rows[focusTarget.index] && (() => {
        const idx = focusTarget.index;
        const row = state.versus.rows[idx];
        return (
          <section className="rounded-xl border border-[#DCE4FA] bg-white p-3.5 space-y-2.5">
            <span className="block text-xs font-bold text-[#0B1A5C]">
              Comparison Row #{idx + 1}
            </span>
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-[#485673]">Criteria / Aspect</span>
              <input
                type="text"
                value={row.aspect}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    versus: {
                      ...prev.versus,
                      rows: prev.versus.rows.map((r, i) =>
                        i === idx ? { ...r, aspect: e.target.value } : r
                      ),
                    },
                  }))
                }
                className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-[#F8FAFF]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-[#485673]">
                {state.versus.leftTitle || 'Left Side'}
              </span>
              <textarea
                rows={2}
                value={row.leftText}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    versus: {
                      ...prev.versus,
                      rows: prev.versus.rows.map((r, i) =>
                        i === idx ? { ...r, leftText: e.target.value } : r
                      ),
                    },
                  }))
                }
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE4FA] bg-[#F8FAFF] resize-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-[#485673]">
                {state.versus.rightTitle || 'Right Side'}
              </span>
              <textarea
                rows={2}
                value={row.rightText}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    versus: {
                      ...prev.versus,
                      rows: prev.versus.rows.map((r, i) =>
                        i === idx ? { ...r, rightText: e.target.value } : r
                      ),
                    },
                  }))
                }
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE4FA] bg-[#F8FAFF] resize-none"
              />
            </label>
          </section>
        );
      })()}
    </div>
  );
}
