import {
  BadgeBoxConfig,
  BadgeBoxShapeId,
  CardBoxConfig,
  CardBoxShapeId,
  CustomSvgShape,
  ObjectStyleConfig,
  ObjectTransform,
  ShapeGeometryConfig,
  ShapePresetId,
} from '../types/infographic';
import { DerivedItemColor } from './colorEngine';
import { applySvgColorMap } from './customSvgParser';
import { MAIN_SHAPE_FRONT_PATH, MAIN_SHAPE_UNDERSIDE_PATH } from './layoutMath';

export interface ShapePresetInfo {
  id: ShapePresetId;
  label: string;
  desc: string;
}

export const SHAPE_PRESETS: ShapePresetInfo[] = [
  { id: 'default', label: 'Default', desc: 'Native geometry for each template' },
  { id: 'circle', label: 'Circle', desc: 'Pure geometric circle' },
  { id: 'square', label: 'Square', desc: 'Crisp sharp-corner square' },
  { id: 'rounded-rect', label: 'Rounded', desc: 'Clean rounded square frame' },
  { id: 'squircle', label: 'Squircle', desc: 'Soft superellipse gem' },
  { id: 'pill', label: 'Capsule', desc: 'Wide stadium capsule pill' },
  { id: 'triangle', label: 'Triangle', desc: 'Equilateral geometric triangle' },
  { id: 'diamond', label: 'Diamond', desc: '45° rotated geometric rhombus' },
  { id: 'pentagon', label: 'Pentagon', desc: 'Regular five-sided polygon' },
  { id: 'hexagon', label: 'Hexagon', desc: 'Precision six-sided hexagon' },
  { id: 'octagon', label: 'Octagon', desc: 'Eight-sided chamfered stop shape' },
  { id: 'star', label: 'Star', desc: 'Balanced five-point star' },
  { id: 'parallelogram', label: 'Parallelogram', desc: 'Slanted dynamic geometric block' },
  { id: 'trapezoid', label: 'Trapezoid', desc: 'Balanced tapered geometric block' },
  { id: 'chevron', label: 'Chevron', desc: 'Directional arrow blade' },
  { id: 'arrow', label: 'Arrow', desc: 'Bold directional pointer block' },
  { id: 'shield', label: 'Shield', desc: 'Crest shield emblem' },
  { id: 'teardrop', label: 'Teardrop', desc: 'Organic precision teardrop pin' },
  { id: 'main-shape', label: 'Origami', desc: 'Signature folded vector ribbon' },
];

export const DEFAULT_TRANSFORM: ObjectTransform = {
  unitRotate: 0,
  unitFlipH: false,
  unitFlipV: false,
  groupRotate: 0,
  scale: 1,
  offsetX: 0,
  offsetY: 0,
  spacing: 0,
};

export const DEFAULT_SHAPE_GEOMETRY: ShapeGeometryConfig = {
  cornerRadius: 18,
  polygonSides: 6,
  starPoints: 5,
  starInnerRatio: 0.44,
  autoFlipReturnRow: true,
};

export function isPolygonShapePreset(preset: ShapePresetId): boolean {
  return (
    preset === 'triangle' ||
    preset === 'pentagon' ||
    preset === 'hexagon' ||
    preset === 'octagon'
  );
}

export function supportsCornerRadiusPreset(preset: ShapePresetId): boolean {
  return (
    preset !== 'default' &&
    preset !== 'custom' &&
    preset !== 'circle' &&
    preset !== 'main-shape'
  );
}

/**
 * Returns sensible starting geometry defaults when the user clicks a geometric preset
 * (while preserving their autoFlipReturnRow & non-conflicting preferences).
 */
export function getPresetGeometryPatch(
  preset: ShapePresetId,
  current?: ShapeGeometryConfig
): ShapeGeometryConfig {
  const base = { ...DEFAULT_SHAPE_GEOMETRY, ...(current ?? {}) };
  switch (preset) {
    case 'square':
      return { ...base, cornerRadius: 4 };
    case 'rounded-rect':
      return { ...base, cornerRadius: 38 };
    case 'squircle':
      return { ...base, cornerRadius: 55 };
    case 'pill':
      return { ...base, cornerRadius: 100 };
    case 'triangle':
      return { ...base, polygonSides: 3, cornerRadius: 18 };
    case 'pentagon':
      return { ...base, polygonSides: 5, cornerRadius: 16 };
    case 'hexagon':
      return { ...base, polygonSides: 6, cornerRadius: 16 };
    case 'octagon':
      return { ...base, polygonSides: 8, cornerRadius: 8 };
    case 'star':
      return { ...base, starPoints: base.starPoints || 5, cornerRadius: 6 };
    case 'diamond':
    case 'parallelogram':
    case 'trapezoid':
    case 'chevron':
    case 'arrow':
    case 'shield':
      return { ...base, cornerRadius: Math.min(35, base.cornerRadius) };
    default:
      return base;
  }
}

/**
 * Smoothly rounds every vertex of any closed 2D polygon (convex or concave) using
 * exact non-intersecting quadratic fillets controlled by cornerRadiusPct (0..100).
 */
export function buildRoundedPolygonPath(
  points: Array<[number, number]>,
  cornerRadiusPct: number
): string {
  const n = points.length;
  if (n < 3) return '';
  const pct = Math.max(0, Math.min(100, cornerRadiusPct));
  if (pct <= 0.5) {
    return (
      `M ${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)} ` +
      points
        .slice(1)
        .map(([x, y]) => `L ${x.toFixed(1)} ${y.toFixed(1)}`)
        .join(' ') +
      ' Z'
    );
  }

  const ratio = (pct / 100) * 0.46;
  const cmds: string[] = [];

  for (let i = 0; i < n; i++) {
    const prev = points[(i - 1 + n) % n];
    const curr = points[i];
    const next = points[(i + 1) % n];

    const vPrevX = prev[0] - curr[0];
    const vPrevY = prev[1] - curr[1];
    const lenPrev = Math.hypot(vPrevX, vPrevY) || 1;

    const vNextX = next[0] - curr[0];
    const vNextY = next[1] - curr[1];
    const lenNext = Math.hypot(vNextX, vNextY) || 1;

    const d = Math.min(lenPrev, lenNext) * ratio;
    const ax = curr[0] + (vPrevX / lenPrev) * d;
    const ay = curr[1] + (vPrevY / lenPrev) * d;
    const bx = curr[0] + (vNextX / lenNext) * d;
    const by = curr[1] + (vNextY / lenNext) * d;

    if (i === 0) {
      cmds.push(`M ${ax.toFixed(1)} ${ay.toFixed(1)}`);
    } else {
      cmds.push(`L ${ax.toFixed(1)} ${ay.toFixed(1)}`);
    }
    cmds.push(`Q ${curr[0].toFixed(1)} ${curr[1].toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`);
  }

  cmds.push('Z');
  return cmds.join(' ');
}

/**
 * Sutherland–Hodgman clip against the half-plane x >= splitX to produce
 * clean, pure-SVG right-half shading facets without any <clipPath> dependencies.
 */
