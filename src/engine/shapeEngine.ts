import {
  BadgeBoxConfig,
  BadgeBoxShapeId,
  CardBoxConfig,
  CardBoxShapeId,
  CustomSvgShape,
  ObjectStyleConfig,
  ObjectTransform,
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
        raw = isOutline
          ? `<rect x="66" y="66" width="568" height="568" rx="14" ${mainPaintAttrs} />`
          : `
            <rect x="66" y="66" width="568" height="568" rx="14" ${mainPaintAttrs} />
            <polygon points="350,66 634,66 634,634 350,634" fill="${secondary}" fill-opacity="${(0.16 * color.opacity).toFixed(3)}" />
          `;
        break;
      case 'rounded-rect':
        raw = isOutline
          ? `<rect x="66" y="66" width="568" height="568" rx="116" ${mainPaintAttrs} />`
          : `
            <rect x="66" y="66" width="568" height="568" rx="116" ${mainPaintAttrs} />
            <path d="M 350 66 H 518 A 116 116 0 0 1 634 182 V 518 A 116 116 0 0 1 518 634 H 350 Z" fill="${secondary}" fill-opacity="${(0.16 * color.opacity).toFixed(3)}" />
          `;
        break;
      case 'squircle':
        raw = isOutline
          ? `<path d="M 350 60 C 570 60, 640 130, 640 350 C 640 570, 570 640, 350 640 C 130 640, 60 570, 60 350 C 60 130, 130 60, 350 60 Z" ${mainPaintAttrs} />`
          : `
            <path d="M 350 60 C 570 60, 640 130, 640 350 C 640 570, 570 640, 350 640 C 130 640, 60 570, 60 350 C 60 130, 130 60, 350 60 Z" ${mainPaintAttrs} />
            <path d="M 350 96 C 535 96, 604 165, 604 350 C 604 420, 586 485, 550 532 C 566 472, 562 250, 350 135 Z" fill="${color.light}" fill-opacity="${(0.18 * color.opacity).toFixed(3)}" />
          `;
        break;
      case 'pill':
        raw = isOutline
          ? `<rect x="44" y="140" width="612" height="420" rx="210" ${mainPaintAttrs} />`
          : `
            <rect x="44" y="140" width="612" height="420" rx="210" ${mainPaintAttrs} />
            <path d="M 350 140 H 446 A 210 210 0 0 1 656 350 A 210 210 0 0 1 446 560 H 350 Z" fill="${secondary}" fill-opacity="${(0.18 * color.opacity).toFixed(3)}" />
          `;
        break;
      case 'triangle': {
        const triPath =
          'M 326 86 Q 350 48 374 86 L 620 554 Q 642 596 594 596 L 106 596 Q 58 596 80 554 Z';
        const triRight = 'M 350 62 Q 362 66 374 86 L 620 554 Q 642 596 594 596 L 350 596 Z';
        raw = isOutline
          ? `<path d="${triPath}" ${mainPaintAttrs} />`
          : `
            <path d="${triPath}" ${mainPaintAttrs} />
            <path d="${triRight}" fill="${secondary}" fill-opacity="${(0.2 * color.opacity).toFixed(3)}" />
          `;
        break;
      }
      case 'diamond': {
        const diaPath =
          'M 328 70 Q 350 48 372 70 L 630 328 Q 652 350 630 372 L 372 630 Q 350 652 328 630 L 70 372 Q 48 350 70 328 Z';
        const diaRight =
          'M 350 56 Q 362 58 372 70 L 630 328 Q 652 350 630 372 L 372 630 Q 362 642 350 644 Z';
        raw = isOutline
          ? `<path d="${diaPath}" ${mainPaintAttrs} />`
          : `
            <path d="${diaPath}" ${mainPaintAttrs} />
            <path d="${diaRight}" fill="${secondary}" fill-opacity="${(0.2 * color.opacity).toFixed(3)}" />
          `;
        break;
      }
      case 'pentagon': {
        // Centered regular pentagon around (350, 360), R = 292
        const pentPath =
          'M 328 76 Q 350 60 372 76 L 608 248 Q 630 264 622 290 L 532 568 Q 524 594 496 594 L 204 594 Q 176 594 168 568 L 78 290 Q 70 264 92 248 Z';
        const pentRight =
          'M 350 66 Q 362 68 372 76 L 608 248 Q 630 264 622 290 L 532 568 Q 524 594 496 594 L 350 594 Z';
        raw = isOutline
          ? `<path d="${pentPath}" ${mainPaintAttrs} />`
          : `
            <path d="${pentPath}" ${mainPaintAttrs} />
            <path d="${pentRight}" fill="${secondary}" fill-opacity="${(0.2 * color.opacity).toFixed(3)}" />
          `;
        break;
      }
      case 'hexagon': {
        // Mathematically centered regular pointy-top hexagon around (350, 350), R = 296
        const hexPath =
          'M 326 68 Q 350 54 374 68 L 582 188 Q 606 202 606 230 L 606 470 Q 606 498 582 512 L 374 632 Q 350 646 326 632 L 118 512 Q 94 498 94 470 L 94 230 Q 94 202 118 188 Z';
        const hexRightFacet =
          'M 350 54 Q 362 54 374 68 L 582 188 Q 606 202 606 230 L 606 470 Q 606 498 582 512 L 374 632 Q 362 646 350 646 Z';
        raw = isOutline
          ? `<path d="${hexPath}" ${mainPaintAttrs} />`
          : `
            <path d="${hexPath}" ${mainPaintAttrs} />
            <path d="${hexRightFacet}" fill="${secondary}" fill-opacity="${(0.22 * color.opacity).toFixed(3)}" />
          `;
        break;
      }
      case 'octagon': {
        const octPath =
          'M 232 64 L 468 64 L 636 232 L 636 468 L 468 636 L 232 636 L 64 468 L 64 232 Z';
        const octRight = 'M 350 64 L 468 64 L 636 232 L 636 468 L 468 636 L 350 636 Z';
        raw = isOutline
          ? `<path d="${octPath}" ${mainPaintAttrs} />`
          : `
            <path d="${octPath}" ${mainPaintAttrs} />
            <path d="${octRight}" fill="${secondary}" fill-opacity="${(0.2 * color.opacity).toFixed(3)}" />
          `;
        break;
      }
      case 'star': {
        // Regular 5-pointed star centered at (350, 362), R_out=298, R_in=132
        const starPath =
          'M 350 64 L 427 254 L 633 270 L 475 403 L 525 603 L 350 494 L 175 603 L 225 403 L 67 270 L 273 254 Z';
        const starRight =
          'M 350 64 L 427 254 L 633 270 L 475 403 L 525 603 L 350 494 Z';
        raw = isOutline
          ? `<path d="${starPath}" ${mainPaintAttrs} />`
          : `
            <path d="${starPath}" ${mainPaintAttrs} />
            <path d="${starRight}" fill="${secondary}" fill-opacity="${(0.2 * color.opacity).toFixed(3)}" />
          `;
        break;
      }
      case 'parallelogram': {
        const paraPath =
          'M 186 112 Q 194 94 218 94 L 606 94 Q 634 94 624 122 L 514 588 Q 506 606 482 606 L 94 606 Q 66 606 76 578 Z';
        const paraRight =
          'M 412 94 L 606 94 Q 634 94 624 122 L 514 588 Q 506 606 482 606 L 288 606 Z';
        raw = isOutline
          ? `<path d="${paraPath}" ${mainPaintAttrs} />`
          : `
            <path d="${paraPath}" ${mainPaintAttrs} />
            <path d="${paraRight}" fill="${secondary}" fill-opacity="${(0.18 * color.opacity).toFixed(3)}" />
          `;
        break;
      }
      case 'trapezoid': {
        const trapPath =
          'M 178 104 Q 186 86 212 86 L 488 86 Q 514 86 522 104 L 626 576 Q 634 604 602 604 L 98 604 Q 66 604 74 576 Z';
        const trapRight =
          'M 350 86 L 488 86 Q 514 86 522 104 L 626 576 Q 634 604 602 604 L 350 604 Z';
        raw = isOutline
          ? `<path d="${trapPath}" ${mainPaintAttrs} />`
          : `
            <path d="${trapPath}" ${mainPaintAttrs} />
            <path d="${trapRight}" fill="${secondary}" fill-opacity="${(0.2 * color.opacity).toFixed(3)}" />
          `;
        break;
      }
      case 'chevron': {
        // Balanced directional chevron with generous hollow interior so icons never collide with the left V-notch
        const chevPath =
          'M 94 102 Q 94 72 126 72 L 434 72 Q 456 72 470 90 L 618 326 Q 634 350 618 374 L 470 610 Q 456 628 434 628 L 126 628 Q 94 628 94 598 L 222 374 Q 238 350 222 326 Z';
        raw = isOutline
          ? `<path d="${chevPath}" ${mainPaintAttrs} />`
          : `
            <path d="${chevPath}" ${mainPaintAttrs} />
            <path d="M 434 72 Q 456 72 470 90 L 618 326 Q 634 350 618 374 L 462 374 L 314 72 Z" fill="${secondary}" fill-opacity="${(0.24 * color.opacity).toFixed(3)}" />
          `;
        break;
      }
      case 'arrow': {
        // Bold horizontal directional arrow block with generous center body for icons
        const arrowPath =
          'M 72 214 Q 72 184 102 184 L 360 184 L 360 98 Q 360 72 384 88 L 624 328 Q 644 350 624 372 L 384 612 Q 360 628 360 602 L 360 516 L 102 516 Q 72 516 72 486 Z';
        const arrowTop =
          'M 360 98 Q 360 72 384 88 L 624 328 Q 644 350 624 350 L 72 350 L 72 214 Q 72 184 102 184 L 360 184 Z';
        raw = isOutline
          ? `<path d="${arrowPath}" ${mainPaintAttrs} />`
          : `
            <path d="${arrowPath}" ${mainPaintAttrs} />
            <path d="${arrowTop}" fill="${color.light}" fill-opacity="${(0.14 * color.opacity).toFixed(3)}" />
          `;
        break;
      }
      case 'shield': {
        const shieldPath =
          'M 122 86 Q 122 62 152 62 L 548 62 Q 578 62 578 86 L 578 334 C 578 486, 470 584, 350 644 C 230 584, 122 486, 122 334 Z';
        const shieldRight =
          'M 350 62 L 548 62 Q 578 62 578 86 L 578 334 C 578 486, 470 584, 350 644 Z';
        raw = isOutline
          ? `<path d="${shieldPath}" ${mainPaintAttrs} />`
          : `
            <path d="${shieldPath}" ${mainPaintAttrs} />
            <path d="${shieldRight}" fill="${secondary}" fill-opacity="${(0.2 * color.opacity).toFixed(3)}" />
          `;
        break;
      }
      case 'teardrop':
        raw = isOutline
          ? `<path d="M 350 56 C 480 205, 608 320, 608 440 C 608 564, 492 646, 350 646 C 208 646, 92 564, 92 440 C 92 320, 220 205, 350 56 Z" ${mainPaintAttrs} />`
          : `
            <path d="M 350 56 C 480 205, 608 320, 608 440 C 608 564, 492 646, 350 646 C 208 646, 92 564, 92 440 C 92 320, 220 205, 350 56 Z" ${mainPaintAttrs} />
            <path d="M 350 56 C 480 205, 608 320, 608 440 C 608 564, 492 646, 350 646 Z" fill="${secondary}" fill-opacity="${(0.2 * color.opacity).toFixed(3)}" />
          `;
        break;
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
    { objectStyle, strokePaint, scaleFactor: effScale }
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
}): { dx: number; dy: number } {
  const { shapePreset, customShape, width, height, preserveAspect = true, transform } = opts;
  let lx = 350;
  let ly = 350;

  if (shapePreset === 'chevron') {
    lx = 408;
    ly = 350;
  } else if (shapePreset === 'teardrop') {
    lx = 350;
    ly = 412;
  } else if (shapePreset === 'triangle') {
    lx = 350;
    ly = 428;
  } else if (shapePreset === 'pentagon') {
    lx = 350;
    ly = 368;
  } else if (shapePreset === 'star') {
    lx = 350;
    ly = 368;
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
