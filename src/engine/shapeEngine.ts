import {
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
  { id: 'default', label: 'Template Default', desc: 'Native geometry for each template' },
  { id: 'main-shape', label: 'Origami Ribbon', desc: 'Signature folded vector ribbon' },
  { id: 'squircle', label: 'Squircle Gem', desc: 'Soft rounded superellipse' },
  { id: 'hexagon', label: 'Hexagon Shield', desc: 'Precision geometric hexagon' },
  { id: 'chevron', label: 'Chevron Blade', desc: 'Directional arrow blade' },
  { id: 'teardrop', label: 'Teardrop Pin', desc: 'Organic precision teardrop' },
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
      case 'squircle':
        raw = isOutline
          ? `<path d="M 350 60 C 570 60, 640 130, 640 350 C 640 570, 570 640, 350 640 C 130 640, 60 570, 60 350 C 60 130, 130 60, 350 60 Z" ${mainPaintAttrs} />`
          : `
            <path d="M 350 60 C 570 60, 640 130, 640 350 C 640 570, 570 640, 350 640 C 130 640, 60 570, 60 350 C 60 130, 130 60, 350 60 Z" ${mainPaintAttrs} />
            <path d="M 350 96 C 535 96, 604 165, 604 350 C 604 420, 586 485, 550 532 C 566 472, 562 250, 350 135 Z" fill="${color.light}" fill-opacity="${(0.18 * color.opacity).toFixed(3)}" />
          `;
        break;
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
      case 'chevron':
        raw = isOutline
          ? `<path d="M 150 95 Q 150 65 180 65 L 400 65 Q 422 65 436 82 L 622 325 Q 638 350 622 375 L 436 618 Q 422 635 400 635 L 180 635 Q 150 635 150 605 L 308 375 Q 324 350 308 325 Z" ${mainPaintAttrs} />`
          : `
            <path d="M 150 95 Q 150 65 180 65 L 400 65 Q 422 65 436 82 L 622 325 Q 638 350 622 375 L 436 618 Q 422 635 400 635 L 180 635 Q 150 635 150 605 L 308 375 Q 324 350 308 325 Z" ${mainPaintAttrs} />
            <path d="M 400 65 Q 422 65 436 82 L 622 325 Q 638 350 622 375 L 470 375 L 305 65 Z" fill="${secondary}" fill-opacity="${(0.24 * color.opacity).toFixed(3)}" />
          `;
        break;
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