function clipPolygonRightHalf(
  points: Array<[number, number]>,
  splitX = 350
): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  const n = points.length;
  if (n < 3) return out;

  for (let i = 0; i < n; i++) {
    const a = points[i];
    const b = points[(i + 1) % n];
    const aIn = a[0] >= splitX;
    const bIn = b[0] >= splitX;

    if (aIn && bIn) {
      out.push(b);
    } else if (aIn && !bIn) {
      const t = (splitX - a[0]) / (b[0] - a[0] || 1);
      out.push([splitX, a[1] + t * (b[1] - a[1])]);
    } else if (!aIn && bIn) {
      const t = (splitX - a[0]) / (b[0] - a[0] || 1);
      out.push([splitX, a[1] + t * (b[1] - a[1])]);
      out.push(b);
    }
  }
  return out;
}

function generateRegularPolygonVertices(
  sides: number,
  cx = 350,
  cy = 350,
  r = 294,
  flatTop = false
): Array<[number, number]> {
  const count = Math.max(3, Math.min(16, Math.round(sides)));
  const startAngle = -Math.PI / 2 + (flatTop ? Math.PI / count : 0);
  const raw: Array<[number, number]> = [];
  let minY = Infinity;
  let maxY = -Infinity;

  for (let i = 0; i < count; i++) {
    const ang = startAngle + (i * 2 * Math.PI) / count;
    const x = cx + r * Math.cos(ang);
    const y = cy + r * Math.sin(ang);
    raw.push([x, y]);
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }

  // Optically center vertically inside the 700x700 box so triangles/pentagons never sit high
  const shiftY = cy - (minY + maxY) / 2;
  return raw.map(([x, y]) => [x, y + shiftY]);
}

function generateStarVertices(
  pointsCount: number,
  innerRatio: number,
  cx = 350,
  cy = 350,
  rOut = 296
): Array<[number, number]> {
  const n = Math.max(3, Math.min(16, Math.round(pointsCount)));
  const rIn = rOut * Math.max(0.2, Math.min(0.85, innerRatio));
  const raw: Array<[number, number]> = [];
  let minY = Infinity;
  let maxY = -Infinity;

  for (let i = 0; i < n * 2; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / n;
    const rad = i % 2 === 0 ? rOut : rIn;
    const x = cx + rad * Math.cos(ang);
    const y = cy + rad * Math.sin(ang);
    raw.push([x, y]);
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }

  const shiftY = cy - (minY + maxY) / 2;
  return raw.map(([x, y]) => [x, y + shiftY]);
}

export function hasUniversalCustomShape(
  shapePreset: ShapePresetId,
  customShape: CustomSvgShape | null
): boolean {
  if (shapePreset === 'custom') return Boolean(customShape);
  return shapePreset !== 'default';
}

/**
 * Transforms a single 2D coordinate inside the 700x700 unit shape space through
 * the unit Flip H, Flip V, and Rotate matrix around pivot (350, 350).
 */
export function transformUnitLocalPoint(
  localX: number,
  localY: number,
  t: ObjectTransform | undefined
): { x: number; y: number } {
  if (!t) return { x: localX, y: localY };
  const sx = t.unitFlipH ? -1 : 1;
  const sy = t.unitFlipV ? -1 : 1;
  const rot = t.unitRotate || 0;
  if (rot === 0 && sx === 1 && sy === 1) {
    return { x: localX, y: localY };
  }
  const dx = (localX - 350) * sx;
  const dy = (localY - 350) * sy;
  const rad = (rot * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    x: 350 + dx * cos - dy * sin,
    y: 350 + dx * sin + dy * cos,
  };
}

/**
 * Builds the SVG transform string applied to a SINGLE Main Object unit inside 700x700 space
 * BEFORE radial/linear arraying.
 */
export function buildUnitShapeTransform(t: ObjectTransform | undefined): string {
  if (!t) return '';
  const sx = t.unitFlipH ? -1 : 1;
  const sy = t.unitFlipV ? -1 : 1;
  const rot = t.unitRotate || 0;
  if (rot === 0 && sx === 1 && sy === 1) return '';
  return `translate(350, 350) rotate(${rot.toFixed(2)}) scale(${sx}, ${sy}) translate(-350, -350)`;
}

/**
 * Builds the composition-level SVG transform for groupRotate / scale / offsetX / offsetY around (cx, cy).
 */
export function buildCompositionTransform(
  cx: number,
  cy: number,
  t: ObjectTransform | undefined
): string {
  if (!t) return '';
  const s = t.scale || 1;
  const rot = t.groupRotate || 0;
  const ox = t.offsetX || 0;
  const oy = t.offsetY || 0;
  if (rot === 0 && s === 1 && ox === 0 && oy === 0) return '';
  return `translate(${(cx + ox).toFixed(2)}, ${(cy + oy).toFixed(2)}) rotate(${rot.toFixed(2)}) scale(${s.toFixed(4)}) translate(${(-cx).toFixed(2)}, ${(-cy).toFixed(2)})`;
}

export function applyCompositionToPoint(
  px: number,
  py: number,
  cx: number,
  cy: number,
  t: ObjectTransform | undefined
): { x: number; y: number } {
  if (!t) return { x: px, y: py };
  const s = t.scale || 1;
  const rad = ((t.groupRotate || 0) * Math.PI) / 180;
  const dx = (px - cx) * s;
  const dy = (py - cy) * s;
  return {
    x: cx + (t.offsetX || 0) + dx * Math.cos(rad) - dy * Math.sin(rad),
    y: cy + (t.offsetY || 0) + dx * Math.sin(rad) + dy * Math.cos(rad),
  };
}

export interface ShapeStyleOptions {
  objectStyle?: ObjectStyleConfig | null;
  shapeGeometry?: ShapeGeometryConfig | null;
  strokePaint?: string;
  /** Render scale converting 700x700 unit space to canvas pixels (so stroke-width stays consistent). */
  scaleFactor?: number;
}

/**
 * Renders the raw 700x700 local-space geometry of ANY preset or uploaded Custom SVG,
 * supporting Solid, Line (Outline), and Fill + Stroke transformation + 5-color SVG lock.
 */
