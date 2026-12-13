export type SchemaKind = 'points' | 'series' | 'versus';

export type TemplateId =
  | 'pinwheel'
  | 'tiered-stack'
  | 'timeline'
  | 'roadmap'
  | 'funnel'
  | 'steps'
  | 'bento'
  | 'bar-chart'
  | 'line-chart'
  | 'proportion-chart'
  | 'versus'
  | 'quadrant';

export type BarSkin =
  | 'folded-ribbon'
  | 'capsule-pill'
  | 'cone-peak'
  | 'classic-bar'
  | 'lollipop-pin'
  | 'segmented-stack';

export type LineSkin =
  | 'smooth-wave'
  | 'sharp-polyline'
  | 'stepped-area'
  | 'ribbon-band';

export type ProportionSkin = 'donut-ring' | 'waffle-10x10';

export type StepsLayout = 'horizontal' | 'vertical' | 'listicle';

export type AspectRatioId = '4:3' | '16:9' | '1:1' | '4:5';

export type ColorMode = 'demo' | 'single' | 'gradient' | 'per-item';

export type ObjectFillStyle = 'solid' | 'linear' | 'radial';

export type ObjectRenderStyle = 'solid' | 'outline' | 'filled-stroke';

export type CanvasBgMode = 'white' | 'ice' | 'ink' | 'custom' | 'transparent';

export type FontFamilyId = string;

export type FontWeightValue = 400 | 500 | 600 | 700 | 800 | 900;

export type TextAlign = 'left' | 'center' | 'right';

export type TextTransformCase = 'none' | 'uppercase' | 'lowercase' | 'capitalize';

export type MarkerPlacement = 'shape' | 'text' | 'both';

export type ConnectorStyle = 'solid' | 'dashed' | 'dotted' | 'curved' | 'none';
export type AnchorDotStyle = 'solid' | 'outline' | 'none';
export type DividerLineStyle = 'solid' | 'dashed' | 'dotted';

export type CardBoxShapeId =
  | 'rounded'
  | 'sharp'
  | 'chamfer'
  | 'pill'
  | 'speech-pointer'
  | 'ticket'
  | 'accent-bar'
  | 'minimal'
  | 'custom';

export type CardBoxRenderStyle = 'solid' | 'outline' | 'filled-stroke' | 'none';
export type CardBoxColorMode = 'item-tinted' | 'item-solid' | 'neutral';

export type BadgeBoxShapeId =
  | 'pill'
  | 'circle'
  | 'rounded'
  | 'sharp'
  | 'diamond'
  | 'hexagon'
  | 'shield'
  | 'ribbon'
  | 'custom';

export type BadgeBoxRenderStyle = 'solid' | 'outline' | 'filled-stroke' | 'none';

export interface BadgeBoxConfig {
  shape: BadgeBoxShapeId;
  renderStyle: BadgeBoxRenderStyle;
  strokeWidth: number;           // 0.8..4 px
  scale: number;                 // 0.75..1.6
  strokePaint: PaintSpec | null; // Solid / Linear / Radial (null = auto)
  customShape: CustomSvgShape | null;
}

export type PageNumberPosition = 'bottom-right' | 'bottom-center' | 'bottom-left' | 'top-right';

/** Open string ID so the icon library can scale freely without artificial caps. */
export type IconId = string;

/**
 * Unified professional paint specification supporting Solid, Linear Gradient, and Radial Gradient
 * for any canvas element (shapes, connectors, anchors, icons, numbers, text, badges, cards, footer).
 */
export interface PaintSpec {
  style: ObjectFillStyle; // 'solid' | 'linear' | 'radial'
  color: string;          // Primary / Start HEX
  endColor: string;       // End HEX (used for linear & radial)
  angle: number;          // 0..360 degrees (used for linear)
}

export interface CustomIconData {
  id?: string;
  name: string;
  innerSvg: string;
  viewBoxWidth: number;
  viewBoxHeight: number;
  hasStroke?: boolean;
  /** Detected unique colors inside the uploaded SVG. */
  detectedColors: string[];
  colorCount: number;
  /** True only when colorCount <= 5; complex >5-color SVGs are locked to original artwork. */
  isRecolorable: boolean;
  /** Optional per-color overrides for multi-color (2..5 color) recolorable SVGs. */
  colorOverrides?: Record<string, string>;
}

/**
 * Independent per-item paint overrides so every single point/object on canvas
 * can be customized independently (text, icon, number, badge, connector, anchor).
 */
export interface ItemPaintOverrides {
  titleColor?: PaintSpec | null;
  bodyColor?: PaintSpec | null;
  iconColor?: PaintSpec | null;
  numberColor?: PaintSpec | null;
  badgeBgColor?: PaintSpec | null;
  connectorColor?: PaintSpec | null;
  anchorColor?: PaintSpec | null;
  cardFillColor?: PaintSpec | null;
  cardStrokeColor?: PaintSpec | null;
}

