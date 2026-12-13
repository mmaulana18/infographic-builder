import React, { useRef, useState } from 'react';
import {
  Upload,
  RotateCcw,
  FlipHorizontal2,
  FlipVertical2,
  RotateCw,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  AlignLeft,
  AlignCenter,
  AlignRight,
} from 'lucide-react';
import {
  AnchorDotStyle,
  BarSkin,
  CardBoxColorMode,
  CardBoxConfig,
  CardBoxRenderStyle,
  CardBoxShapeId,
  ConnectorStyle,
  InfographicState,
  LineSkin,
  ObjectRenderStyle,
  ObjectTransform,
  PaintSpec,
  ProportionSkin,
  ShapeGeometryConfig,
  ShapePresetId,
  StepsLayout,
  TemplateId,
  TextAlign,
} from '../types/infographic';
import { TEMPLATE_CATALOG } from '../data/presets';
import {
  CARD_BOX_SHAPES,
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
import { TemplateThumb } from './TemplateThumb';
import { MetricSlider } from './MetricSlider';
import { PaintEditor } from './PaintEditor';

interface Props {
  state: InfographicState;
  onChange: (updater: (prev: InfographicState) => InfographicState) => void;
  onNotify: (msg: string, isError?: boolean) => void;
}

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

const STEPS_LAYOUTS: Array<{ id: StepsLayout; label: string }> = [
  { id: 'horizontal', label: 'Horizontal Flow' },
  { id: 'vertical', label: 'Vertical Stack' },
  { id: 'listicle', label: '2-Column Listicle' },
];

const OBJECT_RENDER_STYLES: Array<{ id: ObjectRenderStyle; label: string }> = [
  { id: 'solid', label: 'Solid Fill' },
  { id: 'outline', label: 'Line (Outline)' },
  { id: 'filled-stroke', label: 'Fill + Stroke' },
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

const CATEGORIES = [
  'Process & Cycles',
  'Hierarchy & Editorial',
  'Data Charts',
  'Comparison & Structure',
];

export function ShapePresetIcon({ id, active }: { id: ShapePresetId; active: boolean }) {
  const fill = active ? '#2F5BFF' : '#64748B';
  switch (id) {
    case 'circle':
      return (
        <svg viewBox="0 0 24 24" className="w-4.5 h-4.5">
          <circle cx="12" cy="12" r="8.5" fill={fill} />
        </svg>
      );
    case 'square':
      return (
        <svg viewBox="0 0 24 24" className="w-4.5 h-4.5">
          <rect x="4" y="4" width="16" height="16" rx="1" fill={fill} />
        </svg>
      );
    case 'rounded-rect':
      return (
        <svg viewBox="0 0 24 24" className="w-4.5 h-4.5">
          <rect x="4" y="4" width="16" height="16" rx="4.5" fill={fill} />
        </svg>
      );
    case 'squircle':
      return (
        <svg viewBox="0 0 24 24" className="w-4.5 h-4.5">
          <path d="M12 3 C19 3, 21 5, 21 12 C21 19, 19 21, 12 21 C5 21, 3 19, 3 12 C3 5, 5 3, 12 3 Z" fill={fill} />
        </svg>
      );
    case 'pill':
      return (
        <svg viewBox="0 0 24 24" className="w-4.5 h-4.5">
          <rect x="2.5" y="6.5" width="19" height="11" rx="5.5" fill={fill} />
        </svg>
      );
    case 'triangle':
      return (
        <svg viewBox="0 0 24 24" className="w-4.5 h-4.5">
          <path d="M12 3.5 L21 19.5 H3 Z" fill={fill} />
        </svg>
      );
    case 'diamond':
      return (
        <svg viewBox="0 0 24 24" className="w-4.5 h-4.5">
          <path d="M12 2.5 L21.5 12 L12 21.5 L2.5 12 Z" fill={fill} />
        </svg>
      );
    case 'pentagon':
      return (
        <svg viewBox="0 0 24 24" className="w-4.5 h-4.5">
          <path d="M12 2.8 L21 9.4 L17.6 20 H6.4 L3 9.4 Z" fill={fill} />
        </svg>
      );
    case 'hexagon':
      return (
        <svg viewBox="0 0 24 24" className="w-4.5 h-4.5">
          <path d="M12 2.5 L20.2 7.2 V16.8 L12 21.5 L3.8 16.8 V7.2 Z" fill={fill} />
        </svg>
      );
    case 'octagon':
      return (
        <svg viewBox="0 0 24 24" className="w-4.5 h-4.5">
          <path d="M8 3 H16 L21 8 V16 L16 21 H8 L3 16 V8 Z" fill={fill} />
        </svg>
      );
    case 'star':
      return (
        <svg viewBox="0 0 24 24" className="w-4.5 h-4.5">
          <path d="M12 2.5 L14.8 8.8 L21.5 9.4 L16.4 13.8 L18 20.5 L12 17 L6 20.5 L7.6 13.8 L2.5 9.4 L9.2 8.8 Z" fill={fill} />
        </svg>
      );
    case 'parallelogram':
      return (
        <svg viewBox="0 0 24 24" className="w-4.5 h-4.5">
          <path d="M7 5 H21 L17 19 H3 Z" fill={fill} />
        </svg>
      );
    case 'trapezoid':
      return (
        <svg viewBox="0 0 24 24" className="w-4.5 h-4.5">
          <path d="M6.5 5 H17.5 L21 19 H3 Z" fill={fill} />
        </svg>
      );
    case 'chevron':
      return (
        <svg viewBox="0 0 24 24" className="w-4.5 h-4.5">
          <path d="M5 4 H13 L20 12 L13 20 H5 L11.5 12 Z" fill={fill} />
        </svg>
      );
    case 'arrow':
      return (
        <svg viewBox="0 0 24 24" className="w-4.5 h-4.5">
          <path d="M3 8.5 H12.5 V4.5 L21 12 L12.5 19.5 V15.5 H3 Z" fill={fill} />
        </svg>
      );
    case 'shield':
      return (
        <svg viewBox="0 0 24 24" className="w-4.5 h-4.5">
          <path d="M5 4 H19 V12 C19 16.5 15.8 19.5 12 21.2 C8.2 19.5 5 16.5 5 12 Z" fill={fill} />
        </svg>
      );
    case 'teardrop':
      return (
        <svg viewBox="0 0 24 24" className="w-4.5 h-4.5">
          <path d="M12 2.5 C16.5 8.2, 20 12, 20 15.5 A8 8 0 0 1 4 15.5 C4 12, 7.5 8.2, 12 2.5 Z" fill={fill} />
        </svg>
      );
    case 'main-shape':
      return (
        <svg viewBox="0 0 24 24" className="w-4.5 h-4.5">
          <path d="M13 15 H18 A3.5 3.5 0 0 1 18 22 H13 Z" fill={active ? '#0B1A5C' : '#94A3B8'} />
          <path d="M16 3 A2.5 2.5 0 0 1 20 5 V18 A3.5 3.5 0 0 0 16.5 15 H7 A2.5 2.5 0 0 1 5.5 11 Z" fill={fill} />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" className="w-4.5 h-4.5">
          <rect x="4" y="4" width="7" height="7" rx="2" fill={fill} />
          <circle cx="16.5" cy="7.5" r="3.5" fill={active ? '#0B1A5C' : '#94A3B8'} />
          <rect x="4" y="13" width="16" height="7" rx="2" fill={fill} fillOpacity="0.45" />
        </svg>
      );
  }
}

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

export function CardBoxShapeIcon({ id, active }: { id: CardBoxShapeId; active: boolean }) {
  const stroke = active ? '#2F5BFF' : '#64748B';
  const fill = active ? 'rgba(47,91,255,0.14)' : 'rgba(100,116,139,0.1)';
  switch (id) {
    case 'sharp':
      return (
        <svg viewBox="0 0 28 20" className="w-6 h-4">
          <rect x="2" y="2.5" width="24" height="15" rx="0" fill={fill} stroke={stroke} strokeWidth="1.6" />
        </svg>
      );
    case 'chamfer':
      return (
        <svg viewBox="0 0 28 20" className="w-6 h-4">
          <path d="M6 2.5 H22 L26 6.5 V13.5 L22 17.5 H6 L2 13.5 V6.5 Z" fill={fill} stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      );
    case 'pill':
      return (
        <svg viewBox="0 0 28 20" className="w-6 h-4">
          <rect x="2" y="3" width="24" height="14" rx="7" fill={fill} stroke={stroke} strokeWidth="1.6" />
        </svg>
      );
    case 'speech-pointer':
      return (
        <svg viewBox="0 0 28 20" className="w-6 h-4">
          <path d="M5 2 H23 Q26 2 26 5 V12 Q26 15 23 15 H17 L14 18.5 L11 15 H5 Q2 15 2 12 V5 Q2 2 5 2 Z" fill={fill} stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
    case 'ticket':
      return (
        <svg viewBox="0 0 28 20" className="w-6 h-4">
          <path d="M4 2.5 H24 Q26 2.5 26 4.5 V7.5 A2.5 2.5 0 0 0 26 12.5 V15.5 Q26 17.5 24 17.5 H4 Q2 17.5 2 15.5 V12.5 A2.5 2.5 0 0 0 2 7.5 V4.5 Q2 2.5 4 2.5 Z" fill={fill} stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
    case 'accent-bar':
      return (
        <svg viewBox="0 0 28 20" className="w-6 h-4">
          <rect x="2" y="2.5" width="24" height="15" rx="3.5" fill={fill} stroke={stroke} strokeWidth="1.4" />
          <path d="M5.5 2.5 H22.5 Q26 2.5 26 5.5 H2 Q2 2.5 5.5 2.5 Z" fill={stroke} />
        </svg>
      );
    case 'minimal':
      return (
        <svg viewBox="0 0 28 20" className="w-6 h-4">
          <line x1="4" y1="7" x2="18" y2="7" stroke={stroke} strokeWidth="1.5" strokeOpacity="0.45" strokeLinecap="round" />
          <line x1="4" y1="11" x2="22" y2="11" stroke={stroke} strokeWidth="1.3" strokeOpacity="0.3" strokeLinecap="round" />
          <line x1="3" y1="16" x2="25" y2="16" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'rounded':
    default:
      return (
        <svg viewBox="0 0 28 20" className="w-6 h-4">
          <rect x="2" y="2.5" width="24" height="15" rx="4" fill={fill} stroke={stroke} strokeWidth="1.6" />
        </svg>
      );
  }
}

export function TemplatePanel({ state, onChange, onNotify }: Props) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const cardBoxFileRef = useRef<HTMLInputElement | null>(null);
  const [strokePaintOpen, setStrokePaintOpen] = useState(false);
  const [connectorPaintOpen, setConnectorPaintOpen] = useState<'line' | 'anchor' | null>(null);
  const [cardPaintOpen, setCardPaintOpen] = useState<'fill' | 'stroke' | null>(null);

  const t: ObjectTransform = state.transform ?? DEFAULT_TRANSFORM;
  const objStyle = state.objectStyle ?? {
    renderStyle: 'solid' as ObjectRenderStyle,
    strokeWidth: 2.5,
    strokePaint: null,
  };
  const cardBox: CardBoxConfig = state.cardBox ?? {
    shape: 'rounded',
    renderStyle: 'filled-stroke',
    colorMode: 'item-tinted',
    strokeWidth: 1.4,
    cornerRadius: 14,
    textAlign: 'left',
    customShape: null,
  };
  const savedSwatches = state.colors.savedSwatches ?? ['#0B1A5C', '#2F5BFF', '#D4F53C', '#0B0F14'];

  const updateTransform = (patch: Partial<ObjectTransform>) => {
    onChange((prev) => ({
      ...prev,
      transform: { ...(prev.transform ?? DEFAULT_TRANSFORM), ...patch },
    }));
  };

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

  const updateCardBox = (patch: Partial<CardBoxConfig>) => {
    onChange((prev) => ({
      ...prev,
      cardBox: { ...(prev.cardBox ?? cardBox), ...patch },
    }));
  };

  const updateElementPaint = (
    key: 'lineColor' | 'anchorColor' | 'cardFillColor' | 'cardStrokeColor',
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

  const handleCardBoxSvgUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      validateStrictSvgFile(file);
      const text = await file.text();
      const parsed = parseCustomSvgFile(text, file.name);
      updateCardBox({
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
          `Custom text box "${parsed.name}" applied (${parsed.colorCount} ${
            parsed.colorCount === 1 ? 'color' : 'colors'
          } — recolorable)`
        );
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to load SVG file.', true);
    }
  };

  const isTransformed =
    t.unitRotate !== 0 ||
    t.unitFlipH ||
    t.unitFlipV ||
    t.groupRotate !== 0 ||
    t.scale !== 1 ||
    t.offsetX !== 0 ||
    t.offsetY !== 0 ||
    t.spacing !== 0;

  const handleSelectTemplate = (id: TemplateId) => {
    onChange((prev) => ({ ...prev, template: id }));
  };

  const handleSvgUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      validateStrictSvgFile(file);
      const text = await file.text();
      const parsed = parseCustomSvgFile(text, file.name);
      onChange((prev) => ({
        ...prev,
        shapePreset: 'custom',
        customShape: parsed,
      }));
      if (!parsed.isRecolorable) {
        onNotify(
          `Complex SVG detected (${parsed.colorCount} colors, max ${MAX_RECOLORABLE_SVG_COLORS}). Color editing is locked to preserve original artwork.`,
          true
        );
      } else {
        onNotify(
          `Custom shape "${parsed.name}" applied (${parsed.colorCount} ${
            parsed.colorCount === 1 ? 'color' : 'colors'
          } — recolorable)`
        );
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to load SVG file.', true);
    }
  };

  const describePaint = (spec: PaintSpec | null | undefined) => {
    if (!spec) return 'Auto';
    if (spec.style === 'linear') return 'Linear';
    if (spec.style === 'radial') return 'Radial';
    return spec.color;
  };

  return (
    <div className="space-y-5 pb-8">
      {/* 1. UNIVERSAL CUSTOM SHAPE ENGINE */}
      <section className="rounded-xl border border-[#DCE4FA] bg-[#F7F9FF] p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold text-[#0B1A5C]">Universal Custom Shape</h3>
            <p className="text-[11px] text-[#5B6987]">Applies across all 12 infographic templates</p>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept=".svg,image/svg+xml"
            onChange={handleSvgUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-bold rounded-lg bg-[#0B1A5C] text-white hover:bg-[#2F5BFF] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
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
                className={`flex flex-col items-center gap-1 px-1.5 py-2 rounded-lg border text-center transition-all cursor-pointer ${
                  active
                    ? 'border-[#2F5BFF] bg-white ring-1 ring-[#2F5BFF]/30'
                    : 'border-[#E6ECFA] bg-white/75 hover:border-[#B8C6E8] hover:bg-white'
                }`}
                title={preset.desc}
              >
                <ShapePresetIcon id={preset.id} active={active} />
                <span className="text-[9.5px] font-semibold text-[#0B0F14] leading-tight truncate max-w-full">
                  {preset.label}
                </span>
              </button>
            );
          })}
        </div>

        {(supportsCornerRadiusPreset(state.shapePreset) || state.template === 'timeline') && (
          <div className="rounded-lg border border-[#DCE4FA] bg-white p-2.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-[#0B1A5C]">Shape Geometry</span>
              <span className="text-[10px] font-mono text-[#6E7C99]">Parametric</span>
            </div>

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
              <label className="flex items-center justify-between text-[11px] font-medium text-[#485673] pt-1 border-t border-[#EEF2FF] cursor-pointer">
                <span>Auto-Flip Return Row (Z-Flow)</span>
                <input
                  type="checkbox"
                  checked={shapeGeom.autoFlipReturnRow !== false}
                  onChange={(e) => updateShapeGeometry({ autoFlipReturnRow: e.target.checked })}
                  className="h-3.5 w-3.5 accent-[#2F5BFF]"
                />
              </label>
            )}
          </div>
        )}

        {state.customShape && (
          <div className="rounded-lg border border-[#2F5BFF]/30 bg-white p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onChange((prev) => ({ ...prev, shapePreset: 'custom' }))}
                className="text-xs font-bold text-[#0B1A5C] truncate text-left flex-1 cursor-pointer"
              >
                Custom SVG: {state.customShape.name}
                {state.shapePreset === 'custom' && (
                  <span className="ml-1.5 font-mono text-[10px] text-[#2F5BFF]">· Active</span>
                )}
              </button>
              <button
                type="button"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    shapePreset: 'default',
                    customShape: null,
                  }))
                }
                className="p-1 rounded text-[#6E7C99] hover:text-[#DC2626] cursor-pointer"
                title="Remove custom SVG"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            {state.customShape.isRecolorable === false ? (
              <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-2 text-[10.5px] leading-snug text-amber-900">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                <span>
                  <strong>Color editing disabled:</strong> This SVG contains{' '}
                  <strong>{state.customShape.colorCount} colors</strong> (limit is{' '}
                  {MAX_RECOLORABLE_SVG_COLORS}). Original illustration colors are preserved.
                </span>
              </div>
            ) : (
              <div className="space-y-2">
                <label className="flex items-center justify-between text-[11px] text-[#485673] cursor-pointer">
                  <span>Match active color palette automatically</span>
                  <input
                    type="checkbox"
                    checked={state.customShape.useColorReplace}
                    onChange={(e) =>
                      onChange((prev) =>
                        prev.customShape
                          ? {
                              ...prev,
                              customShape: {
                                ...prev.customShape,
                                useColorReplace: e.target.checked,
                              },
                            }
                          : prev
                      )
                    }
                    className="h-3.5 w-3.5 accent-[#2F5BFF]"
                  />
                </label>

                {!state.customShape.useColorReplace &&
                  state.customShape.detectedColors &&
                  state.customShape.detectedColors.length >= 1 && (
                    <div className="space-y-1.5 pt-1 border-t border-[#EEF2FF]">
                      <span className="block text-[10px] font-semibold text-[#5B6987]">
                        Detected SVG Colors ({state.customShape.colorCount}/
                        {MAX_RECOLORABLE_SVG_COLORS}) — Override individually:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {state.customShape.detectedColors.map((srcHex) => {
                          const currentHex = state.customShape?.colorOverrides?.[srcHex] ?? srcHex;
                          return (
                            <label
                              key={srcHex}
                              className="flex items-center gap-1 rounded-md border border-[#DCE4FA] bg-[#F8FAFF] px-1.5 py-0.5 cursor-pointer"
                              title={`Replace ${srcHex}`}
                            >
                              <input
                                type="color"
                                value={currentHex}
                                onChange={(e) => {
                                  const nextHex = e.target.value.toUpperCase();
                                  onChange((prev) =>
                                    prev.customShape
                                      ? {
                                          ...prev,
                                          customShape: {
                                            ...prev.customShape,
                                            colorOverrides: {
                                              ...(prev.customShape.colorOverrides ?? {}),
                                              [srcHex]: nextHex,
                                            },
                                          },
                                        }
                                      : prev
                                  );
                                }}
                                className="h-4 w-4 rounded border-0 p-0 bg-transparent cursor-pointer"
                              />
                              <span className="font-mono text-[9.5px] font-semibold text-[#0B0F14]">
                                {currentHex}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 2. OBJECT APPEARANCE: SOLID / LINE (OUTLINE) / FILL + STROKE */}
      <section className="rounded-xl border border-[#DCE4FA] bg-white p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold text-[#0B1A5C]">Object Style</h3>
            <p className="text-[11px] text-[#5B6987]">Transform shapes between solid, line, or stroke</p>
          </div>
        </div>

        <label className="block space-y-1">
          <span className="block text-[11px] font-medium text-[#485673]">Render Mode</span>
          <select
            value={objStyle.renderStyle}
            onChange={(e) =>
              onChange((prev) => ({
                ...prev,
                objectStyle: {
                  ...prev.objectStyle,
                  renderStyle: e.target.value as ObjectRenderStyle,
                },
              }))
            }
            aria-label="Object render style"
            className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-[#F8FAFF] text-[#0B0F14] focus:border-[#2F5BFF] focus:bg-white focus:outline-none cursor-pointer"
          >
            {OBJECT_RENDER_STYLES.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        {objStyle.renderStyle !== 'solid' && (
          <div className="space-y-2.5 pt-1">
            <MetricSlider
              label="Stroke Thickness"
              value={objStyle.strokeWidth}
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

            <div className="rounded-lg border border-[#E6ECFA] bg-[#F8FAFF] overflow-hidden">
              <button
                type="button"
                onClick={() => setStrokePaintOpen((v) => !v)}
                className="w-full flex items-center justify-between gap-2 px-2.5 py-2 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-5 w-5 rounded border border-black/15 shrink-0"
                    style={{
                      background: paintSpecToCss(objStyle.strokePaint, '#0B1A5C'),
                    }}
                  />
                  <div className="min-w-0">
                    <span className="block text-[11px] font-bold text-[#0B0F14]">Stroke Paint</span>
                    <span className="block text-[9.5px] font-mono text-[#6E7C99]">
                      {describePaint(objStyle.strokePaint)}
                    </span>
                  </div>
                </div>
                {strokePaintOpen ? (
                  <ChevronUp className="w-3.5 h-3.5 text-[#6E7C99]" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-[#6E7C99]" />
                )}
              </button>

              {strokePaintOpen && (
                <div className="px-2.5 pb-2.5 pt-1 border-t border-[#E6ECFA] bg-white">
                  <PaintEditor
                    value={objStyle.strokePaint}
                    fallbackHex="#0B1A5C"
                    compact
                    onChange={(strokePaint) =>
                      onChange((prev) => ({
                        ...prev,
                        objectStyle: { ...prev.objectStyle, strokePaint },
                      }))
                    }
                    onReset={() =>
                      onChange((prev) => ({
                        ...prev,
                        objectStyle: { ...prev.objectStyle, strokePaint: null },
                      }))
                    }
                    savedSwatches={savedSwatches}
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* 3. UNIT MAIN SHAPE FLIP/ROTATE & SPACING (WITH DIRECT NUMERIC METRIC INPUTS) */}
      <section className="rounded-xl border border-[#DCE4FA] bg-white p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xs font-bold text-[#0B1A5C]">Main Shape & Spacing</h3>
            <p className="text-[11px] text-[#5B6987]">
              Flip or rotate the single shape unit to morph patterns
            </p>
          </div>
          <button
            type="button"
            onClick={() => updateTransform(DEFAULT_TRANSFORM)}
            disabled={!isTransformed}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold border border-[#DCE4FA] text-[#485673] hover:text-[#0B0F14] hover:border-[#2F5BFF] disabled:opacity-40 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        </div>

        {/* Quick Flip & 45-deg Step Controls */}
        <div className="grid grid-cols-4 gap-1.5">
          <button
            type="button"
            onClick={() => updateTransform({ unitFlipH: !t.unitFlipH })}
            className={`flex items-center justify-center gap-1 py-2 px-1.5 rounded-lg text-[11px] font-bold border transition-colors whitespace-nowrap cursor-pointer ${
              t.unitFlipH
                ? 'bg-[#2F5BFF] text-white border-[#2F5BFF]'
                : 'bg-[#F7F9FF] text-[#0B1A5C] border-[#DCE4FA] hover:border-[#2F5BFF]'
            }`}
          >
            <FlipHorizontal2 className="w-3.5 h-3.5" />
            Flip H
          </button>
          <button
            type="button"
            onClick={() => updateTransform({ unitFlipV: !t.unitFlipV })}
            className={`flex items-center justify-center gap-1 py-2 px-1.5 rounded-lg text-[11px] font-bold border transition-colors whitespace-nowrap cursor-pointer ${
              t.unitFlipV
                ? 'bg-[#2F5BFF] text-white border-[#2F5BFF]'
                : 'bg-[#F7F9FF] text-[#0B1A5C] border-[#DCE4FA] hover:border-[#2F5BFF]'
            }`}
          >
            <FlipVertical2 className="w-3.5 h-3.5" />
            Flip V
          </button>
          <button
            type="button"
            onClick={() => {
              const next = ((t.unitRotate - 45 + 540) % 360) - 180;
              updateTransform({ unitRotate: next });
            }}
            className="flex items-center justify-center py-2 px-1.5 rounded-lg text-[11px] font-mono font-bold border border-[#DCE4FA] bg-[#F7F9FF] text-[#0B1A5C] hover:border-[#2F5BFF] transition-colors cursor-pointer"
          >
            -45°
          </button>
          <button
            type="button"
            onClick={() => {
              const next = ((t.unitRotate + 45 + 540) % 360) - 180;
              updateTransform({ unitRotate: next });
            }}
            className="flex items-center justify-center gap-0.5 py-2 px-1.5 rounded-lg text-[11px] font-mono font-bold border border-[#DCE4FA] bg-[#F7F9FF] text-[#0B1A5C] hover:border-[#2F5BFF] transition-colors cursor-pointer"
          >
            <RotateCw className="w-3 h-3" />
            +45°
          </button>
        </div>

        <div className="space-y-2.5">
          <MetricSlider
            label="Shape Unit Rotation"
            value={t.unitRotate}
            min={-180}
            max={180}
            step={1}
            unit="°"
            compact
            onChange={(unitRotate) => updateTransform({ unitRotate })}
          />
          <MetricSlider
            label="Object Spacing"
            value={t.spacing}
            min={-40}
            max={100}
            step={1}
            unit="px"
            compact
            onChange={(spacing) => updateTransform({ spacing })}
          />
        </div>

        {/* Composition Level Fine-Tuning */}
        <div className="pt-2.5 border-t border-[#EEF2FF] space-y-2.5">
          <span className="block text-[11px] font-bold text-[#0B1A5C]">
            Overall Composition
          </span>
          <MetricSlider
            label="Group Rotation"
            value={t.groupRotate}
            min={-180}
            max={180}
            step={1}
            unit="°"
            compact
            onChange={(groupRotate) => updateTransform({ groupRotate })}
          />
          <MetricSlider
            label="Scale"
            value={t.scale}
            min={0.6}
            max={1.4}
            step={0.02}
            displayScale={100}
            unit="%"
            compact
            onChange={(scale) => updateTransform({ scale })}
          />
          <div className="grid grid-cols-2 gap-3">
            <MetricSlider
              label="Offset X"
              value={t.offsetX}
              min={-120}
              max={120}
              step={1}
              unit="px"
              compact
              onChange={(offsetX) => updateTransform({ offsetX })}
            />
            <MetricSlider
              label="Offset Y"
              value={t.offsetY}
              min={-120}
              max={120}
              step={1}
              unit="px"
              compact
              onChange={(offsetY) => updateTransform({ offsetY })}
            />
          </div>
        </div>
      </section>

      {/* 4. CONNECTOR / LEADER LINE & ANCHOR (WITH SOLID / LINEAR / RADIAL PAINT + SYNCED DRAG) */}
      <section className="rounded-xl border border-[#DCE4FA] bg-white p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold text-[#0B1A5C]">Connector & Anchor</h3>
            <p className="text-[10.5px] text-[#6E7C99]">
              Drag any anchor dot on canvas (double-click to reset)
            </p>
          </div>
          <button
            type="button"
            disabled={
              !(
                (state.connector.syncAnchorOffset &&
                  (state.connector.syncAnchorOffset.du !== 0 ||
                    state.connector.syncAnchorOffset.dv !== 0)) ||
                state.points.some(
                  (p) => p.anchorOffset && (p.anchorOffset.dx !== 0 || p.anchorOffset.dy !== 0)
                )
              )
            }
            onClick={() => {
              onChange((prev) => ({
                ...prev,
                connector: {
                  ...prev.connector,
                  syncAnchorOffset: { du: 0, dv: 0 },
                },
                points: prev.points.map((p) =>
                  p.anchorOffset ? { ...p, anchorOffset: undefined } : p
                ),
              }));
              onNotify('All anchor positions reset to default');
            }}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10.5px] font-semibold border border-[#DCE4FA] text-[#485673] hover:text-[#0B0F14] hover:border-[#2F5BFF] disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer"
            title="Reset all anchor dots to default positions"
          >
            <RotateCcw className="w-3 h-3" />
            Reset Anchors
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
              className="h-3.5 w-3.5 accent-[#2F5BFF]"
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
              className="h-3.5 w-3.5 accent-[#2F5BFF]"
            />
          </label>
        </div>

        <label className="block space-y-1">
          <span className="block text-[11px] font-medium text-[#485673]">Anchor Drag Behavior</span>
          <select
            value={state.connector.anchorSync ?? true ? 'sync' : 'single'}
            disabled={state.connector.style === 'none' || state.connector.showConnectorLine === false}
            onChange={(e) => {
              const nextSync = e.target.value === 'sync';
              onChange((prev) => ({
                ...prev,
                connector: {
                  ...prev.connector,
                  anchorSync: nextSync,
                },
                points: nextSync
                  ? prev.points.map((p) =>
                      p.anchorOffset ? { ...p, anchorOffset: undefined } : p
                    )
                  : prev.points,
              }));
            }}
            aria-label="Anchor drag behavior"
            className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-[#F8FAFF] text-[#0B0F14] focus:border-[#2F5BFF] focus:bg-white focus:outline-none disabled:opacity-45 cursor-pointer"
          >
            <option value="sync">Synced Across All Shapes (Parametric)</option>
            <option value="single">Independent (Single Anchor Only)</option>
          </select>
        </label>

        <div className="grid grid-cols-2 gap-2.5">
          <label className="space-y-1">
            <span className="block text-[11px] font-medium text-[#485673]">Line Style</span>
            <select
              value={state.connector.style}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  connector: { ...prev.connector, style: e.target.value as ConnectorStyle },
                }))
              }
              aria-label="Connector line style"
              className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-[#F8FAFF] text-[#0B0F14] focus:border-[#2F5BFF] focus:bg-white focus:outline-none cursor-pointer"
            >
              {CONNECTOR_STYLES.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="block text-[11px] font-medium text-[#485673]">Anchor Dot</span>
            <select
              value={state.connector.dotStyle}
              disabled={state.connector.style === 'none'}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  connector: { ...prev.connector, dotStyle: e.target.value as AnchorDotStyle },
                }))
              }
              aria-label="Anchor dot style"
              className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-[#F8FAFF] text-[#0B0F14] focus:border-[#2F5BFF] focus:bg-white focus:outline-none disabled:opacity-45 cursor-pointer"
            >
              {ANCHOR_DOT_STYLES.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {state.connector.style !== 'none' && (
          <div className="space-y-2.5">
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
                onChange((prev) => ({
                  ...prev,
                  connector: { ...prev.connector, width },
                }))
              }
            />

            {/* Independent Paint Pickers for Connector Line & Anchor Dot */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  setConnectorPaintOpen((v) => (v === 'line' ? null : 'line'))
                }
                className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 text-left transition cursor-pointer ${
                  connectorPaintOpen === 'line'
                    ? 'border-[#2F5BFF] bg-[#EEF2FF]'
                    : 'border-[#DCE4FA] bg-[#F8FAFF] hover:border-[#2F5BFF]/60'
                }`}
              >
                <span
                  className="h-4 w-4 rounded border border-black/15 shrink-0"
                  style={{
                    background: paintSpecToCss(state.colors.elements.lineColor, '#B8C6E8'),
                  }}
                />
                <div className="min-w-0">
                  <span className="block text-[10.5px] font-bold text-[#0B0F14] truncate">
                    Line Color
                  </span>
                  <span className="block text-[9.5px] font-mono text-[#6E7C99] truncate">
                    {describePaint(state.colors.elements.lineColor)}
                  </span>
                </div>
              </button>

              {state.connector.dotStyle !== 'none' && (
                <button
                  type="button"
                  onClick={() =>
                    setConnectorPaintOpen((v) => (v === 'anchor' ? null : 'anchor'))
                  }
                  className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 text-left transition cursor-pointer ${
                    connectorPaintOpen === 'anchor'
                      ? 'border-[#2F5BFF] bg-[#EEF2FF]'
                      : 'border-[#DCE4FA] bg-[#F8FAFF] hover:border-[#2F5BFF]/60'
                  }`}
                >
                  <span
                    className="h-4 w-4 rounded-full border border-black/15 shrink-0"
                    style={{
                      background: paintSpecToCss(state.colors.elements.anchorColor, '#2F5BFF'),
                    }}
                  />
                  <div className="min-w-0">
                    <span className="block text-[10.5px] font-bold text-[#0B0F14] truncate">
                      Anchor Color
                    </span>
                    <span className="block text-[9.5px] font-mono text-[#6E7C99] truncate">
                      {describePaint(state.colors.elements.anchorColor)}
                    </span>
                  </div>
                </button>
              )}
            </div>

            {connectorPaintOpen === 'line' && (
              <div className="rounded-lg border border-[#DCE4FA] bg-[#FAFBFD] p-2.5">
                <PaintEditor
                  label="Connector Line Paint"
                  value={state.colors.elements.lineColor}
                  fallbackHex="#B8C6E8"
                  compact
                  onChange={(spec) => updateElementPaint('lineColor', spec)}
                  onReset={() => updateElementPaint('lineColor', null)}
                  savedSwatches={savedSwatches}
                />
              </div>
            )}

            {connectorPaintOpen === 'anchor' && state.connector.dotStyle !== 'none' && (
              <div className="rounded-lg border border-[#DCE4FA] bg-[#FAFBFD] p-2.5">
                <PaintEditor
                  label="Anchor Dot Paint"
                  value={state.colors.elements.anchorColor}
                  fallbackHex="#2F5BFF"
                  compact
                  onChange={(spec) => updateElementPaint('anchorColor', spec)}
                  onReset={() => updateElementPaint('anchorColor', null)}
                  savedSwatches={savedSwatches}
                />
              </div>
            )}
          </div>
        )}

        {/* Synced Number Badge Positioning Reset */}
        <div className="pt-2.5 border-t border-[#EEF2FF] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="block text-[11px] font-bold text-[#0B1A5C]">Number Badge Position</span>
            <span className="block text-[10px] text-[#6E7C99]">
              Drag any number badge to move all in sync (double-click to reset)
            </span>
          </div>
          <button
            type="button"
            disabled={
              !(
                state.markers.badgeSyncOffset &&
                (state.markers.badgeSyncOffset.du !== 0 || state.markers.badgeSyncOffset.dv !== 0)
              )
            }
            onClick={() => {
              onChange((prev) => ({
                ...prev,
                markers: {
                  ...prev.markers,
                  badgeSyncOffset: { du: 0, dv: 0 },
                },
              }));
              onNotify('All number badge positions reset to default');
            }}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10.5px] font-semibold border border-[#DCE4FA] text-[#485673] hover:text-[#0B0F14] hover:border-[#2F5BFF] disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer"
            title="Reset all number badges to default positions"
          >
            <RotateCcw className="w-3 h-3" />
            Reset Badges
          </button>
        </div>

        {/* Independent Callout Text Box Positioning Reset */}
        <div className="pt-2.5 border-t border-[#EEF2FF] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="block text-[11px] font-bold text-[#0B1A5C]">Text Box Positions</span>
            <span className="block text-[10px] text-[#6E7C99]">
              Drag any text box independently (double-click to reset)
            </span>
          </div>
          <button
            type="button"
            disabled={
              !state.points.some(
                (p) => p.textOffset && (p.textOffset.dx !== 0 || p.textOffset.dy !== 0)
              )
            }
            onClick={() => {
              onChange((prev) => ({
                ...prev,
                points: prev.points.map((p) =>
                  p.textOffset ? { ...p, textOffset: undefined } : p
                ),
              }));
              onNotify('All text box positions reset to default');
            }}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10.5px] font-semibold border border-[#DCE4FA] text-[#485673] hover:text-[#0B0F14] hover:border-[#2F5BFF] disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer"
            title="Reset all moved text boxes to automatic positions"
          >
            <RotateCcw className="w-3 h-3" />
            Reset Text
          </button>
        </div>
      </section>

      {/* 4B. FLEXIBLE TEXT BOX STYLE & SHAPE (LIBRARY + CUSTOM SVG UPLOAD + TEXT ORIENTATION) */}
      <section className="rounded-xl border border-[#DCE4FA] bg-white p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold text-[#0B1A5C]">Text Box Style & Shape</h3>
            <p className="text-[10.5px] text-[#6E7C99]">
              Auto-sizing box frame, mode, color, and text orientation
            </p>
          </div>
          <input
            ref={cardBoxFileRef}
            type="file"
            accept=".svg,image/svg+xml"
            onChange={handleCardBoxSvgUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => cardBoxFileRef.current?.click()}
            className="inline-flex items-center gap-1 px-2 py-1.5 text-[10.5px] font-bold rounded-lg bg-[#0B1A5C] text-white hover:bg-[#2F5BFF] transition-colors whitespace-nowrap cursor-pointer"
            title="Upload custom .svg shape for text boxes"
          >
            <Upload className="w-3 h-3" />
            Upload SVG
          </button>
        </div>

        {/* Built-in Geometric & Editorial Text Box Library */}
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
                <span className="text-[9.5px] font-semibold text-[#0B0F14] leading-tight truncate max-w-full">
                  {shape.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Custom Uploaded SVG Text Box Preview & Color Controls */}
        {cardBox.customShape && (
          <div className="rounded-lg border border-[#2F5BFF]/30 bg-[#F7F9FF] p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => updateCardBox({ shape: 'custom' })}
                className="text-[11px] font-bold text-[#0B1A5C] truncate text-left flex-1 cursor-pointer"
              >
                Custom Box SVG: {cardBox.customShape.name}
                {cardBox.shape === 'custom' && (
                  <span className="ml-1.5 font-mono text-[10px] text-[#2F5BFF]">· Active</span>
                )}
              </button>
              <button
                type="button"
                onClick={() => updateCardBox({ shape: 'rounded', customShape: null })}
                className="p-1 rounded text-[#6E7C99] hover:text-[#DC2626] cursor-pointer"
                title="Remove custom text box SVG"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            {cardBox.customShape.isRecolorable === false ? (
              <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-2 text-[10px] leading-snug text-amber-900">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600 mt-0.5" />
                <span>
                  <strong>Color editing locked:</strong> Contains{' '}
                  <strong>{cardBox.customShape.colorCount} colors</strong> (limit{' '}
                  {MAX_RECOLORABLE_SVG_COLORS}). Original colors preserved.
                </span>
              </div>
            ) : (
              <label className="flex items-center justify-between text-[10.5px] text-[#485673] cursor-pointer">
                <span>Match item color automatically</span>
                <input
                  type="checkbox"
                  checked={cardBox.customShape.useColorReplace}
                  onChange={(e) =>
                    cardBox.customShape &&
                    updateCardBox({
                      customShape: {
                        ...cardBox.customShape,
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

        {/* Box Mode + Color Mode */}
        <div className="grid grid-cols-2 gap-2.5">
          <label className="space-y-1">
            <span className="block text-[11px] font-medium text-[#485673]">Box Mode</span>
            <select
              value={cardBox.renderStyle}
              onChange={(e) =>
                updateCardBox({ renderStyle: e.target.value as CardBoxRenderStyle })
              }
              aria-label="Text box render mode"
              className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-[#F8FAFF] text-[#0B0F14] focus:border-[#2F5BFF] focus:bg-white focus:outline-none cursor-pointer"
            >
              {CARD_BOX_RENDER_STYLES.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="block text-[11px] font-medium text-[#485673]">Color Style</span>
            <select
              value={cardBox.colorMode}
              onChange={(e) =>
                updateCardBox({ colorMode: e.target.value as CardBoxColorMode })
              }
              aria-label="Text box color mode"
              className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-[#F8FAFF] text-[#0B0F14] focus:border-[#2F5BFF] focus:bg-white focus:outline-none cursor-pointer"
            >
              {CARD_BOX_COLOR_MODES.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Text Orientation inside Text Box (Left / Center / Right) */}
        <div className="space-y-1">
          <span className="block text-[11px] font-medium text-[#485673]">Text Alignment</span>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: 'left', label: 'Left', Icon: AlignLeft },
                { id: 'center', label: 'Center', Icon: AlignCenter },
                { id: 'right', label: 'Right', Icon: AlignRight },
              ] as Array<{ id: TextAlign; label: string; Icon: typeof AlignLeft }>
            ).map(({ id, label, Icon }) => {
              const active = (cardBox.textAlign ?? 'left') === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => updateCardBox({ textAlign: id })}
                  className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#2F5BFF] text-white border-[#2F5BFF]'
                      : 'bg-[#F8FAFF] text-[#0B1A5C] border-[#DCE4FA] hover:border-[#2F5BFF]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Text Box Inner Spacing, Padding & Auto-Fit Top Gap */}
        <div className="space-y-2 pt-1.5 border-t border-[#EEF2FF]">
          <label className="flex items-center justify-between gap-2 text-[11px] text-[#485673] cursor-pointer">
            <span className="font-medium">Auto-fit gap when badge moves</span>
            <input
              type="checkbox"
              checked={cardBox.autoCollapseBadgeGap !== false}
              onChange={(e) => updateCardBox({ autoCollapseBadgeGap: e.target.checked })}
              className="h-3.5 w-3.5 accent-[#2F5BFF]"
            />
          </label>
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
          <MetricSlider
            label="Text Vertical Shift"
            value={cardBox.textOffsetY ?? 0}
            min={-20}
            max={24}
            step={1}
            unit="px"
            compact
            onChange={(textOffsetY) => updateCardBox({ textOffsetY })}
          />
        </div>

        {/* Stroke Thickness & Corner Radius */}
        {cardBox.renderStyle !== 'none' && (
          <div className="space-y-2.5">
            {(cardBox.renderStyle === 'outline' || cardBox.renderStyle === 'filled-stroke') && (
              <MetricSlider
                label="Border Thickness"
                value={cardBox.strokeWidth}
                min={0.5}
                max={6}
                step={0.1}
                decimals={1}
                unit="px"
                compact
                onChange={(strokeWidth) => updateCardBox({ strokeWidth })}
              />
            )}

            {!['sharp', 'pill', 'minimal', 'custom'].includes(cardBox.shape) && (
              <MetricSlider
                label="Corner Radius"
                value={cardBox.cornerRadius}
                min={0}
                max={32}
                step={1}
                unit="px"
                compact
                onChange={(cornerRadius) => updateCardBox({ cornerRadius })}
              />
            )}

            {/* Quick Global Override Pickers for Card Fill & Card Border */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setCardPaintOpen((v) => (v === 'fill' ? null : 'fill'))}
                className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 text-left transition cursor-pointer ${
                  cardPaintOpen === 'fill'
                    ? 'border-[#2F5BFF] bg-[#EEF2FF]'
                    : 'border-[#DCE4FA] bg-[#F8FAFF] hover:border-[#2F5BFF]/60'
                }`}
              >
                <span
                  className="h-4 w-4 rounded border border-black/15 shrink-0"
                  style={{
                    background: paintSpecToCss(state.colors.elements.cardFillColor, '#F7F9FF'),
                  }}
                />
                <div className="min-w-0">
                  <span className="block text-[10.5px] font-bold text-[#0B0F14] truncate">
                    Box Fill
                  </span>
                  <span className="block text-[9.5px] font-mono text-[#6E7C99] truncate">
                    {describePaint(state.colors.elements.cardFillColor)}
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setCardPaintOpen((v) => (v === 'stroke' ? null : 'stroke'))}
                className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 text-left transition cursor-pointer ${
                  cardPaintOpen === 'stroke'
                    ? 'border-[#2F5BFF] bg-[#EEF2FF]'
                    : 'border-[#DCE4FA] bg-[#F8FAFF] hover:border-[#2F5BFF]/60'
                }`}
              >
                <span
                  className="h-4 w-4 rounded border border-black/15 shrink-0"
                  style={{
                    background: paintSpecToCss(state.colors.elements.cardStrokeColor, '#2F5BFF'),
                  }}
                />
                <div className="min-w-0">
                  <span className="block text-[10.5px] font-bold text-[#0B0F14] truncate">
                    Box Border
                  </span>
                  <span className="block text-[9.5px] font-mono text-[#6E7C99] truncate">
                    {describePaint(state.colors.elements.cardStrokeColor)}
                  </span>
                </div>
              </button>
            </div>

            {cardPaintOpen === 'fill' && (
              <div className="rounded-lg border border-[#DCE4FA] bg-[#FAFBFD] p-2.5">
                <PaintEditor
                  label="Text Box Fill Paint"
                  value={state.colors.elements.cardFillColor}
                  fallbackHex="#F7F9FF"
                  compact
                  onChange={(spec) => updateElementPaint('cardFillColor', spec)}
                  onReset={() => updateElementPaint('cardFillColor', null)}
                  savedSwatches={savedSwatches}
                />
              </div>
            )}

            {cardPaintOpen === 'stroke' && (
              <div className="rounded-lg border border-[#DCE4FA] bg-[#FAFBFD] p-2.5">
                <PaintEditor
                  label="Text Box Border Paint"
                  value={state.colors.elements.cardStrokeColor}
                  fallbackHex="#2F5BFF"
                  compact
                  onChange={(spec) => updateElementPaint('cardStrokeColor', spec)}
                  onReset={() => updateElementPaint('cardStrokeColor', null)}
                  savedSwatches={savedSwatches}
                />
              </div>
            )}
          </div>
        )}
      </section>

      {/* 5. TEMPLATE-SPECIFIC CONTEXTUAL SKINS (CLEAN DROPDOWN) */}
      {['bar-chart', 'line-chart', 'proportion-chart', 'steps'].includes(state.template) && (
        <section className="rounded-xl border border-[#DCE4FA] bg-[#F7F9FF] p-3.5 space-y-2">
          <span className="block text-xs font-bold text-[#0B1A5C]">Template Style Variant</span>

          {state.template === 'bar-chart' && (
            <select
              value={state.barSkin}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  shapePreset: 'default',
                  barSkin: e.target.value as BarSkin,
                }))
              }
              aria-label="Bar chart skin"
              className="w-full px-2.5 py-2 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-white text-[#0B0F14] focus:border-[#2F5BFF] focus:outline-none cursor-pointer"
            >
              {BAR_SKINS.map((skin) => (
                <option key={skin.id} value={skin.id}>
                  {skin.label}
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
              aria-label="Line chart skin"
              className="w-full px-2.5 py-2 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-white text-[#0B0F14] focus:border-[#2F5BFF] focus:outline-none cursor-pointer"
            >
              {LINE_SKINS.map((skin) => (
                <option key={skin.id} value={skin.id}>
                  {skin.label}
                </option>
              ))}
            </select>
          )}

          {state.template === 'proportion-chart' && (
            <select
              value={state.proportionSkin}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, proportionSkin: e.target.value as ProportionSkin }))
              }
              aria-label="Proportion chart skin"
              className="w-full px-2.5 py-2 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-white text-[#0B0F14] focus:border-[#2F5BFF] focus:outline-none cursor-pointer"
            >
              {PROPORTION_SKINS.map((skin) => (
                <option key={skin.id} value={skin.id}>
                  {skin.label}
                </option>
              ))}
            </select>
          )}

          {state.template === 'steps' && (
            <select
              value={state.stepsLayout}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, stepsLayout: e.target.value as StepsLayout }))
              }
              aria-label="Steps layout"
              className="w-full px-2.5 py-2 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-white text-[#0B0F14] focus:border-[#2F5BFF] focus:outline-none cursor-pointer"
            >
              {STEPS_LAYOUTS.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.label}
                </option>
              ))}
            </select>
          )}
        </section>
      )}

      {/* 6. CATEGORIZED TEMPLATE CATALOG */}
      {CATEGORIES.map((category) => {
        const list = TEMPLATE_CATALOG.filter((tpl) => tpl.category === category);
        return (
          <div key={category} className="space-y-2">
            <div className="flex items-center justify-between px-0.5">
              <h3 className="text-xs font-bold text-[#0B1A5C]">{category}</h3>
              <span className="text-[11px] text-[#6E7C99] font-mono tabular-nums">
                {list.length} layouts
              </span>
            </div>
            <div className="space-y-1.5">
              {list.map((tpl) => {
                const isActive = state.template === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleSelectTemplate(tpl.id)}
                    className={`w-full flex items-center gap-3 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      isActive
                        ? 'border-[#2F5BFF] bg-[#EEF2FF]/80 ring-1 ring-[#2F5BFF]/30'
                        : 'border-[#E6ECFA] bg-white hover:border-[#B8C6E8] hover:bg-[#FAFBFD]'
                    }`}
                  >
                    <div
                      className={`rounded-lg p-1 border ${
                        isActive ? 'bg-white border-[#2F5BFF]/25' : 'bg-[#F7F9FF] border-[#E6ECFA]'
                      }`}
                    >
                      <TemplateThumb id={tpl.id} active={isActive} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[13px] font-bold text-[#0B0F14] truncate">
                          {tpl.name}
                        </span>
                        {tpl.flagship && (
                          <span className="text-[10px] font-mono font-semibold text-[#2F5BFF] shrink-0">
                            · Flagship
                          </span>
                        )}
                      </div>
                      <p className="text-[11.5px] text-[#5B6987] leading-snug line-clamp-1 mt-0.5">
                        {tpl.shortDesc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