export function renderShapeIn700Space(
  shapePreset: ShapePresetId,
  customShape: CustomSvgShape | null,
  color: DerivedItemColor,
  fillPrimary?: string,
  fillSecondary?: string,
  unitTransform?: ObjectTransform,
  styleOpts?: ShapeStyleOptions
): string {
  const primary = fillPrimary ?? color.base;
  const secondary = fillSecondary ?? color.foldDark;
  const opAttr = color.opacity < 0.999 ? ` fill-opacity="${color.opacity.toFixed(3)}"` : '';

  const renderStyle = styleOpts?.objectStyle?.renderStyle ?? 'solid';
  const isOutline = renderStyle === 'outline';
  const isFilledStroke = renderStyle === 'filled-stroke';
  const targetCanvasSw = Math.max(1, Math.min(8, styleOpts?.objectStyle?.strokeWidth ?? 2.5));
  const effScale = Math.max(0.06, styleOpts?.scaleFactor ?? 0.25);
  const localSw = (targetCanvasSw / effScale).toFixed(2);
  const localSubSw = ((targetCanvasSw * 0.72) / effScale).toFixed(2);
  const strokePaint = styleOpts?.strokePaint ?? (isOutline ? primary : secondary);

  const mainPaintAttrs = isOutline
    ? `fill="none" stroke="${strokePaint}" stroke-width="${localSw}" stroke-linejoin="round" stroke-linecap="round"`
    : isFilledStroke
    ? `fill="${primary}"${opAttr} stroke="${strokePaint}" stroke-width="${localSw}" stroke-linejoin="round" stroke-linecap="round"`
    : `fill="${primary}"${opAttr}`;

  const foldPaintAttrs = isOutline
    ? `fill="none" stroke="${styleOpts?.strokePaint ? strokePaint : secondary}" stroke-width="${localSubSw}" stroke-linejoin="round" stroke-linecap="round"`
    : isFilledStroke
    ? `fill="${secondary}"${opAttr} stroke="${strokePaint}" stroke-width="${localSubSw}" stroke-linejoin="round" stroke-linecap="round"`
    : `fill="${secondary}"${opAttr}`;

  let raw = '';

  if (shapePreset === 'custom' && customShape) {
    const sx = 620 / Math.max(1, customShape.viewBoxWidth);
    const sy = 620 / Math.max(1, customShape.viewBoxHeight);
    const sUniform = Math.min(sx, sy);
    const ox = (700 - customShape.viewBoxWidth * sUniform) / 2;
    const oy = (700 - customShape.viewBoxHeight * sUniform) / 2;

    // 5-color limit rule: complex illustrations (> 5 colors) preserve original colors untouched!
    if (customShape.isRecolorable === false) {
      raw = `<g transform="translate(${ox.toFixed(2)}, ${oy.toFixed(2)}) scale(${sUniform.toFixed(4)})">${customShape.rawInnerSvg}</g>`;
    } else {
      let inner = customShape.rawInnerSvg;
      if (customShape.useColorReplace) {
        if (customShape.primarySourceColor) {
          const esc = customShape.primarySourceColor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          inner = inner.replace(new RegExp(esc, 'gi'), primary);
        }
        if (customShape.secondarySourceColor) {
          const esc = customShape.secondarySourceColor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          inner = inner.replace(new RegExp(esc, 'gi'), secondary);
        }
      } else if (customShape.colorOverrides && Object.keys(customShape.colorOverrides).length > 0) {
        inner = applySvgColorMap(inner, customShape.detectedColors ?? [], customShape.colorOverrides);
      }

      const customSw = (targetCanvasSw / Math.max(0.04, effScale * sUniform)).toFixed(2);
      if (isOutline) {
        // Convert recolorable custom shape fills into crisp vector outlines
        const outlinedInner = inner.replace(/fill="(?!none|transparent)[^"]*"/gi, 'fill="none"');
        raw = `<g transform="translate(${ox.toFixed(2)}, ${oy.toFixed(2)}) scale(${sUniform.toFixed(4)})" fill="none" stroke="${strokePaint}" stroke-width="${customSw}" stroke-linejoin="round" stroke-linecap="round">${outlinedInner}</g>`;
      } else if (isFilledStroke) {
        raw = `<g transform="translate(${ox.toFixed(2)}, ${oy.toFixed(2)}) scale(${sUniform.toFixed(4)})" fill="${primary}"${opAttr} stroke="${strokePaint}" stroke-width="${customSw}" stroke-linejoin="round" stroke-linecap="round">${inner}</g>`;
      } else {
        raw = `<g transform="translate(${ox.toFixed(2)}, ${oy.toFixed(2)}) scale(${sUniform.toFixed(4)})" fill="${primary}"${opAttr}>${inner}</g>`;
      }
    }
  } else {
    const geom: ShapeGeometryConfig = {
      ...DEFAULT_SHAPE_GEOMETRY,
      ...(styleOpts?.shapeGeometry ?? {}),
    };
    const crPct = Math.max(0, Math.min(100, geom.cornerRadius ?? 18));

    const renderPolyWithFacet = (
      pts: Array<[number, number]>,
      facetOpacity = 0.2
    ): string => {
      const mainD = buildRoundedPolygonPath(pts, crPct);
      if (isOutline) {
        return `<path d="${mainD}" ${mainPaintAttrs} />`;
      }
      const rightPts = clipPolygonRightHalf(pts, 350);
      const rightD = rightPts.length >= 3 ? buildRoundedPolygonPath(rightPts, crPct * 0.55) : '';
      return `
        <path d="${mainD}" ${mainPaintAttrs} />
        ${rightD ? `<path d="${rightD}" fill="${secondary}" fill-opacity="${(facetOpacity * color.opacity).toFixed(3)}" />` : ''}
      `;
    };

    switch (shapePreset) {
      case 'circle':
        raw = isOutline
          ? `<circle cx="350" cy="350" r="290" ${mainPaintAttrs} />`
          : `
            <circle cx="350" cy="350" r="290" ${mainPaintAttrs} />
            <path d="M 350 60 A 290 290 0 0 1 640 350 A 290 290 0 0 1 350 640 Z" fill="${secondary}" fill-opacity="${(0.16 * color.opacity).toFixed(3)}" />
          `;
        break;
      case 'square':
      case 'rounded-rect': {
        const rx = Math.max(0, Math.min(284, (crPct / 100) * 284));
        const rxStr = rx.toFixed(1);
        const facetD =
          rx > 1
            ? `M 350 66 H ${(634 - rx).toFixed(1)} A ${rxStr} ${rxStr} 0 0 1 634 ${(66 + rx).toFixed(1)} V ${(634 - rx).toFixed(1)} A ${rxStr} ${rxStr} 0 0 1 ${(634 - rx).toFixed(1)} 634 H 350 Z`
            : 'M 350 66 H 634 V 634 H 350 Z';
        raw = isOutline
          ? `<rect x="66" y="66" width="568" height="568" rx="${rxStr}" ${mainPaintAttrs} />`
          : `
            <rect x="66" y="66" width="568" height="568" rx="${rxStr}" ${mainPaintAttrs} />
            <path d="${facetD}" fill="${secondary}" fill-opacity="${(0.16 * color.opacity).toFixed(3)}" />
          `;
        break;
      }
      case 'squircle': {
        // Continuous superellipse handle tension controlled smoothly by cornerRadius (0=sharp, 55=squircle, 100=circle)
        const inset = 60;
        const max = 640;
        const cOff = 290 * (0.04 + (crPct / 100) * 0.72);
        const sqD = `M 350 ${inset} C ${(max - cOff).toFixed(1)} ${inset}, ${max} ${(inset + cOff).toFixed(1)}, ${max} 350 C ${max} ${(max - cOff).toFixed(1)}, ${(max - cOff).toFixed(1)} ${max}, 350 ${max} C ${(inset + cOff).toFixed(1)} ${max}, ${inset} ${(max - cOff).toFixed(1)}, ${inset} 350 C ${inset} ${(inset + cOff).toFixed(1)}, ${(inset + cOff).toFixed(1)} ${inset}, 350 ${inset} Z`;
        const sqRight = `M 350 ${inset} C ${(max - cOff).toFixed(1)} ${inset}, ${max} ${(inset + cOff).toFixed(1)}, ${max} 350 C ${max} ${(max - cOff).toFixed(1)}, ${(max - cOff).toFixed(1)} ${max}, 350 ${max} Z`;
        raw = isOutline
          ? `<path d="${sqD}" ${mainPaintAttrs} />`
          : `
            <path d="${sqD}" ${mainPaintAttrs} />
            <path d="${sqRight}" fill="${secondary}" fill-opacity="${(0.16 * color.opacity).toFixed(3)}" />
          `;
        break;
      }
      case 'pill': {
        const rx = Math.max(0, Math.min(210, (crPct / 100) * 210));
        const rxStr = rx.toFixed(1);
        const facetD =
          rx > 1
            ? `M 350 140 H ${(656 - rx).toFixed(1)} A ${rxStr} ${rxStr} 0 0 1 656 ${(140 + rx).toFixed(1)} V ${(560 - rx).toFixed(1)} A ${rxStr} ${rxStr} 0 0 1 ${(656 - rx).toFixed(1)} 560 H 350 Z`
            : 'M 350 140 H 656 V 560 H 350 Z';
        raw = isOutline
          ? `<rect x="44" y="140" width="612" height="420" rx="${rxStr}" ${mainPaintAttrs} />`
          : `
            <rect x="44" y="140" width="612" height="420" rx="${rxStr}" ${mainPaintAttrs} />
            <path d="${facetD}" fill="${secondary}" fill-opacity="${(0.18 * color.opacity).toFixed(3)}" />
          `;
        break;
      }
      case 'triangle':
      case 'pentagon':
      case 'hexagon':
      case 'octagon': {
        const defaultSides =
          shapePreset === 'triangle'
            ? 3
            : shapePreset === 'pentagon'
              ? 5
              : shapePreset === 'octagon'
                ? 8
                : 6;
        const sides = Math.max(3, Math.min(16, Math.round(geom.polygonSides || defaultSides)));
        const flatTop = shapePreset === 'octagon' && sides === 8;
        const pts = generateRegularPolygonVertices(sides, 350, 350, 294, flatTop);
        raw = renderPolyWithFacet(pts, 0.2);
        break;
      }
      case 'diamond': {
        const pts: Array<[number, number]> = [
          [350, 56],
          [644, 350],
          [350, 644],
          [56, 350],
        ];
        raw = renderPolyWithFacet(pts, 0.2);
        break;
      }
      case 'star': {
        const starPtsCount = Math.max(3, Math.min(16, Math.round(geom.starPoints || 5)));
        const innerRatio = Math.max(0.2, Math.min(0.85, geom.starInnerRatio ?? 0.44));
        const pts = generateStarVertices(starPtsCount, innerRatio, 350, 350, 296);
        raw = renderPolyWithFacet(pts, 0.2);
        break;
      }
      case 'parallelogram': {
        const pts: Array<[number, number]> = [
          [194, 94],
          [632, 94],
          [506, 606],
          [68, 606],
        ];
        raw = renderPolyWithFacet(pts, 0.18);
        break;
      }
      case 'trapezoid': {
        const pts: Array<[number, number]> = [
          [184, 86],
          [516, 86],
          [630, 604],
          [70, 604],
        ];
        raw = renderPolyWithFacet(pts, 0.2);
        break;
      }
      case 'chevron': {
        // Balanced directional chevron with generous hollow interior so icons never collide with the left V-notch
        const pts: Array<[number, number]> = [
          [94, 72],
          [454, 72],
          [626, 350],
          [454, 628],
          [94, 628],
          [232, 350],
        ];
        const chevPath = buildRoundedPolygonPath(pts, crPct);
        raw = isOutline
          ? `<path d="${chevPath}" ${mainPaintAttrs} />`
          : `
            <path d="${chevPath}" ${mainPaintAttrs} />
            <path d="${buildRoundedPolygonPath(
              [
                [320, 72],
                [454, 72],
                [626, 350],
                [462, 350],
              ],
              crPct * 0.45
            )}" fill="${secondary}" fill-opacity="${(0.22 * color.opacity).toFixed(3)}" />
          `;
        break;
      }
      case 'arrow': {
        const pts: Array<[number, number]> = [
          [72, 184],
          [360, 184],
          [360, 78],
          [636, 350],
          [360, 622],
          [360, 516],
          [72, 516],
        ];
        const arrowPath = buildRoundedPolygonPath(pts, crPct);
        raw = isOutline
          ? `<path d="${arrowPath}" ${mainPaintAttrs} />`
          : `
            <path d="${arrowPath}" ${mainPaintAttrs} />
            <path d="${buildRoundedPolygonPath(
              [
                [72, 184],
                [360, 184],
                [360, 78],
                [636, 350],
                [72, 350],
              ],
              crPct * 0.35
            )}" fill="${color.light}" fill-opacity="${(0.14 * color.opacity).toFixed(3)}" />
          `;
        break;
      }
      case 'shield': {
        const topR = Math.max(0, Math.min(110, (crPct / 100) * 110));
        const tipSoft = (crPct / 100) * 44;
        const shieldPath = `M ${(122 + topR).toFixed(1)} 62 L ${(578 - topR).toFixed(1)} 62 Q 578 62 578 ${(62 + topR).toFixed(1)} L 578 334 C 578 486, ${(470 + tipSoft).toFixed(1)} 584, 350 644 C ${(230 - tipSoft).toFixed(1)} 584, 122 486, 122 334 L 122 ${(62 + topR).toFixed(1)} Q 122 62 ${(122 + topR).toFixed(1)} 62 Z`;
        const shieldRight = `M 350 62 L ${(578 - topR).toFixed(1)} 62 Q 578 62 578 ${(62 + topR).toFixed(1)} L 578 334 C 578 486, ${(470 + tipSoft).toFixed(1)} 584, 350 644 Z`;
        raw = isOutline
          ? `<path d="${shieldPath}" ${mainPaintAttrs} />`
          : `
            <path d="${shieldPath}" ${mainPaintAttrs} />
            <path d="${shieldRight}" fill="${secondary}" fill-opacity="${(0.2 * color.opacity).toFixed(3)}" />
          `;
        break;
      }
      case 'teardrop': {
        const tipSpread = (crPct / 100) * 68;
        const dropD = `M 350 56 C ${(480 + tipSpread).toFixed(1)} ${(205 - tipSpread * 0.45).toFixed(1)}, 608 320, 608 440 C 608 564, 492 646, 350 646 C 208 646, 92 564, 92 440 C 92 320, ${(220 - tipSpread).toFixed(1)} ${(205 - tipSpread * 0.45).toFixed(1)}, 350 56 Z`;
        const dropR = `M 350 56 C ${(480 + tipSpread).toFixed(1)} ${(205 - tipSpread * 0.45).toFixed(1)}, 608 320, 608 440 C 608 564, 492 646, 350 646 Z`;
        raw = isOutline
          ? `<path d="${dropD}" ${mainPaintAttrs} />`
          : `
            <path d="${dropD}" ${mainPaintAttrs} />
            <path d="${dropR}" fill="${secondary}" fill-opacity="${(0.2 * color.opacity).toFixed(3)}" />
          `;
        break;
      }
      case 'main-shape':
      default:
        raw = `
          <path d="${MAIN_SHAPE_UNDERSIDE_PATH}" ${foldPaintAttrs} />
          <path d="${MAIN_SHAPE_FRONT_PATH}" ${mainPaintAttrs} />
        `;
        break;
    }
  }

  const unitTf = buildUnitShapeTransform(unitTransform);
  return unitTf ? `<g transform="${unitTf}">${raw}</g>` : raw;
}