export interface PointItem {
  id: string;
  badge: string;
  icon: IconId;
  customIcon?: CustomIconData | null;
  title: string;
  desc: string;
  overrides?: ItemPaintOverrides;
  /** Optional relative (dx, dy) offset in SVG units when user drags the connector anchor dot. */
  anchorOffset?: { dx: number; dy: number };
  /** Optional independent (dx, dy) offset in SVG units when user drags the callout text box. */
  textOffset?: { dx: number; dy: number };
}

export interface SeriesRow {
  id: string;
  label: string;
  value: number;
  overrides?: {
    labelColor?: PaintSpec | null;
    valueColor?: PaintSpec | null;
  };
}

export interface VersusRow {
  id: string;
  aspect: string;
  leftText: string;
  rightText: string;
}

export interface VersusData {
  leftTitle: string;
  leftTag: string;
  rightTitle: string;
  rightTag: string;
  centerBadge: string;
  rows: VersusRow[];
}

export type ShapePresetId =
  | 'default'
  | 'main-shape'
  | 'circle'
  | 'square'
  | 'rounded-rect'
  | 'squircle'
  | 'pill'
  | 'triangle'
  | 'diamond'
  | 'pentagon'
  | 'hexagon'
  | 'octagon'
  | 'star'
  | 'parallelogram'
  | 'trapezoid'
  | 'chevron'
  | 'arrow'
  | 'shield'
  | 'teardrop'
  | 'custom';

export interface ShapeGeometryConfig {
  /** Corner roundness 0..100% applied across all built-in geometric shapes. */
  cornerRadius: number;
  /** Sides/vertices for regular polygons (3..16), e.g. Triangle, Pentagon, Hexagon, Octagon, N-gon. */
  polygonSides: number;
  /** Number of outer points for Star shape (3..16). */
  starPoints: number;
  /** Inner valley radius ratio for Star shape (0.20..0.85). */
  starInnerRatio: number;
  /** Automatically flip directional shapes horizontally on return rows (e.g. Timeline Z-Flow Row 2). */
  autoFlipReturnRow: boolean;
}

export interface ObjectStyleConfig {
  renderStyle: ObjectRenderStyle; // 'solid' | 'outline' | 'filled-stroke'
  strokeWidth: number;            // 1..8 px
  strokePaint: PaintSpec | null;  // null = auto derived from fill / contrast
}

export interface ObjectTransform {
  unitRotate: number;    // -180 to 180 deg
  unitFlipH: boolean;
  unitFlipV: boolean;
  groupRotate: number;   // -180 to 180 deg
  scale: number;         // 0.6 to 1.4
  offsetX: number;       // -120 to 120 px
  offsetY: number;       // -120 to 120 px
  spacing: number;       // -40 to 100
}

/**
 * Fully decoupled Icon & Number controls: users can independently toggle Icons or Numbers,
 * place Icons on Shape and Numbers on Text (or vice versa), and resize/style each freely.
 */
export interface MarkerConfig {
  showIcon: boolean;
  showNumber: boolean;
  iconPlacement: MarkerPlacement;
  numberPlacement: MarkerPlacement;
  iconSize: number;         // 12..44 px
  iconStrokeWidth: number;  // 1..3.5 px
  numberSize: number;       // 10..34 px
  /** Shared relative (du, dv) offset when user drags a number badge inside a text box (moves all badges together). */
  badgeSyncOffset?: { du: number; dv: number };
  /** Customizable background shape, render mode, border, and uploaded SVG for step number badges. */
  badgeBox?: BadgeBoxConfig;
  /** Flexible Icon Box aspect ratio & icon micro-offset (prevents icon/shape collisions across vertical, horizontal, and diagonal shapes). */
  nodeWidthScale?: number;  // 0.7..2.0 (default 1)
  nodeHeightScale?: number; // 0.7..2.0 (default 1)
  iconOffsetX?: number;     // -24..24 px (default 0)
  iconOffsetY?: number;     // -24..24 px (default 0)
}

export interface ConnectorConfig {
  style: ConnectorStyle;    // 'solid' | 'dashed' | 'dotted' | 'curved' | 'none'
  width: number;            // 1..4 px
  dotStyle: AnchorDotStyle; // 'solid' | 'outline' | 'none'
  /** Hide/unhide connector line & anchor between Shape and Text Box independently from flow rails. */
  showConnectorLine?: boolean;
  /** Hide/unhide flow track / rail connecting Timeline & Steps nodes independently. */
  showRailLine?: boolean;
  /** When true (default), dragging 1 anchor moves ALL anchors in synchronized shape-local coordinates. */
  anchorSync: boolean;
  /** Shared shape-local offset (du, dv) applied proportionally & symmetrically to every shape's anchor. */
  syncAnchorOffset?: { du: number; dv: number };
}

export interface TypographyConfig {
  fontFamily: FontFamilyId;
  titleAlign: TextAlign;
  titleSize: number;             // 22..48 px
  subtitleSize: number;          // 11..22 px
  bodySize: number;              // 10..18 px
  titleWeight: FontWeightValue;  // 400..900
  titleItalic: boolean;
  titleUnderline: boolean;
  titleTransform: TextTransformCase;
  bodyItalic: boolean;
  bodyTransform: TextTransformCase;
  letterSpacing: number;         // -0.04..0.12 em
  lineHeight: number;            // 1.05..1.8
  titleSubtitleGap: number;      // 0..48 px
}