/**
 * Places ANY custom/preset shape cleanly centered at (cx, cy) scaled to fit (width, height),
 * applying unit Flip H, Flip V, Rotate, and Solid / Line / Stroke style cleanly!
 */
export function renderPlacedCustomShape(opts: {
  shapePreset: ShapePresetId;
  customShape: CustomSvgShape | null;
  cx: number;
  cy: number;
  width: number;
  height: number;
  color: DerivedItemColor;
  transform?: ObjectTransform;
  fillPrimary?: string;
  fillSecondary?: string;
  preserveAspect?: boolean;
  objectStyle?: ObjectStyleConfig | null;
  shapeGeometry?: ShapeGeometryConfig | null;
  strokePaint?: string;
}): string {
  const {
    shapePreset,
    customShape,
    cx,
    cy,
    width,
    height,
    color,
    transform,
    fillPrimary,
    fillSecondary,
    preserveAspect = true,
    objectStyle,
    shapeGeometry,
    strokePaint,
  } = opts;

  const baseW = 580;
  const baseH = 580;
  let sx = width / baseW;
  let sy = height / baseH;
  if (preserveAspect) {
    const s = Math.min(sx, sy);
    sx = s;
    sy = s;
  }

  const effScale = Math.min(Math.abs(sx), Math.abs(sy));
  const inner = renderShapeIn700Space(
    shapePreset,
    customShape,
    color,
    fillPrimary,
    fillSecondary,
    transform,
    { objectStyle, shapeGeometry, strokePaint, scaleFactor: effScale }
  );
  const tf = `translate(${cx.toFixed(2)}, ${cy.toFixed(2)}) scale(${sx.toFixed(4)}, ${sy.toFixed(4)}) translate(-350, -350)`;

  return `<g transform="${tf}">${inner}</g>`;
}

/**
 * Returns the canvas-space optical center offset (dx, dy) for a placed shape so icons
 * sit cleanly inside asymmetric shapes (Chevron, Teardrop, Origami Ribbon) even when
 * flipped, rotated (horizontal/vertical/diagonal), or stretched.
 */
export function getPlacedShapeOpticalOffset(opts: {
  shapePreset: ShapePresetId;
  customShape: CustomSvgShape | null;
  width: number;
  height: number;
  preserveAspect?: boolean;
  transform?: ObjectTransform;
  shapeGeometry?: ShapeGeometryConfig | null;
}): { dx: number; dy: number } {
  const { shapePreset, customShape, width, height, preserveAspect = true, transform, shapeGeometry } = opts;
  let lx = 350;
  let ly = 350;

  if (shapePreset === 'chevron') {
    lx = 408;
    ly = 350;
  } else if (shapePreset === 'teardrop') {
    lx = 350;
    ly = 412;
  } else if (isPolygonShapePreset(shapePreset)) {
    const sides = shapeGeometry?.polygonSides ?? (shapePreset === 'triangle' ? 3 : shapePreset === 'pentagon' ? 5 : 6);
    lx = 350;
    ly = sides === 3 ? 416 : sides === 5 ? 364 : 350;
  } else if (shapePreset === 'star') {
    const pts = shapeGeometry?.starPoints ?? 5;
    lx = 350;
    ly = pts === 3 ? 396 : pts === 5 ? 366 : 350;
  } else if (shapePreset === 'trapezoid') {
    lx = 350;
    ly = 374;
  } else if (shapePreset === 'arrow') {
    lx = 326;
    ly = 350;
  } else if (shapePreset === 'shield') {
    lx = 350;
    ly = 326;
  } else if (shapePreset === 'main-shape') {
    lx = 358;
    ly = 310;
  } else if (shapePreset === 'custom' && customShape) {
    const sxU = 620 / Math.max(1, customShape.viewBoxWidth);
    const syU = 620 / Math.max(1, customShape.viewBoxHeight);
    const sUniform = Math.min(sxU, syU);
    const ox = (700 - customShape.viewBoxWidth * sUniform) / 2;
    const oy = (700 - customShape.viewBoxHeight * sUniform) / 2;
    lx = ox + customShape.opticalX * sUniform;
    ly = oy + customShape.opticalY * sUniform;
  }

  const pt = transformUnitLocalPoint(lx, ly, transform);
  const baseW = 580;
  const baseH = 580;
  let sx = width / baseW;
  let sy = height / baseH;
  if (preserveAspect) {
    const s = Math.min(sx, sy);
    sx = s;
    sy = s;
  }

  return {
    dx: (pt.x - 350) * sx,
    dy: (pt.y - 350) * sy,
  };
}

export interface CardBoxShapeInfo {
  id: CardBoxShapeId;
  label: string;
  desc: string;
}

export const CARD_BOX_SHAPES: CardBoxShapeInfo[] = [
  { id: 'rounded', label: 'Rounded Card', desc: 'Clean editorial rounded rectangle' },
  { id: 'sharp', label: 'Sharp Box', desc: 'Crisp zero-radius geometric frame' },
  { id: 'chamfer', label: 'Chamfer Cut', desc: 'Precision 45° beveled corners' },
  { id: 'pill', label: 'Soft Pill', desc: 'Deeply rounded stadium frame' },
  { id: 'speech-pointer', label: 'Callout Bubble', desc: 'Card with directional pointer toward node' },
  { id: 'ticket', label: 'Notched Ticket', desc: 'Side-notched editorial milestone card' },
  { id: 'accent-bar', label: 'Accent Header', desc: 'Card with bold colored top accent bar' },
  { id: 'minimal', label: 'Minimal Line', desc: 'Open frameless box with crisp accent rule' },
];

/**
 * Renders any geometric, editorial, or user-uploaded Custom SVG text box card frame
 * supporting Solid, Line (Outline), Fill + Stroke, and Borderless (None) modes.
 */