export interface PageNumberConfig {
  show: boolean;
  text: string;
  position: PageNumberPosition;
}

export interface DividerConfig {
  showHeaderLine: boolean;
  showFooterLine: boolean;
  style: DividerLineStyle;
  width: number;           // 0.5..6 px
  opacity: number;         // 0.1..1
  paint: PaintSpec | null; // Solid / Linear / Radial (null = auto theme)
}

export interface CardBoxConfig {
  shape: CardBoxShapeId;
  renderStyle: CardBoxRenderStyle;
  colorMode: CardBoxColorMode;
  strokeWidth: number;      // 0.5..6 px
  cornerRadius: number;     // 0..32 px
  textAlign: TextAlign;     // 'left' | 'center' | 'right'
  paddingX?: number;        // 6..28 px (default 14)
  paddingY?: number;        // 6..28 px (default 13)
  textOffsetY?: number;     // -20..24 px (default 0)
  autoCollapseBadgeGap?: boolean; // Automatically collapses reserved badge space when badge is moved away
  customShape: CustomSvgShape | null;
}

export interface CustomSvgShape {
  name: string;
  rawInnerSvg: string;
  viewBoxWidth: number;
  viewBoxHeight: number;
  opticalX: number;
  opticalY: number;
  useColorReplace: boolean;
  primarySourceColor: string | null;
  secondarySourceColor: string | null;
  /** Detected unique colors inside the uploaded SVG. */
  detectedColors: string[];
  colorCount: number;
  /** True only when colorCount <= 5; complex >5-color SVGs lock original colors. */
  isRecolorable: boolean;
  /** Optional individual color replacements when colorCount <= 5 and not using auto palette. */
  colorOverrides?: Record<string, string>;
}

/**
 * Full Figma/Illustrator-style independent paint overrides (Solid / Linear / Radial)
 * for every element class on the canvas.
 * null = automatic smart contrast / theme derived.
 */
export interface ElementColorOverrides {
  titleColor: PaintSpec | null;
  subtitleColor: PaintSpec | null;
  bodyColor: PaintSpec | null;
  iconColor: PaintSpec | null;
  numberColor: PaintSpec | null;
  badgeBgColor: PaintSpec | null;
  lineColor: PaintSpec | null;
  anchorColor: PaintSpec | null;
  cardFillColor: PaintSpec | null;
  cardStrokeColor: PaintSpec | null;
  footerColor: PaintSpec | null;
}

export interface ColorConfig {
  mode: ColorMode;
  fillStyle: ObjectFillStyle;
  gradientAngle: number; // 0..360 deg
  singleHex: string;
  singleAlpha: number;
  gradientStart: string;
  gradientStartAlpha: number;
  gradientEnd: string;
  gradientEndAlpha: number;
  perItemHex: string[];
  perItemAlpha: number[];
  perItemFillStyle: ObjectFillStyle[];
  perItemGradientEndHex: string[];
  perItemGradientAngle: number[];
  canvasBg: CanvasBgMode;
  customBgHex: string;
  savedSwatches: string[];
  elements: ElementColorOverrides;
}

export interface InfographicState {
  template: TemplateId;
  aspectRatio: AspectRatioId;
  barSkin: BarSkin;
  lineSkin: LineSkin;
  proportionSkin: ProportionSkin;
  stepsLayout: StepsLayout;
  shapePreset: ShapePresetId;
  shapeGeometry: ShapeGeometryConfig;
  objectStyle: ObjectStyleConfig;
  cardBox: CardBoxConfig;
  transform: ObjectTransform;
  markers: MarkerConfig;
  connector: ConnectorConfig;
  typography: TypographyConfig;
  showHeader: boolean;
  showContextBadge: boolean;
  showFooter: boolean;
  dividers: DividerConfig;
  pageNumber: PageNumberConfig;
  title: string;
  subtitle: string;
  contextBadge: string;
  sourceNote: string;
  takeaway: string;
  points: PointItem[];
  seriesUnit: string;
  series: SeriesRow[];
  versus: VersusData;
  colors: ColorConfig;
  showZGuide: boolean;
  customShape: CustomSvgShape | null;
  /** Unlimited reusable uploaded SVG icon library for this project. */
  uploadedIcons: CustomIconData[];
}

export interface TemplateMeta {
  id: TemplateId;
  name: string;
  category: string;
  schema: SchemaKind;
  shortDesc: string;
  flagship?: boolean;
}

export type FocusPart = 'shape' | 'textbox' | 'badge' | 'connector';

export type ActiveFocusTarget =
  | null
  | { type: 'header' }
  | { type: 'badge' }
  | { type: 'footer' }
  | { type: 'point'; index: number; part?: FocusPart }
  | { type: 'series'; index: number; part?: FocusPart }
  | { type: 'versus-header'; side: 'left' | 'right' }
  | { type: 'versus-row'; index: number };