export function renderCardBoxShape(opts: {
  cardBox: CardBoxConfig;
  x: number;
  y: number;
  w: number;
  h: number;
  fillPaint: string;
  strokePaint: string;
  accentPaint: string;
  pointerDir?: 'down' | 'up' | 'none';
  isActive?: boolean;
  frameClass?: string;
}): string {
  const {
    cardBox,
    x,
    y,
    w,
    h,
    fillPaint,
    strokePaint,
    accentPaint,
    pointerDir = 'none',
    isActive = false,
    frameClass = '',
  } = opts;

  const cls = frameClass ? ` class="${frameClass}"` : '';
  const renderStyle = cardBox.renderStyle ?? 'filled-stroke';
  const baseSw = Math.max(0.5, Math.min(6, cardBox.strokeWidth ?? 1.4));
  const sw = isActive ? Math.max(2.2, baseSw) : baseSw;
  const effStroke = isActive ? '#2F5BFF' : strokePaint;
  const r = Math.max(0, Math.min(Math.min(w, h) / 2, cardBox.cornerRadius ?? 14));

  const fillAttr =
    renderStyle === 'outline' || renderStyle === 'none' ? 'none' : fillPaint;
  const strokeAttr =
    renderStyle === 'solid' && !isActive
      ? 'none'
      : renderStyle === 'none' && !isActive
        ? 'none'
        : effStroke;
  const strokeWAttr = strokeAttr === 'none' ? '0' : sw.toFixed(1);

  if (renderStyle === 'none') {
    return `<rect${cls} x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${r.toFixed(1)}" fill="transparent" stroke="${isActive ? '#2F5BFF' : 'none'}" stroke-width="${isActive ? '1.8' : '0'}" stroke-dasharray="${isActive ? '5 4' : ''}" />`;
  }

  // Custom uploaded SVG frame stretched gracefully into (x, y, w, h)
  if (cardBox.shape === 'custom' && cardBox.customShape) {
    const cs = cardBox.customShape;
    const sx = w / Math.max(1, cs.viewBoxWidth);
    const sy = h / Math.max(1, cs.viewBoxHeight);
    let inner = cs.rawInnerSvg;
    if (cs.isRecolorable !== false) {
      if (cs.useColorReplace) {
        if (cs.primarySourceColor) {
          const esc = cs.primarySourceColor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          inner = inner.replace(new RegExp(esc, 'gi'), renderStyle === 'outline' ? 'none' : fillPaint);
        }
        if (cs.secondarySourceColor) {
          const esc = cs.secondarySourceColor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          inner = inner.replace(new RegExp(esc, 'gi'), accentPaint);
        }
      } else if (cs.colorOverrides && Object.keys(cs.colorOverrides).length > 0) {
        inner = applySvgColorMap(inner, cs.detectedColors ?? [], cs.colorOverrides);
      }
      if (renderStyle === 'outline') {
        inner = inner.replace(/fill="(?!none|transparent)[^"]*"/gi, 'fill="none"');
      }
    }
    const localSw = (sw / Math.max(0.08, Math.min(sx, sy))).toFixed(2);
    const groupAttrs =
      cs.isRecolorable === false
        ? ''
        : renderStyle === 'outline'
          ? ` fill="none" stroke="${effStroke}" stroke-width="${localSw}" stroke-linejoin="round"`
          : renderStyle === 'filled-stroke'
            ? ` fill="${fillPaint}" stroke="${effStroke}" stroke-width="${localSw}" stroke-linejoin="round"`
            : ` fill="${fillPaint}"`;

    return `
      <g transform="translate(${x.toFixed(1)}, ${y.toFixed(1)}) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})"${groupAttrs}>${inner}</g>
      <rect${cls} x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="10" fill="transparent" stroke="${isActive ? '#2F5BFF' : 'none'}" stroke-width="${isActive ? '1.8' : '0'}" stroke-dasharray="${isActive ? '5 4' : ''}" />
    `;
  }

  switch (cardBox.shape) {
    case 'sharp':
      return `<rect${cls} x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="0" fill="${fillAttr}" stroke="${strokeAttr}" stroke-width="${strokeWAttr}" />`;

    case 'chamfer': {
      const c = Math.max(8, Math.min(22, r || 14));
      const d = `M ${(x + c).toFixed(1)} ${y.toFixed(1)} L ${(x + w - c).toFixed(1)} ${y.toFixed(1)} L ${(x + w).toFixed(1)} ${(y + c).toFixed(1)} L ${(x + w).toFixed(1)} ${(y + h - c).toFixed(1)} L ${(x + w - c).toFixed(1)} ${(y + h).toFixed(1)} L ${(x + c).toFixed(1)} ${(y + h).toFixed(1)} L ${x.toFixed(1)} ${(y + h - c).toFixed(1)} L ${x.toFixed(1)} ${(y + c).toFixed(1)} Z`;
      return `<path${cls} d="${d}" fill="${fillAttr}" stroke="${strokeAttr}" stroke-width="${strokeWAttr}" stroke-linejoin="round" />`;
    }

    case 'pill': {
      const pillR = Math.min(h / 2, Math.max(24, r * 1.8));
      return `<rect${cls} x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${pillR.toFixed(1)}" fill="${fillAttr}" stroke="${strokeAttr}" stroke-width="${strokeWAttr}" />`;
    }

    case 'speech-pointer': {
      const rr = Math.min(18, Math.max(8, r));
      const tailW = 14;
      const tailH = 10;
      const midX = x + w / 2;
      let d = '';
      if (pointerDir === 'down') {
        d = `M ${(x + rr).toFixed(1)} ${y.toFixed(1)} H ${(x + w - rr).toFixed(1)} Q ${(x + w).toFixed(1)} ${y.toFixed(1)} ${(x + w).toFixed(1)} ${(y + rr).toFixed(1)} V ${(y + h - rr).toFixed(1)} Q ${(x + w).toFixed(1)} ${(y + h).toFixed(1)} ${(x + w - rr).toFixed(1)} ${(y + h).toFixed(1)} H ${(midX + tailW / 2).toFixed(1)} L ${midX.toFixed(1)} ${(y + h + tailH).toFixed(1)} L ${(midX - tailW / 2).toFixed(1)} ${(y + h).toFixed(1)} H ${(x + rr).toFixed(1)} Q ${x.toFixed(1)} ${(y + h).toFixed(1)} ${x.toFixed(1)} ${(y + h - rr).toFixed(1)} V ${(y + rr).toFixed(1)} Q ${x.toFixed(1)} ${y.toFixed(1)} ${(x + rr).toFixed(1)} ${y.toFixed(1)} Z`;
      } else if (pointerDir === 'up') {
        d = `M ${(x + rr).toFixed(1)} ${y.toFixed(1)} H ${(midX - tailW / 2).toFixed(1)} L ${midX.toFixed(1)} ${(y - tailH).toFixed(1)} L ${(midX + tailW / 2).toFixed(1)} ${y.toFixed(1)} H ${(x + w - rr).toFixed(1)} Q ${(x + w).toFixed(1)} ${y.toFixed(1)} ${(x + w).toFixed(1)} ${(y + rr).toFixed(1)} V ${(y + h - rr).toFixed(1)} Q ${(x + w).toFixed(1)} ${(y + h).toFixed(1)} ${(x + w - rr).toFixed(1)} ${(y + h).toFixed(1)} H ${(x + rr).toFixed(1)} Q ${x.toFixed(1)} ${(y + h).toFixed(1)} ${x.toFixed(1)} ${(y + h - rr).toFixed(1)} V ${(y + rr).toFixed(1)} Q ${x.toFixed(1)} ${y.toFixed(1)} ${(x + rr).toFixed(1)} ${y.toFixed(1)} Z`;
      } else {
        return `<rect${cls} x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${rr.toFixed(1)}" fill="${fillAttr}" stroke="${strokeAttr}" stroke-width="${strokeWAttr}" />`;
      }
      return `<path${cls} d="${d}" fill="${fillAttr}" stroke="${strokeAttr}" stroke-width="${strokeWAttr}" stroke-linejoin="round" />`;
    }

    case 'ticket': {
      const rr = Math.min(14, Math.max(6, r));
      const nr = 7;
      const ny = y + h / 2;
      const d = `M ${(x + rr).toFixed(1)} ${y.toFixed(1)} H ${(x + w - rr).toFixed(1)} Q ${(x + w).toFixed(1)} ${y.toFixed(1)} ${(x + w).toFixed(1)} ${(y + rr).toFixed(1)} V ${(ny - nr).toFixed(1)} A ${nr} ${nr} 0 0 0 ${(x + w).toFixed(1)} ${(ny + nr).toFixed(1)} V ${(y + h - rr).toFixed(1)} Q ${(x + w).toFixed(1)} ${(y + h).toFixed(1)} ${(x + w - rr).toFixed(1)} ${(y + h).toFixed(1)} H ${(x + rr).toFixed(1)} Q ${x.toFixed(1)} ${(y + h).toFixed(1)} ${x.toFixed(1)} ${(y + h - rr).toFixed(1)} V ${(ny + nr).toFixed(1)} A ${nr} ${nr} 0 0 0 ${x.toFixed(1)} ${(ny - nr).toFixed(1)} V ${(y + rr).toFixed(1)} Q ${x.toFixed(1)} ${y.toFixed(1)} ${(x + rr).toFixed(1)} ${y.toFixed(1)} Z`;
      return `<path${cls} d="${d}" fill="${fillAttr}" stroke="${strokeAttr}" stroke-width="${strokeWAttr}" stroke-linejoin="round" />`;
    }

    case 'accent-bar': {
      const barH = 5;
      const rr = Math.min(18, Math.max(6, r));
      const barPath = `M ${(x + rr).toFixed(1)} ${y.toFixed(1)} H ${(x + w - rr).toFixed(1)} Q ${(x + w).toFixed(1)} ${y.toFixed(1)} ${(x + w).toFixed(1)} ${(y + barH).toFixed(1)} H ${x.toFixed(1)} Q ${x.toFixed(1)} ${y.toFixed(1)} ${(x + rr).toFixed(1)} ${y.toFixed(1)} Z`;
      return `
        <rect${cls} x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${rr.toFixed(1)}" fill="${fillAttr}" stroke="${strokeAttr}" stroke-width="${strokeWAttr}" />
        <path d="${barPath}" fill="${accentPaint}" />
      `;
    }

    case 'minimal': {
      const lineY = pointerDir === 'down' ? y + h : y;
      return `
        <rect${cls} x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="8" fill="${renderStyle === 'outline' ? 'transparent' : fillAttr}" fill-opacity="${renderStyle === 'solid' ? '0.45' : '0'}" stroke="${isActive ? '#2F5BFF' : 'none'}" stroke-width="${isActive ? '1.6' : '0'}" stroke-dasharray="${isActive ? '5 4' : ''}" />
        <line x1="${(x + 12).toFixed(1)}" y1="${lineY.toFixed(1)}" x2="${(x + w - 12).toFixed(1)}" y2="${lineY.toFixed(1)}" stroke="${accentPaint}" stroke-width="${Math.max(2, sw).toFixed(1)}" stroke-linecap="round" />
      `;
    }

    case 'rounded':
    default:
      return `<rect${cls} x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${r.toFixed(1)}" fill="${fillAttr}" stroke="${strokeAttr}" stroke-width="${strokeWAttr}" />`;
  }
}

export interface BadgeBoxShapeInfo {
  id: BadgeBoxShapeId;
  label: string;
  desc: string;
}

export const BADGE_BOX_SHAPES: BadgeBoxShapeInfo[] = [
  { id: 'pill', label: 'Capsule Pill', desc: 'Classic rounded capsule badge' },
  { id: 'circle', label: 'Circle', desc: 'Symmetrical circular badge' },
  { id: 'rounded', label: 'Rounded Box', desc: 'Soft rounded square badge' },
  { id: 'sharp', label: 'Sharp Square', desc: 'Crisp zero-radius editorial badge' },
  { id: 'diamond', label: 'Diamond', desc: '45° rotated geometric diamond' },
  { id: 'hexagon', label: 'Hexagon', desc: 'Precision six-sided badge' },
  { id: 'shield', label: 'Shield Tag', desc: 'Pointed bottom crest badge' },
  { id: 'ribbon', label: 'Chevron Tag', desc: 'Directional arrow flag badge' },
];

export const DEFAULT_BADGE_BOX: BadgeBoxConfig = {
  shape: 'pill',
  renderStyle: 'solid',
  strokeWidth: 1.6,
  scale: 1,
  strokePaint: null,
  customShape: null,
};

/**
 * Computes responsive width & height for any step number badge shape.
 */
export function computeBadgeBoxDims(
  badgeBox: BadgeBoxConfig | undefined,
  badgeStr: string,
  numFontSize: number
): { w: number; h: number } {
  const cfg = badgeBox ?? DEFAULT_BADGE_BOX;
  const sc = Math.max(0.75, Math.min(1.6, cfg.scale ?? 1));
  const baseH = Math.max(20, numFontSize + 9) * sc;
  const textW = Math.max(28, badgeStr.length * (numFontSize * 0.66) + 14) * sc;

  switch (cfg.shape) {
    case 'circle': {
      const d = Math.max(baseH + 4, textW * 0.86);
      return { w: d, h: d };
    }
    case 'diamond': {
      const d = Math.max(baseH + 8, textW * 0.94);
      return { w: d, h: d };
    }
    case 'hexagon': {
      const d = Math.max(baseH + 6, textW * 0.92);
      return { w: d, h: d };
    }
    case 'shield': {
      const d = Math.max(baseH + 5, textW * 0.88);
      return { w: d, h: d * 1.1 };
    }
    case 'rounded':
    case 'sharp': {
      const h = Math.max(baseH + 2, 22 * sc);
      const w = Math.max(h, textW);
      return { w, h };
    }
    case 'ribbon': {
      return { w: textW + 10 * sc, h: baseH };
    }
    case 'custom': {
      const cs = cfg.customShape;
      if (cs && cs.viewBoxWidth > 0 && cs.viewBoxHeight > 0) {
        const aspect = Math.max(0.5, Math.min(2.4, cs.viewBoxWidth / cs.viewBoxHeight));
        const h = Math.max(baseH + 4, 24 * sc);
        const w = Math.max(textW, h * aspect);
        return { w, h };
      }
      return { w: textW, h: baseH };
    }
    case 'pill':
    default:
      return { w: textW, h: baseH };
  }
}

/**
 * Renders the background vector shape for step number badges (01, 02, ...)
 * supporting 8 built-in shapes + uploaded Custom SVG + Solid / Line (Outline) / Fill+Stroke / None modes.
 */
export function renderBadgeBoxShape(opts: {
  badgeBox: BadgeBoxConfig | undefined;
  x: number;
  y: number;
  w: number;
  h: number;
  fillPaint: string;
  strokePaint: string;
  fillOpacity?: number;
}): string {
  const cfg = opts.badgeBox ?? DEFAULT_BADGE_BOX;
  const { x, y, w, h, fillPaint, strokePaint, fillOpacity = 1 } = opts;
  const renderStyle = cfg.renderStyle ?? 'solid';
  if (renderStyle === 'none') return '';

  const sw = Math.max(0.8, Math.min(4, cfg.strokeWidth ?? 1.6));
  const fillAttr = renderStyle === 'outline' ? 'none' : fillPaint;
  const opAttr =
    renderStyle !== 'outline' && fillOpacity < 0.999
      ? ` fill-opacity="${fillOpacity.toFixed(2)}"`
      : '';
  const strokeAttr =
    renderStyle === 'outline' || renderStyle === 'filled-stroke' ? strokePaint : 'none';
  const strokeWAttr = strokeAttr === 'none' ? '' : ` stroke-width="${sw.toFixed(1)}"`;

  if (cfg.shape === 'custom' && cfg.customShape) {
    const cs = cfg.customShape;
    const sx = w / Math.max(1, cs.viewBoxWidth);
    const sy = h / Math.max(1, cs.viewBoxHeight);
    let inner = cs.rawInnerSvg;
    if (cs.isRecolorable !== false) {
      if (cs.useColorReplace) {
        if (cs.primarySourceColor) {
          const esc = cs.primarySourceColor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          inner = inner.replace(
            new RegExp(esc, 'gi'),
            renderStyle === 'outline' ? 'none' : fillPaint
          );
        }
        if (cs.secondarySourceColor) {
          const esc = cs.secondarySourceColor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          inner = inner.replace(new RegExp(esc, 'gi'), strokePaint);
        }
      } else if (cs.colorOverrides && Object.keys(cs.colorOverrides).length > 0) {
        inner = applySvgColorMap(inner, cs.detectedColors ?? [], cs.colorOverrides);
      }
      if (renderStyle === 'outline') {
        inner = inner.replace(/fill="(?!none|transparent)[^"]*"/gi, 'fill="none"');
      }
    }
    const localSw = (sw / Math.max(0.06, Math.min(sx, sy))).toFixed(2);
    const groupAttrs =
      cs.isRecolorable === false
        ? ''
        : renderStyle === 'outline'
          ? ` fill="none" stroke="${strokePaint}" stroke-width="${localSw}" stroke-linejoin="round"`
          : renderStyle === 'filled-stroke'
            ? ` fill="${fillPaint}"${opAttr} stroke="${strokePaint}" stroke-width="${localSw}" stroke-linejoin="round"`
            : ` fill="${fillPaint}"${opAttr}`;

    return `<g transform="translate(${x.toFixed(1)}, ${y.toFixed(1)}) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})"${groupAttrs}>${inner}</g>`;
  }

  const cx = x + w / 2;
  const cy = y + h / 2;

  switch (cfg.shape) {
    case 'circle': {
      const r = Math.min(w, h) / 2;
      return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="${fillAttr}"${opAttr} stroke="${strokeAttr}"${strokeWAttr} />`;
    }

    case 'rounded': {
      const r = Math.min(6, Math.min(w, h) * 0.24);
      return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${r.toFixed(1)}" fill="${fillAttr}"${opAttr} stroke="${strokeAttr}"${strokeWAttr} />`;
    }

    case 'sharp':
      return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="0" fill="${fillAttr}"${opAttr} stroke="${strokeAttr}"${strokeWAttr} />`;

    case 'diamond': {
      const d = `M ${cx.toFixed(1)} ${y.toFixed(1)} L ${(x + w).toFixed(1)} ${cy.toFixed(1)} L ${cx.toFixed(1)} ${(y + h).toFixed(1)} L ${x.toFixed(1)} ${cy.toFixed(1)} Z`;
      return `<path d="${d}" fill="${fillAttr}"${opAttr} stroke="${strokeAttr}"${strokeWAttr} stroke-linejoin="round" />`;
    }

    case 'hexagon': {
      const rx = w / 2;
      const ry = h / 2;
      const pts = [
        `${cx.toFixed(1)},${(cy - ry).toFixed(1)}`,
        `${(cx + rx * 0.88).toFixed(1)},${(cy - ry * 0.5).toFixed(1)}`,
        `${(cx + rx * 0.88).toFixed(1)},${(cy + ry * 0.5).toFixed(1)}`,
        `${cx.toFixed(1)},${(cy + ry).toFixed(1)}`,
        `${(cx - rx * 0.88).toFixed(1)},${(cy + ry * 0.5).toFixed(1)}`,
        `${(cx - rx * 0.88).toFixed(1)},${(cy - ry * 0.5).toFixed(1)}`,
      ].join(' ');
      return `<polygon points="${pts}" fill="${fillAttr}"${opAttr} stroke="${strokeAttr}"${strokeWAttr} stroke-linejoin="round" />`;
    }

    case 'shield': {
      const rr = Math.min(5, w * 0.16);
      const midY = y + h * 0.66;
      const d = `M ${(x + rr).toFixed(1)} ${y.toFixed(1)} H ${(x + w - rr).toFixed(1)} Q ${(x + w).toFixed(1)} ${y.toFixed(1)} ${(x + w).toFixed(1)} ${(y + rr).toFixed(1)} V ${midY.toFixed(1)} L ${cx.toFixed(1)} ${(y + h).toFixed(1)} L ${x.toFixed(1)} ${midY.toFixed(1)} V ${(y + rr).toFixed(1)} Q ${x.toFixed(1)} ${y.toFixed(1)} ${(x + rr).toFixed(1)} ${y.toFixed(1)} Z`;
      return `<path d="${d}" fill="${fillAttr}"${opAttr} stroke="${strokeAttr}"${strokeWAttr} stroke-linejoin="round" />`;
    }

    case 'ribbon': {
      const tip = Math.min(8, w * 0.2);
      const d = `M ${x.toFixed(1)} ${y.toFixed(1)} H ${(x + w - tip).toFixed(1)} L ${(x + w).toFixed(1)} ${cy.toFixed(1)} L ${(x + w - tip).toFixed(1)} ${(y + h).toFixed(1)} H ${x.toFixed(1)} L ${(x + tip * 0.55).toFixed(1)} ${cy.toFixed(1)} Z`;
      return `<path d="${d}" fill="${fillAttr}"${opAttr} stroke="${strokeAttr}"${strokeWAttr} stroke-linejoin="round" />`;
    }

    case 'pill':
    default:
      return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${(h / 2).toFixed(1)}" fill="${fillAttr}"${opAttr} stroke="${strokeAttr}"${strokeWAttr} />`;
  }
}
