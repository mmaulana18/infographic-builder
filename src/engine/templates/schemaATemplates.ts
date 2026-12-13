import {
  CanvasTheme,
  DerivedItemColor,
  getContrastText,
  hexToRgb,
  resolveItemFill,
  resolveObjectRenderAttrs,
  resolvePaintSpec,
} from '../colorEngine';
import { renderSvgIcon } from '../icons';
import {
  escapeXml,
  MAIN_SHAPE_OPTICAL_CENTER,
  PINWHEEL_TABLE,
  relaxYs,
  transformPinwheelPoint,
  wrapText,
  wrapTextAuto,
} from '../layoutMath';
import {
  applyCompositionToPoint,
  buildCompositionTransform,
  computeBadgeBoxDims,
  DEFAULT_TRANSFORM,
  getPlacedShapeOpticalOffset,
  hasUniversalCustomShape,
  renderBadgeBoxShape,
  renderCardBoxShape,
  renderPlacedCustomShape,
  renderShapeIn700Space,
  transformUnitLocalPoint,
} from '../shapeEngine';
import { CardBoxConfig, InfographicState, ObjectTransform } from '../../types/infographic';
import {
  applyTextCase,
  CalloutSpec,
  getSvgFontStack,
  hitAttr,
  LayoutBounds,
  renderConnectorPath,
  renderDeleteBadge,
  renderEditorialCallout,
  renderNodeResizeHandles,
  renderShapeMarkerContent,
  resolveItemPaints,
  shouldShowMarkerIn,
} from './chrome';

export interface TemplateRenderResult {
  defs: string;
  body: string;
}

function wrapCompositionGroup(
  bounds: LayoutBounds,
  t: ObjectTransform,
  innerBody: string
): string {
  const cx = bounds.width / 2;
  const cy = bounds.contentTop + bounds.contentHeight / 2;
  const tf = buildCompositionTransform(cx, cy, t);
  return tf ? `<g transform="${tf}">${innerBody}</g>` : innerBody;
}

function connectorDashAttr(style: InfographicState['connector']['style'], sw: number): string {
  if (style === 'dashed') return ` stroke-dasharray="${(sw * 4).toFixed(1)} ${(sw * 2.8).toFixed(1)}"`;
  if (style === 'dotted') return ` stroke-dasharray="1.5 ${(sw * 3).toFixed(1)}" stroke-linecap="round"`;
  return '';
}

function textStyleAttrs(typo: InfographicState['typography']): {
  titleStyle: string;
  bodyStyle: string;
  titleWeight: number;
} {
  const titleStyle = `${typo.titleItalic ? ' font-style="italic"' : ''}${typo.titleUnderline ? ' text-decoration="underline"' : ''}`;
  const bodyStyle = typo.bodyItalic ? ' font-style="italic"' : '';
  const titleWeight = Math.min(800, Math.max(600, typo.titleWeight));
  return { titleStyle, bodyStyle, titleWeight };
}

/**
 * 1. FLAGSHIP: Pinwheel Origami
 */
export function renderPinwheel(
  state: InfographicState,
  bounds: LayoutBounds,
  palette: DerivedItemColor[],
  theme: CanvasTheme,
  interactive: boolean,
  activeHitId?: string | null
): TemplateRenderResult {
  const items = state.points.slice(0, 10);
  const n = Math.max(1, items.length);
  const cfg = PINWHEEL_TABLE[n] ?? PINWHEEL_TABLE[5];
  const t = state.transform ?? DEFAULT_TRANSFORM;
  const canvasBox = { x: 0, y: 0, w: bounds.width, h: bounds.height };

  const cx = bounds.width / 2;
  const cy = bounds.contentTop + bounds.contentHeight / 2;
  const isPortrait = bounds.height > bounds.width;

  const targetR = isPortrait
    ? Math.min(bounds.contentWidth * 0.255, bounds.contentHeight * 0.24)
    : Math.min(bounds.contentWidth * 0.225, bounds.contentHeight * 0.44);

  const effectiveTy = cfg.ty + t.spacing * 2.4;
  const effectiveMaxR = Math.max(220, cfg.maxR + t.spacing * 2.4);
  const scale = targetR / effectiveMaxR;

  const activeShape =
    state.shapePreset === 'default'
      ? state.customShape
        ? 'custom'
        : 'main-shape'
      : state.shapePreset;
  const isMainOrigami = activeShape === 'main-shape';
  const rawOpticalX =
    activeShape === 'custom' && state.customShape
      ? state.customShape.opticalX
      : isMainOrigami
        ? MAIN_SHAPE_OPTICAL_CENTER.x
        : 350;
  const rawOpticalY =
    activeShape === 'custom' && state.customShape
      ? state.customShape.opticalY
      : isMainOrigami
        ? MAIN_SHAPE_OPTICAL_CENTER.y
        : 350;

  const unitOpt = transformUnitLocalPoint(rawOpticalX, rawOpticalY, t);

  const defsArr: string[] = [];
  const petalsMarkup: string[] = [];
  const badgesMarkup: string[] = [];

  interface AnchorCandidate {
    index: number;
    anchorX: number;
    anchorY: number;
    anchorMatrix: [number, number, number, number];
    side: 'left' | 'right';
  }
  const anchors: AnchorCandidate[] = [];

  items.forEach((item, i) => {
    const color = palette[i % palette.length];
    const deg = (i * 360) / n + cfg.baseRot;
    const hitId = `point-${i}`;

    const resolved = resolveItemFill(`pw-blade-${i}`, color, state.colors, i);
    if (resolved.def) defsArr.push(resolved.def);

    const objStyle = resolveObjectRenderAttrs({
      idPrefix: `pw-st-${i}`,
      fillPaint: resolved.fill,
      foldPaint: resolved.foldFill,
      color,
      objectStyle: state.objectStyle,
      theme,
      canvasBounds: canvasBox,
    });
    if (objStyle.def) defsArr.push(objStyle.def);

    const itemPaints = resolveItemPaints(`pw-item-${i}`, item.overrides, theme, defsArr, canvasBox);

    const tf = `translate(${cx.toFixed(2)}, ${cy.toFixed(2)}) rotate(${deg.toFixed(2)}) scale(${scale.toFixed(5)}) translate(${(-cfg.tx).toFixed(2)}, ${(-effectiveTy).toFixed(2)})`;
    const shapeContent = renderShapeIn700Space(
      activeShape,
      state.customShape,
      color,
      resolved.fill,
      resolved.foldFill,
      t,
      {
        objectStyle: state.objectStyle,
        shapeGeometry: state.shapeGeometry,
        strokePaint: objStyle.strokePaint !== 'none' ? objStyle.strokePaint : undefined,
        scaleFactor: scale * (t.scale || 1),
      }
    );

    const isActive = interactive && activeHitId === hitId;
    petalsMarkup.push(`
      <g${hitAttr(interactive, hitId, activeHitId)}${interactive ? ' data-hit-part="shape"' : ''}>
        <g transform="${tf}"${isActive ? ` filter="drop-shadow(0 0 8px rgba(47,91,255,0.55))"` : ''}>
          ${shapeContent}
        </g>
      </g>
    `);

    const rawOptWorld = transformPinwheelPoint(unitOpt.x, unitOpt.y, cx, cy, deg, scale, cfg.tx, effectiveTy);
    const opt = applyCompositionToPoint(rawOptWorld.x, rawOptWorld.y, cx, cy, t);
    const markerScale = Math.max(0.62, Math.min(1.18, (1.12 - n * 0.04) * (t.scale || 1)));

    const shapeMarker = renderShapeMarkerContent({
      cx: opt.x,
      cy: opt.y,
      icon: item.icon,
      customIcon: item.customIcon,
      badge: item.badge || String(i + 1).padStart(2, '0'),
      markers: state.markers,
      defaultColor: objStyle.innerContrastColor,
      theme,
      fontFamily: state.typography.fontFamily,
      maxScale: markerScale,
      iconColorOverride: itemPaints.iconColor,
      numberColorOverride: itemPaints.numberColor,
    });
    if (shapeMarker) {
      badgesMarkup.push(`<g pointer-events="none">${shapeMarker}</g>`);
    }

    const mapUnitAnchor = (u: number, v: number) => {
      const localPt = transformUnitLocalPoint(u, v, t);
      const rawWorld = transformPinwheelPoint(localPt.x, localPt.y, cx, cy, deg, scale, cfg.tx, effectiveTy);
      return applyCompositionToPoint(rawWorld.x, rawWorld.y, cx, cy, t);
    };
    const rim = mapUnitAnchor(495, 132);
    const rimU = mapUnitAnchor(496, 132);
    const rimV = mapUnitAnchor(495, 133);
    const anchorMatrix: [number, number, number, number] = [
      rimU.x - rim.x,
      rimU.y - rim.y,
      rimV.x - rim.x,
      rimV.y - rim.y,
    ];
    const side: 'left' | 'right' =
      n === 1 ? 'right' : rim.x < cx - 4 ? 'left' : rim.x > cx + 4 ? 'right' : i % 2 === 0 ? 'left' : 'right';

    anchors.push({ index: i, anchorX: rim.x, anchorY: rim.y, anchorMatrix, side });
  });

  const leftList = anchors.filter((a) => a.side === 'left');
  const rightList = anchors.filter((a) => a.side === 'right');

  const minY = bounds.contentTop + 42;
  const maxY = bounds.contentBottom - 46;
  const minGap = Math.max(82, Math.min(118, bounds.contentHeight / Math.max(leftList.length, rightList.length, 2)));

  const leftYs = relaxYs(leftList.map((a) => a.anchorY), minGap, minY, maxY);
  const rightYs = relaxYs(rightList.map((a) => a.anchorY), minGap, minY, maxY);

  const labelGapFromCenter = targetR * Math.min(1.22, Math.max(0.88, t.scale || 1)) + (isPortrait ? 28 : 42);
  const leftLabelX = Math.max(bounds.padX + 160, cx - labelGapFromCenter);
  const rightLabelX = Math.min(bounds.width - bounds.padX - 160, cx + labelGapFromCenter);
  const leftMaxW = Math.max(140, leftLabelX - bounds.padX - 8);
  const rightMaxW = Math.max(140, bounds.width - bounds.padX - rightLabelX - 8);

  const calloutsSvg: string[] = [];
  leftList.forEach((a, idx) => {
    const item = items[a.index];
    const spec: CalloutSpec = {
      index: a.index,
      side: 'left',
      anchorX: a.anchorX,
      anchorY: a.anchorY,
      anchorMatrix: a.anchorMatrix,
      labelX: leftLabelX,
      labelY: leftYs[idx],
      maxWidth: leftMaxW,
      badge: item.badge || String(a.index + 1).padStart(2, '0'),
      icon: item.icon,
      customIcon: item.customIcon,
      title: item.title,
      desc: item.desc,
      color: palette[a.index % palette.length],
      overrides: item.overrides,
    };
    calloutsSvg.push(renderEditorialCallout(spec, state, theme, interactive, activeHitId, defsArr, canvasBox));
  });

  rightList.forEach((a, idx) => {
    const item = items[a.index];
    const spec: CalloutSpec = {
      index: a.index,
      side: 'right',
      anchorX: a.anchorX,
      anchorY: a.anchorY,
      anchorMatrix: a.anchorMatrix,
      labelX: rightLabelX,
      labelY: rightYs[idx],
      maxWidth: rightMaxW,
      badge: item.badge || String(a.index + 1).padStart(2, '0'),
      icon: item.icon,
      customIcon: item.customIcon,
      title: item.title,
      desc: item.desc,
      color: palette[a.index % palette.length],
      overrides: item.overrides,
    };
    calloutsSvg.push(renderEditorialCallout(spec, state, theme, interactive, activeHitId, defsArr, canvasBox));
  });

  const compTf = buildCompositionTransform(cx, cy, t);
  const hubSvg =
    n >= 3
      ? `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${Math.max(12, targetR * 0.08 + t.spacing * 0.14).toFixed(1)}" fill="${theme.bgFill ?? '#FFFFFF'}" stroke="${theme.lineColor}" stroke-width="1.5" />`
      : '';

  return {
    defs: defsArr.join('\n'),
    body: `
      <g id="pinwheel-template">
        <g id="pinwheel-petals"${compTf ? ` transform="${compTf}"` : ''}>
          ${petalsMarkup.join('\n')}
          ${hubSvg}
        </g>
        <g id="pinwheel-badges">${badgesMarkup.join('\n')}</g>
        <g id="pinwheel-callouts">${calloutsSvg.join('\n')}</g>
      </g>
    `,
  };
}

/**
 * 2. FLAGSHIP: Tiered Gradient Stack
 */
export function renderTieredStack(
  state: InfographicState,
  bounds: LayoutBounds,
  palette: DerivedItemColor[],
  theme: CanvasTheme,
  interactive: boolean,
  activeHitId?: string | null
): TemplateRenderResult {
  const items = state.points.slice(0, 10);
  const n = Math.max(1, items.length);
  const t = state.transform ?? DEFAULT_TRANSFORM;
  const useCustom = hasUniversalCustomShape(state.shapePreset, state.customShape);
  const canvasBox = { x: 0, y: 0, w: bounds.width, h: bounds.height };

  const cx = bounds.width / 2;
  const maxAvailableH = bounds.contentHeight * 0.88;
  const maxAvailableW = bounds.contentWidth * 0.44;

  const spacingRatioShift = Math.max(-0.14, Math.min(0.18, (t.spacing || 0) * 0.002));
  const r1Ratio =
    n === 1
      ? 1
      : n === 2
        ? Math.max(0.35, 0.62 - spacingRatioShift)
        : n === 3
          ? Math.max(0.35, 181.25 / 342.25 - spacingRatioShift)
          : Math.max(0.24, 0.54 - (n - 3) * 0.036 - spacingRatioShift);
  const rMaxFromH = maxAvailableH / (1 + r1Ratio);
  const rMax = Math.min(rMaxFromH, maxAvailableW / 2);
  const r1 = rMax * r1Ratio;

  const radii: number[] = [];
  for (let i = 0; i < n; i++) {
    if (n === 1) {
      radii.push(rMax);
    } else if (n === 3 && t.spacing === 0) {
      const exact3 = [181.25 / 342.25, 302.25 / 342.25, 1];
      radii.push(rMax * exact3[i]);
    } else {
      const u = i / (n - 1);
      radii.push(r1 + (rMax - r1) * (1 - Math.pow(1 - u, 2)));
    }
  }

  const totalStackH = r1 + rMax;
  const stackTop = bounds.contentTop + (bounds.contentHeight - totalStackH) / 2;
  const cy = stackTop + r1;
  const geomCenterY = stackTop + totalStackH / 2;

  const defsArr: string[] = [];
  const shapesMarkup: string[] = [];
  const labelsInside: string[] = [];
  const anchors: Array<{
    index: number;
    side: 'left' | 'right';
    anchorX: number;
    anchorY: number;
    anchorMatrix: [number, number, number, number];
  }> = [];
  const objStyles: ReturnType<typeof resolveObjectRenderAttrs>[] = new Array(n);

  const defaultStackFlip = !useCustom && t.unitFlipV;

  for (let i = n - 1; i >= 0; i--) {
    const r = radii[i];
    const color = palette[i % palette.length];
    const hitId = `point-${i}`;
    const resolved = resolveItemFill(`tier-fill-${i}`, color, state.colors, i);
    if (resolved.def) defsArr.push(resolved.def);

    const objStyle = resolveObjectRenderAttrs({
      idPrefix: `tier-st-${i}`,
      fillPaint: resolved.fill,
      foldPaint: resolved.foldFill,
      color,
      objectStyle: state.objectStyle,
      theme,
      canvasBounds: canvasBox,
    });
    if (objStyle.def) defsArr.push(objStyle.def);
    objStyles[i] = objStyle;

    if (useCustom) {
      const shapeCenterY = cy + (r - r1) * (0.42 + t.spacing * 0.0025);
      const boxSize = r * 1.9;
      shapesMarkup.push(`
        <g${hitAttr(interactive, hitId, activeHitId)}${interactive ? ' data-hit-part="shape"' : ''}>
          ${renderPlacedCustomShape({
            shapePreset: state.shapePreset,
            customShape: state.customShape,
            cx,
            cy: shapeCenterY,
            width: boxSize,
            height: boxSize,
            color,
            transform: t,
            fillPrimary: resolved.fill,
            fillSecondary: resolved.foldFill,
            objectStyle: state.objectStyle,
            shapeGeometry: state.shapeGeometry,
            strokePaint: objStyle.strokePaint !== 'none' ? objStyle.strokePaint : undefined,
          })}
        </g>
      `);
    } else if (i === 0) {
      shapesMarkup.push(`
        <g${hitAttr(interactive, hitId, activeHitId)}${interactive ? ' data-hit-part="shape"' : ''}>
          <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(2)}" ${objStyle.mainAttrs} fill-opacity="${objStyle.isOutline ? '0' : color.opacity.toFixed(2)}" />
        </g>
      `);
    } else {
      const x0 = cx - r;
      const x1 = cx + r;
      const d = `M ${x0.toFixed(2)} ${cy.toFixed(2)} A ${r.toFixed(2)} ${r.toFixed(2)} 0 0 0 ${x1.toFixed(2)} ${cy.toFixed(2)} Z`;
      shapesMarkup.push(`
        <g${hitAttr(interactive, hitId, activeHitId)}${interactive ? ' data-hit-part="shape"' : ''}>
          <path d="${d}" ${objStyle.mainAttrs} fill-opacity="${objStyle.isOutline ? '0' : (color.opacity * 0.94).toFixed(2)}" />
        </g>
      `);
    }
  }

  items.forEach((item, i) => {
    const r = radii[i];
    const prevR = i === 0 ? -r : radii[i - 1];
    const objStyle = objStyles[i];
    const itemPaints = resolveItemPaints(`tier-item-${i}`, item.overrides, theme, defsArr, canvasBox);
    let rawMidY = i === 0 ? cy + r * 0.14 : cy + (prevR + r) / 2;
    if (defaultStackFlip) rawMidY = geomCenterY * 2 - rawMidY;

    const bandThick = i === 0 ? r * 1.4 : r - prevR;
    const badgeStr = item.badge || String(i + 1).padStart(2, '0');
    const pt = applyCompositionToPoint(cx, rawMidY, cx, geomCenterY, t);
    const tierScale = i === 0 ? Math.min(1.15, (r * 0.42) / 22) : Math.max(0.58, Math.min(0.92, bandThick / 36));

    const markerMarkup = renderShapeMarkerContent({
      cx: pt.x,
      cy: pt.y,
      icon: item.icon,
      customIcon: item.customIcon,
      badge: badgeStr,
      markers: state.markers,
      defaultColor: objStyle.innerContrastColor,
      theme,
      fontFamily: state.typography.fontFamily,
      maxScale: tierScale,
      iconColorOverride: itemPaints.iconColor,
      numberColorOverride: itemPaints.numberColor,
    });
    if (markerMarkup) {
      labelsInside.push(`<g pointer-events="none">${markerMarkup}</g>`);
    }

    const rawSide: 'left' | 'right' = (i + (t.unitFlipH ? 1 : 0)) % 2 === 0 ? 'left' : 'right';
    const dyFromCy = Math.min(r * 0.92, Math.max(i === 0 ? -r * 0.25 : prevR + (r - prevR) * 0.52, -r * 0.8));
    const dxOnArc = Math.sqrt(Math.max(0, r * r - dyFromCy * dyFromCy));
    const rawAnchorX = rawSide === 'left' ? cx - dxOnArc : cx + dxOnArc;
    let rawAnchorY = cy + dyFromCy;
    if (defaultStackFlip) rawAnchorY = geomCenterY * 2 - rawAnchorY;

    const rRatio = Math.max(0.25, r / Math.max(1, rMax));
    const sxSign = rawSide === 'left' ? -1 : 1;
    const sySign = defaultStackFlip ? -1 : 1;
    const anchor = applyCompositionToPoint(rawAnchorX, rawAnchorY, cx, geomCenterY, t);
    const anchorU = applyCompositionToPoint(rawAnchorX + sxSign * rRatio, rawAnchorY, cx, geomCenterY, t);
    const anchorV = applyCompositionToPoint(rawAnchorX, rawAnchorY + sySign * rRatio, cx, geomCenterY, t);
    const anchorMatrix: [number, number, number, number] = [
      anchorU.x - anchor.x,
      anchorU.y - anchor.y,
      anchorV.x - anchor.x,
      anchorV.y - anchor.y,
    ];
    const side: 'left' | 'right' = anchor.x <= cx ? 'left' : 'right';

    anchors.push({ index: i, side, anchorX: anchor.x, anchorY: anchor.y, anchorMatrix });
  });

  const leftList = anchors.filter((a) => a.side === 'left');
  const rightList = anchors.filter((a) => a.side === 'right');
  const minY = bounds.contentTop + 40;
  const maxY = bounds.contentBottom - 44;
  const minGap = Math.max(82, Math.min(118, bounds.contentHeight / Math.max(leftList.length, rightList.length, 2)));

  const leftYs = relaxYs(leftList.map((a) => a.anchorY), minGap, minY, maxY);
  const rightYs = relaxYs(rightList.map((a) => a.anchorY), minGap, minY, maxY);

  const leftLabelX = Math.max(bounds.padX + 165, cx - rMax * Math.min(1.15, Math.max(0.9, t.scale || 1)) - 36);
  const rightLabelX = Math.min(bounds.width - bounds.padX - 165, cx + rMax * Math.min(1.15, Math.max(0.9, t.scale || 1)) + 36);
  const leftMaxW = Math.max(145, leftLabelX - bounds.padX - 8);
  const rightMaxW = Math.max(145, bounds.width - bounds.padX - rightLabelX - 8);

  const calloutsSvg: string[] = [];
  leftList.forEach((a, idx) => {
    const item = items[a.index];
    calloutsSvg.push(
      renderEditorialCallout(
        {
          index: a.index,
          side: 'left',
          anchorX: a.anchorX,
          anchorY: a.anchorY,
          anchorMatrix: a.anchorMatrix,
          labelX: leftLabelX,
          labelY: leftYs[idx],
          maxWidth: leftMaxW,
          badge: item.badge || String(a.index + 1).padStart(2, '0'),
          icon: item.icon,
          customIcon: item.customIcon,
          title: item.title,
          desc: item.desc,
          color: palette[a.index % palette.length],
          overrides: item.overrides,
        },
        state,
        theme,
        interactive,
        activeHitId,
        defsArr,
        canvasBox
      )
    );
  });
  rightList.forEach((a, idx) => {
    const item = items[a.index];
    calloutsSvg.push(
      renderEditorialCallout(
        {
          index: a.index,
          side: 'right',
          anchorX: a.anchorX,
          anchorY: a.anchorY,
          anchorMatrix: a.anchorMatrix,
          labelX: rightLabelX,
          labelY: rightYs[idx],
          maxWidth: rightMaxW,
          badge: item.badge || String(a.index + 1).padStart(2, '0'),
          icon: item.icon,
          customIcon: item.customIcon,
          title: item.title,
          desc: item.desc,
          color: palette[a.index % palette.length],
          overrides: item.overrides,
        },
        state,
        theme,
        interactive,
        activeHitId,
        defsArr,
        canvasBox
      )
    );
  });

  const compTf = buildCompositionTransform(cx, geomCenterY, t);
  const flipStackAttr = defaultStackFlip
    ? ` transform="translate(${cx.toFixed(1)}, ${geomCenterY.toFixed(1)}) scale(1, -1) translate(${(-cx).toFixed(1)}, ${(-geomCenterY).toFixed(1)})"`
    : '';

  return {
    defs: defsArr.join('\n'),
    body: `
      <g id="tiered-stack-template">
        <g id="tiered-stack-shapes"${compTf ? ` transform="${compTf}"` : ''}>
          <g${flipStackAttr}>${shapesMarkup.join('\n')}</g>
        </g>
        <g id="tiered-stack-badges">${labelsInside.join('\n')}</g>
        <g id="tiered-stack-callouts">${calloutsSvg.join('\n')}</g>
      </g>
    `,
  };
}

/**
 * 3. Timeline Z-Flow
 * - Segmented rail lines stop cleanly outside each icon node (zero overlap in Line/Outline or Transparent mode)
 * - Full Pinwheel-grade Connector & Anchor controls with synced / independent draggable anchors
 * - Auto-sizing customizable Text Box cards (8 geometric/editorial shapes + Custom SVG upload, Solid/Outline/Fill+Stroke/None, zero "..." truncation, Left/Center/Right text alignment)
 * - Synced draggable Number Badges inside text boxes (move 1 -> move all proportionally)
 * - Full Per-Item color reactivity across Icon Shape, Connector Line, Anchor Dot, Text Box Card, and Number Badge
 */
export function renderTimeline(
  state: InfographicState,
  bounds: LayoutBounds,
  palette: DerivedItemColor[],
  theme: CanvasTheme,
  interactive: boolean,
  activeHitId?: string | null
): TemplateRenderResult {
  const items = state.points.slice(0, 10);
  const n = Math.max(1, items.length);
  const t = state.transform ?? DEFAULT_TRANSFORM;
  const useCustom = hasUniversalCustomShape(state.shapePreset, state.customShape);
  const canvasBox = { x: 0, y: 0, w: bounds.width, h: bounds.height };
  const typo = state.typography;
  const { titleStyle, bodyStyle, titleWeight } = textStyleAttrs(typo);
  const fontStack = getSvgFontStack(typo.fontFamily);
  const bodySize = typo.bodySize;
  const titleSize = Math.max(12.5, bodySize + 2);
  const strokeW = state.markers.iconStrokeWidth ?? 2.1;
  const defsArr: string[] = [];
  const railParts: string[] = [];
  const nodeParts: string[] = [];
  const connectorParts: string[] = [];
  const cardParts: string[] = [];

  const cardBox: CardBoxConfig = state.cardBox ?? {
    shape: 'rounded',
    renderStyle: 'filled-stroke',
    colorMode: 'item-tinted',
    strokeWidth: 1.4,
    cornerRadius: 14,
    textAlign: 'left',
    customShape: null,
  };

  const showTextNum = shouldShowMarkerIn(state.markers, 'number', 'text');
  const showTextIcon = shouldShowMarkerIn(state.markers, 'icon', 'text');
  const badgeSync = state.markers.badgeSyncOffset ?? { du: 0, dv: 0 };
  const isSyncedAnchor = state.connector.anchorSync !== false;
  const syncAnchorOff = state.connector.syncAnchorOffset;
  const hasGlobalLineColor = Boolean(state.colors.elements.lineColor);
  const hasGlobalCardFill = Boolean(state.colors.elements.cardFillColor);
  const hasGlobalCardStroke = Boolean(state.colors.elements.cardStrokeColor);
  const hasGlobalTitleColor = Boolean(state.colors.elements.titleColor);
  const hasGlobalBodyColor = Boolean(state.colors.elements.bodyColor);

  const compCx = bounds.width / 2;
  const compCy = bounds.contentTop + bounds.contentHeight / 2;
  const isSingleRow = n <= 5;
  const scale = Math.max(0.6, Math.min(1.4, t.scale || 1));
  const nodeWScale = Math.max(0.55, Math.min(2.4, state.markers.nodeWidthScale ?? 1));
  const nodeHScale = Math.max(0.55, Math.min(2.4, state.markers.nodeHeightScale ?? 1));
  const baseNodeSize = (isSingleRow ? 56 : 46) * scale;
  const nodeW = baseNodeSize * nodeWScale;
  const nodeH = baseNodeSize * nodeHScale;
  const preserveNodeAspect = Math.abs(nodeWScale - nodeHScale) < 0.01;
  const nodeRx = useCustom ? nodeW * 0.47 : (isSingleRow ? 23 : 19) * scale * nodeWScale;
  const nodeRy = useCustom ? nodeH * 0.47 : (isSingleRow ? 23 : 19) * scale * nodeHScale;
  const unitRad = ((t.unitRotate ?? 0) * Math.PI) / 180;
  const cosU = Math.abs(Math.cos(unitRad));
  const sinU = Math.abs(Math.sin(unitRad));
  const effHalfW = Math.hypot(nodeRx * cosU, nodeRy * sinU);
  const effHalfH = Math.hypot(nodeRx * sinU, nodeRy * cosU);
  const railGap = effHalfW + Math.max(4, state.objectStyle.strokeWidth * 0.8 + 2.5);
  const nodeRadius = effHalfH;
  const railStrokeW = Math.max(2, state.connector.width + 1.8);
  const railDash = connectorDashAttr(state.connector.style, state.connector.width + 0.6);
  const badgeBox = state.markers.badgeBox;
  const iconOffX = state.markers.iconOffsetX ?? 0;
  const iconOffY = state.markers.iconOffsetY ?? 0;

  // Precompute base node positions (with composition offset/scale/groupRotate applied)
  interface TlNodePos {
    nx: number;
    ny: number;
    above: boolean;
    row: 0 | 1;
  }
  const nodes: TlNodePos[] = [];
  let cardW = 190;
  let stemLen = 36;
  let row1Y = compCy;
  let row2Y = compCy;
  let bendR = 80;
  let railRightBase = bounds.width - bounds.padX - 68;
  let topCount = n;

  if (isSingleRow) {
    const railY = compCy;
    const inset = Math.max(48, Math.min(180, 72 - t.spacing * 0.45));
    const leftX = bounds.padX + inset;
    const rightX = bounds.width - bounds.padX - inset;
    const stepX = n === 1 ? 0 : (rightX - leftX) / (n - 1);
    cardW = Math.max(145, Math.min(240, n === 1 ? 320 : stepX * 1.12 - t.spacing * 0.2));
    stemLen = Math.max(22, Math.min(72, bounds.contentHeight * 0.1 + t.spacing * 0.22));

    for (let i = 0; i < n; i++) {
      const rawX = n === 1 ? bounds.width / 2 : leftX + i * stepX;
      const p = applyCompositionToPoint(rawX, railY, compCx, compCy, t);
      nodes.push({ nx: p.x, ny: p.y, above: i % 2 === 0, row: 0 });
    }
  } else {
    topCount = Math.ceil(n / 2);
    const botCount = n - topCount;
    const rowSpread = Math.max(0.17, Math.min(0.26, 0.21 + t.spacing * 0.0006));
    row1Y = bounds.contentTop + bounds.contentHeight * (0.5 - rowSpread);
    row2Y = bounds.contentTop + bounds.contentHeight * (0.5 + rowSpread);
    bendR = (Math.abs(row2Y - row1Y) / 2) * scale;
    const railLeft = bounds.padX + 70;
    railRightBase = bounds.width - bounds.padX - 70 - bendR * 0.5;
    cardW = Math.max(
      128,
      Math.min(212, ((railRightBase - railLeft) / Math.max(topCount, botCount)) * 0.96 - t.spacing * 0.18)
    );
    stemLen = Math.max(18, Math.min(44, 24 + t.spacing * 0.15));

    for (let i = 0; i < n; i++) {
      const isFirstRow = i < topCount;
      const rawY = isFirstRow ? row1Y : row2Y;
      let rawX = railLeft;
      if (isFirstRow) {
        rawX = railLeft + (topCount === 1 ? 0.5 : i / (topCount - 1)) * (railRightBase - railLeft);
      } else {
        const botIdx = i - topCount;
        rawX =
          railRightBase -
          (botCount === 1 ? 0 : botIdx / Math.max(1, botCount - 1)) * (railRightBase - railLeft);
      }
      const p = applyCompositionToPoint(rawX, rawY, compCx, compCy, t);
      nodes.push({ nx: p.x, ny: p.y, above: isFirstRow, row: isFirstRow ? 0 : 1 });
    }
  }

  // Helper to emit a segmented rail line stopping cleanly outside both nodes' bounding radii
  const pushRailSegment = (
    segId: string,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    colorA: string,
    colorB: string
  ) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist <= railGap * 2 + 2) return;
    const ux = dx / dist;
    const uy = dy / dist;
    const sx = x1 + ux * railGap;
    const sy = y1 + uy * railGap;
    const ex = x2 - ux * railGap;
    const ey = y2 - uy * railGap;

    let segStroke = theme.connectorColor;
    if (!hasGlobalLineColor) {
      if (colorA === colorB) {
        segStroke = colorA;
      } else {
        const gradId = `tl-rail-${segId}`;
        defsArr.push(
          `<linearGradient id="${gradId}" gradientUnits="userSpaceOnUse" x1="${sx.toFixed(1)}" y1="${sy.toFixed(1)}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}"><stop offset="0%" stop-color="${colorA}" /><stop offset="100%" stop-color="${colorB}" /></linearGradient>`
        );
        segStroke = `url(#${gradId})`;
      }
    }
    railParts.push(
      `<line x1="${sx.toFixed(1)}" y1="${sy.toFixed(1)}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" stroke="${segStroke}" stroke-width="${railStrokeW.toFixed(1)}"${railDash} stroke-linecap="round" />`
    );
  };

  // Render segmented rails cleanly outside every icon node (independently toggleable via showRailLine)
  if (state.connector.showRailLine !== false && n > 1) {
    if (isSingleRow) {
      for (let i = 0; i < n - 1; i++) {
        pushRailSegment(
          `${i}`,
          nodes[i].nx,
          nodes[i].ny,
          nodes[i + 1].nx,
          nodes[i + 1].ny,
          palette[i % palette.length].base,
          palette[(i + 1) % palette.length].base
        );
      }
    } else {
      // Row 1 segments (left -> right)
      for (let i = 0; i < topCount - 1; i++) {
        pushRailSegment(
          `r1-${i}`,
          nodes[i].nx,
          nodes[i].ny,
          nodes[i + 1].nx,
          nodes[i + 1].ny,
          palette[i % palette.length].base,
          palette[(i + 1) % palette.length].base
        );
      }
      // Right-hand serpentine U-bend from last node of row 1 to first node of row 2
      if (topCount < n) {
        const nTopLast = nodes[topCount - 1];
        const nBotFirst = nodes[topCount];
        const startX = nTopLast.nx + railGap;
        const endX = nBotFirst.nx + railGap;
        const arcR = Math.max(18, Math.abs(nBotFirst.ny - nTopLast.ny) / 2);
        const turnX = Math.max(startX, endX) + 12;
        const cTop = palette[(topCount - 1) % palette.length].base;
        const cBot = palette[topCount % palette.length].base;
        let arcStroke = theme.connectorColor;
        if (!hasGlobalLineColor) {
          const gradId = 'tl-rail-ubend';
          defsArr.push(
            `<linearGradient id="${gradId}" gradientUnits="userSpaceOnUse" x1="${turnX.toFixed(1)}" y1="${nTopLast.ny.toFixed(1)}" x2="${turnX.toFixed(1)}" y2="${nBotFirst.ny.toFixed(1)}"><stop offset="0%" stop-color="${cTop}" /><stop offset="100%" stop-color="${cBot}" /></linearGradient>`
          );
          arcStroke = `url(#${gradId})`;
        }
        const d = `M ${startX.toFixed(1)} ${nTopLast.ny.toFixed(1)} L ${turnX.toFixed(1)} ${nTopLast.ny.toFixed(1)} A ${arcR.toFixed(1)} ${arcR.toFixed(1)} 0 0 1 ${turnX.toFixed(1)} ${nBotFirst.ny.toFixed(1)} L ${endX.toFixed(1)} ${nBotFirst.ny.toFixed(1)}`;
        railParts.push(
          `<path d="${d}" fill="none" stroke="${arcStroke}" stroke-width="${railStrokeW.toFixed(1)}"${railDash} stroke-linecap="round" />`
        );
      }
      // Row 2 segments (right -> left)
      for (let i = topCount; i < n - 1; i++) {
        pushRailSegment(
          `r2-${i}`,
          nodes[i].nx,
          nodes[i].ny,
          nodes[i + 1].nx,
          nodes[i + 1].ny,
          palette[i % palette.length].base,
          palette[(i + 1) % palette.length].base
        );
      }
    }
  }

  // Render each Timeline item: Node + Draggable Connector/Anchor + Auto-Sizing Card + Synced Draggable Badge
  items.forEach((item, i) => {
    const color = palette[i % palette.length];
    const resolved = resolveItemFill(`tl-fill-${i}`, color, state.colors, i);
    if (resolved.def) defsArr.push(resolved.def);

    const objStyle = resolveObjectRenderAttrs({
      idPrefix: `tl-st-${i}`,
      fillPaint: resolved.fill,
      foldPaint: resolved.foldFill,
      color,
      objectStyle: state.objectStyle,
      theme,
      canvasBounds: canvasBox,
    });
    if (objStyle.def) defsArr.push(objStyle.def);

    const itemPaints = resolveItemPaints(`tl-item-${i}`, item.overrides, theme, defsArr, canvasBox);
    const { nx, ny, above, row } = nodes[i];
    const hitId = `point-${i}`;
    const isActive = interactive && activeHitId === hitId;
    const badgeStr = (item.badge || String(i + 1).padStart(2, '0')).slice(0, 6);

    // Automatically mirror directional shapes (Chevron, Arrow, etc.) on Right->Left return row (Row 2)
    // so they visually flow along the serpentine timeline while keeping inner icons 100% upright!
    const flipForReturnRow =
      row === 1 && (state.shapeGeometry?.autoFlipReturnRow ?? true);
    const nodeTransform = flipForReturnRow ? { ...t, unitFlipH: !t.unitFlipH } : t;

    // 1. Icon Node Graphic (supports flexible Horizontal / Vertical / Diagonal orientation & aspect!)
    const isRoundNode = Math.abs(nodeRx - nodeRy) < 0.6 && Math.abs(t.unitRotate % 180) < 0.5;
    const ellipseRot = Math.abs(t.unitRotate) > 0.5 ? ` transform="rotate(${t.unitRotate} ${nx.toFixed(1)} ${ny.toFixed(1)})"` : '';
    const nodeGraphic = useCustom
      ? renderPlacedCustomShape({
          shapePreset: state.shapePreset,
          customShape: state.customShape,
          cx: nx,
          cy: ny,
          width: nodeW,
          height: nodeH,
          preserveAspect: preserveNodeAspect,
          color,
          fillPrimary: resolved.fill,
          fillSecondary: resolved.foldFill,
          transform: nodeTransform,
          objectStyle: state.objectStyle,
          shapeGeometry: state.shapeGeometry,
          strokePaint: objStyle.strokePaint !== 'none' ? objStyle.strokePaint : undefined,
        })
      : isRoundNode
        ? objStyle.isOutline
          ? `<circle cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" r="${nodeRx.toFixed(1)}" fill="none" stroke="${objStyle.strokePaint}" stroke-width="${objStyle.strokeWidth.toFixed(1)}" />`
          : `<circle cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" r="${nodeRx.toFixed(1)}" fill="${resolved.fill}" fill-opacity="${color.opacity.toFixed(2)}" stroke="${objStyle.isFilledStroke ? objStyle.strokePaint : (theme.bgFill ?? '#FFFFFF')}" stroke-width="${objStyle.isFilledStroke ? objStyle.strokeWidth.toFixed(1) : '3.5'}" />`
        : objStyle.isOutline
          ? `<ellipse cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" rx="${nodeRx.toFixed(1)}" ry="${nodeRy.toFixed(1)}"${ellipseRot} fill="none" stroke="${objStyle.strokePaint}" stroke-width="${objStyle.strokeWidth.toFixed(1)}" />`
          : `<ellipse cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" rx="${nodeRx.toFixed(1)}" ry="${nodeRy.toFixed(1)}"${ellipseRot} fill="${resolved.fill}" fill-opacity="${color.opacity.toFixed(2)}" stroke="${objStyle.isFilledStroke ? objStyle.strokePaint : (theme.bgFill ?? '#FFFFFF')}" stroke-width="${objStyle.isFilledStroke ? objStyle.strokeWidth.toFixed(1) : '3.5'}" />`;

    const opticalOff = useCustom
      ? getPlacedShapeOpticalOffset({
          shapePreset: state.shapePreset,
          customShape: state.customShape,
          width: nodeW,
          height: nodeH,
          preserveAspect: preserveNodeAspect,
          transform: nodeTransform,
          shapeGeometry: state.shapeGeometry,
        })
      : { dx: 0, dy: 0 };

    nodeParts.push(`
      <g${hitAttr(interactive, hitId, activeHitId)}${interactive ? ' data-hit-part="shape"' : ''}>
        ${nodeGraphic}
        ${renderShapeMarkerContent({
          cx: nx + opticalOff.dx + iconOffX,
          cy: ny + opticalOff.dy + iconOffY,
          icon: item.icon,
          customIcon: item.customIcon,
          badge: badgeStr,
          markers: state.markers,
          defaultColor: objStyle.innerContrastColor,
          theme,
          fontFamily: typo.fontFamily,
          maxScale: isSingleRow ? 0.78 * scale : 0.66 * scale,
          iconColorOverride: itemPaints.iconColor,
          numberColorOverride: itemPaints.numberColor,
        })}
        ${renderNodeResizeHandles({
          interactive,
          isActive,
          cx: nx,
          cy: ny,
          halfW: effHalfW,
          halfH: effHalfH,
          baseSize: baseNodeSize,
          pointIndex: i,
        })}
      </g>
    `);

    // 2. Auto-Sizing Text Box Content (Zero "..." ellipsis truncation + Smart Auto-Collapse of Badge Gap!)
    const padCardX = Math.max(6, Math.min(28, cardBox.paddingX ?? 14));
    const padCardTop = Math.max(6, Math.min(28, cardBox.paddingY ?? 13));
    const padCardBot = padCardTop;
    const textOffsetY = Math.max(-20, Math.min(24, cardBox.textOffsetY ?? 0));
    const autoCollapseBadgeGap = cardBox.autoCollapseBadgeGap !== false;
    const align = cardBox.textAlign ?? 'left';

    const effTitleSize = isSingleRow ? titleSize : Math.max(12, titleSize - 1);
    const effBodySize = isSingleRow ? Math.max(10.5, bodySize - 0.5) : Math.max(10, bodySize - 1.2);
    const innerW = Math.max(80, cardW - padCardX * 2);
    const titleChars = Math.max(8, Math.floor(innerW / (effTitleSize * 0.56)));
    const descChars = Math.max(11, Math.floor(innerW / (effBodySize * 0.53)));

    const titleLines = wrapTextAuto(applyTextCase(item.title, typo.titleTransform), titleChars, 6);
    const descLines = wrapTextAuto(applyTextCase(item.desc, typo.bodyTransform), descChars, 10);

    const titleStep = effTitleSize * Math.max(1.18, typo.lineHeight * 0.86);
    const descStep = effBodySize * Math.max(1.22, typo.lineHeight * 0.92);

    const numFontSize = Math.max(9.5, Math.min(18, state.markers.numberSize * 0.68));
    const badgeDims = computeBadgeBoxDims(badgeBox, badgeStr, numFontSize);
    const pillW = badgeDims.w;
    const pillH = badgeDims.h;
    const iconBadgeSize = Math.max(18, Math.min(28, state.markers.iconSize * 0.82));
    const hasTopMarker = showTextNum || showTextIcon;
    const topMarkerH = hasTopMarker
      ? Math.max(showTextNum ? pillH : 0, showTextIcon ? iconBadgeSize : 0)
      : 0;

    // Automatically collapse reserved top gap when user drags the badge away to a corner/edge/bottom
    let topReserve = hasTopMarker ? topMarkerH + 8 : 0;
    if (showTextNum && !showTextIcon && autoCollapseBadgeGap) {
      const movedAboveEdge = badgeSync.dv <= -Math.max(8, pillH * 0.42);
      const movedBelowTitle = badgeSync.dv >= titleLines.length * titleStep + 14;
      const movedFarSideways =
        (align === 'left' && badgeSync.du >= Math.max(pillW * 1.15, cardW * 0.34)) ||
        (align === 'right' && badgeSync.du <= -Math.max(pillW * 1.15, cardW * 0.34));
      if (movedAboveEdge || movedBelowTitle || movedFarSideways) {
        // Leave a tiny 4px cushion only if badge still dips near the text column top
        const dipsNearTitle =
          movedAboveEdge &&
          !movedFarSideways &&
          badgeSync.dv > -pillH * 0.85;
        topReserve = dipsNearTitle ? 5 : 0;
      }
    }

    const accentTopExtra = cardBox.shape === 'accent-bar' ? 4 : 0;
    const textBlockH =
      titleLines.length * titleStep +
      (descLines.length > 0 ? (titleLines.length > 0 ? 5 : 0) + descLines.length * descStep : 0);
    const cardH = Math.max(
      62,
      padCardTop + accentTopExtra + topReserve + textBlockH + padCardBot + Math.max(0, textOffsetY)
    );

    const pointerPad = cardBox.shape === 'speech-pointer' ? 10 : 0;
    const rawBaseCardX = Math.max(
      bounds.padX - 6,
      Math.min(bounds.width - bounds.padX - cardW + 6, nx - cardW / 2)
    );
    const rawBaseCardY = above
      ? ny - nodeRadius - stemLen - pointerPad - cardH
      : ny + nodeRadius + stemLen + pointerPad;
    const baseCardX = rawBaseCardX;
    const baseCardY = Math.max(
      bounds.contentTop - 8,
      Math.min(bounds.contentBottom - cardH + 8, rawBaseCardY)
    );

    const textOffset = item.textOffset;
    const cardX = baseCardX + (textOffset?.dx ?? 0);
    const cardY = baseCardY + (textOffset?.dy ?? 0);

    // 3. Per-Item Reactive Card & Text Colors (respecting explicit per-item & global overrides)
    const hasCustomCardFill = Boolean(item.overrides?.cardFillColor || hasGlobalCardFill);
    const hasCustomCardStroke = Boolean(item.overrides?.cardStrokeColor || hasGlobalCardStroke);
    const hasCustomTitle = Boolean(item.overrides?.titleColor || hasGlobalTitleColor);
    const hasCustomBody = Boolean(item.overrides?.bodyColor || hasGlobalBodyColor);

    const isSolidCard =
      cardBox.colorMode === 'item-solid' &&
      cardBox.renderStyle !== 'outline' &&
      cardBox.renderStyle !== 'none';

    let resolvedCardFill = itemPaints.cardFill;
    let resolvedCardStroke = itemPaints.cardStroke;
    if (!hasCustomCardFill) {
      if (cardBox.colorMode === 'item-solid') {
        resolvedCardFill = resolved.fill;
      } else if (cardBox.colorMode === 'item-tinted') {
        if (theme.isDark) {
          const rgb = hexToRgb(color.base);
          resolvedCardFill = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.16)`;
        } else {
          resolvedCardFill = color.tintBg;
        }
      }
    }
    if (!hasCustomCardStroke) {
      if (cardBox.colorMode === 'item-solid') {
        resolvedCardStroke = color.foldDark;
      } else if (cardBox.colorMode === 'item-tinted') {
        resolvedCardStroke = color.base;
      }
    }

    const cardTitleFill =
      !hasCustomTitle && isSolidCard ? color.textOnBase : itemPaints.titleColor;
    const cardBodyFill =
      !hasCustomBody && isSolidCard
        ? color.textOnBase === '#FFFFFF'
          ? 'rgba(255,255,255,0.88)'
          : 'rgba(11,15,20,0.78)'
        : itemPaints.bodyColor;

    // 4. Pinwheel-grade Draggable Connector & Anchor (vertical orientation, synced symmetric above/below!)
    const baseAnchorX = nx;
    const baseAnchorY = above ? ny - (nodeRadius + 3) : ny + (nodeRadius + 3);
    const anchorMatrix: [number, number, number, number] = [1, 0, 0, above ? -1 : 1];
    const [ma, mb, mc, md] = anchorMatrix;
    const syncWorldDx = syncAnchorOff ? ma * syncAnchorOff.du + mc * syncAnchorOff.dv : 0;
    const syncWorldDy = syncAnchorOff ? mb * syncAnchorOff.du + md * syncAnchorOff.dv : 0;
    const ptAnchorOff = isSyncedAnchor ? undefined : item.anchorOffset;
    const finalAnchorX = baseAnchorX + syncWorldDx + (ptAnchorOff?.dx ?? 0);
    const finalAnchorY = baseAnchorY + syncWorldDy + (ptAnchorOff?.dy ?? 0);

    // Connect cleanly to the closer top/bottom edge of the card
    const cardMidY = cardY + cardH / 2;
    const cardIsAboveAnchor = cardMidY <= finalAnchorY;
    const connEndX = cardX + cardW / 2;
    const connEndY = cardIsAboveAnchor
      ? cardY + cardH + (cardBox.shape === 'speech-pointer' && above ? 10 : 0)
      : cardY - (cardBox.shape === 'speech-pointer' && !above ? 10 : 0);

    const hasCustomConnectorColor = Boolean(item.overrides?.connectorColor || hasGlobalLineColor);
    const connectorStroke = hasCustomConnectorColor ? itemPaints.connectorColor : color.base;

    connectorParts.push(
      renderConnectorPath({
        x1: finalAnchorX,
        y1: finalAnchorY,
        elbowX: finalAnchorX,
        y2: connEndY,
        endX: connEndX,
        connector: state.connector,
        strokeColor: connectorStroke,
        dotColor: itemPaints.anchorColor ?? color.base,
        dotRingColor: theme.bgFill ?? '#FFFFFF',
        interactive,
        pointIndex: i,
        baseAnchorX,
        baseAnchorY,
        anchorMatrix,
        orientation: 'vertical',
      })
    );

    // 5. Text Alignment inside Card (Left / Center / Right)
    const textAnchor = align === 'center' ? 'middle' : align === 'right' ? 'end' : 'start';
    const textX =
      align === 'center'
        ? cardX + cardW / 2
        : align === 'right'
          ? cardX + cardW - padCardX
          : cardX + padCardX;

    // 6. Card Frame SVG
    const cardFrameSvg = renderCardBoxShape({
      cardBox,
      x: cardX,
      y: cardY,
      w: cardW,
      h: cardH,
      fillPaint: resolvedCardFill,
      strokePaint: resolvedCardStroke,
      accentPaint: color.base,
      pointerDir: above ? 'down' : 'up',
      isActive,
      frameClass: interactive ? 'svg-text-box-frame' : '',
    });

    // 7. Customizable Number Badge (8 shapes + Custom SVG + Solid/Line/Fill+Stroke/None + Gradients + Synced Drag!)
    const pillBg =
      itemPaints.badgeBg ??
      (isSolidCard
        ? color.textOnBase === '#FFFFFF'
          ? 'rgba(255,255,255,0.22)'
          : 'rgba(11,15,20,0.14)'
        : resolved.fill);
    const isHollowBadge =
      badgeBox?.renderStyle === 'outline' || badgeBox?.renderStyle === 'none';
    const pillTxt =
      itemPaints.numberColor ??
      (isHollowBadge
        ? isSolidCard
          ? color.textOnBase
          : color.base
        : itemPaints.badgeBgPrimaryHex
          ? getContrastText(itemPaints.badgeBgPrimaryHex)
          : color.textOnBase);
    const iconTxt = itemPaints.iconColor ?? (isSolidCard ? color.textOnBase : color.base);

    const topRowY = cardY + padCardTop + accentTopExtra;
    const baseBadgeX =
      align === 'center'
        ? cardX + cardW / 2 - pillW / 2
        : align === 'right'
          ? cardX + cardW - padCardX - pillW
          : cardX + padCardX;
    const baseBadgeY = topRowY + (topMarkerH - pillH) / 2;
    const badgeX = baseBadgeX + badgeSync.du;
    const badgeY = baseBadgeY + badgeSync.dv;

    let badgeStrokePaint = isSolidCard ? color.textOnBase : color.base;
    if (badgeBox?.strokePaint) {
      const rSt = resolvePaintSpec(
        `tl-bst-${i}`,
        badgeBox.strokePaint,
        color.base,
        { x: badgeX, y: badgeY, w: pillW, h: pillH }
      );
      if (rSt.def) defsArr.push(rSt.def);
      badgeStrokePaint = rSt.paint;
    }

    let badgeMarkup = '';
    if (showTextNum) {
      const badgeBgSvg = renderBadgeBoxShape({
        badgeBox,
        x: badgeX,
        y: badgeY,
        w: pillW,
        h: pillH,
        fillPaint: pillBg,
        strokePaint: badgeStrokePaint,
        fillOpacity: isSolidCard ? 1 : color.opacity,
      });
      const textShiftY = badgeBox?.shape === 'shield' ? -pillH * 0.06 : 0;
      const textShiftX = badgeBox?.shape === 'ribbon' ? pillW * 0.03 : 0;
      const badgeInner = `
        ${badgeBgSvg}
        <text x="${(badgeX + pillW / 2 + textShiftX).toFixed(1)}" y="${(badgeY + pillH / 2 + numFontSize * 0.35 + textShiftY).toFixed(1)}" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="${numFontSize.toFixed(1)}" font-weight="700" fill="${pillTxt}">${escapeXml(badgeStr)}</text>
      `;
      badgeMarkup = interactive
        ? `<g class="svg-badge-drag-handle" data-hit-part="badge" data-badge-drag="${i}" data-badge-base-x="${baseBadgeX.toFixed(1)}" data-badge-base-y="${baseBadgeY.toFixed(1)}" data-badge-w="${pillW.toFixed(1)}" data-badge-h="${pillH.toFixed(1)}" data-badge-card-w="${cardW.toFixed(1)}" data-badge-card-h="${cardH.toFixed(1)}">
            <rect class="svg-badge-halo" x="${(badgeX - 3.5).toFixed(1)}" y="${(badgeY - 3.5).toFixed(1)}" width="${(pillW + 7).toFixed(1)}" height="${(pillH + 7).toFixed(1)}" rx="${(Math.min(pillW, pillH) / 2 + 3.5).toFixed(1)}" fill="rgba(47,91,255,0.14)" stroke="#2F5BFF" stroke-width="1.3" stroke-dasharray="3 2" />
            ${badgeInner}
          </g>`
        : badgeInner;
    }

    let textIconMarkup = '';
    if (showTextIcon) {
      const ix =
        align === 'right'
          ? cardX + cardW - padCardX - (showTextNum ? pillW + 10 + iconBadgeSize / 2 : iconBadgeSize / 2)
          : align === 'center'
            ? cardX + cardW / 2 + (showTextNum ? pillW / 2 + 12 : 0)
            : cardX + padCardX + (showTextNum ? pillW + 12 : iconBadgeSize / 2);
      const iy = topRowY + topMarkerH / 2;
      textIconMarkup = renderSvgIcon(
        item.icon,
        ix,
        iy,
        Math.min(20, state.markers.iconSize * 0.8),
        iconTxt,
        strokeW,
        item.customIcon
      );
    }

    const titleFirstY =
      cardY + padCardTop + accentTopExtra + topReserve + textOffsetY + effTitleSize * 0.82;
    const descFirstY =
      titleFirstY +
      (titleLines.length > 0
        ? (titleLines.length - 1) * titleStep + effTitleSize * 0.35 + 6 + effBodySize * 0.78
        : effBodySize * 0.78);

    const cardInnerSvg = `
      ${cardFrameSvg}
      ${textIconMarkup}
      ${titleLines
        .map(
          (line, idx) =>
            `<text x="${textX.toFixed(1)}" y="${(titleFirstY + idx * titleStep).toFixed(1)}" text-anchor="${textAnchor}" font-family="${fontStack}" font-size="${effTitleSize.toFixed(1)}" font-weight="${titleWeight}"${titleStyle} letter-spacing="${typo.letterSpacing}em" fill="${cardTitleFill}">${escapeXml(line)}</text>`
        )
        .join('')}
      ${descLines
        .map(
          (line, idx) =>
            `<text x="${textX.toFixed(1)}" y="${(descFirstY + idx * descStep).toFixed(1)}" text-anchor="${textAnchor}" font-family="${fontStack}" font-size="${effBodySize.toFixed(1)}"${bodyStyle} fill="${cardBodyFill}">${escapeXml(line)}</text>`
        )
        .join('')}
      ${badgeMarkup}
    `;

    const wrappedCard = interactive
      ? `<g class="svg-text-drag-handle" data-hit-part="textbox" data-text-drag="${i}" data-text-base-box-x="${baseCardX.toFixed(1)}" data-text-base-box-y="${baseCardY.toFixed(1)}" data-text-box-w="${cardW.toFixed(1)}" data-text-box-h="${cardH.toFixed(1)}">${cardInnerSvg}</g>`
      : cardInnerSvg;

    // Avoid overlapping a corner-dragged number badge when rendering the interactive delete "×" button
    const badgeNearTopRight =
      showTextNum &&
      badgeX + pillW > cardX + cardW - 34 &&
      badgeY < cardY + 26;
    const delX = badgeNearTopRight ? cardX + 4 : cardX + cardW - 4;
    const delY = cardY + 4;

    cardParts.push(`
      <g${hitAttr(interactive, hitId, activeHitId)}>
        ${wrappedCard}
        ${renderDeleteBadge(interactive, isActive, delX, delY, hitId)}
      </g>
    `);
  });

  // Layer order: Rails -> Nodes -> Connectors -> Text Boxes (so anchor dots & cards stay crisp and interactive)
  return {
    defs: defsArr.join('\n'),
    body: `<g id="timeline-template">${railParts.join('\n')}${nodeParts.join('\n')}${connectorParts.join('\n')}${cardParts.join('\n')}</g>`,
  };
}

/**
 * 4. Phased Roadmap
 */
export function renderRoadmap(
  state: InfographicState,
  bounds: LayoutBounds,
  palette: DerivedItemColor[],
  theme: CanvasTheme,
  interactive: boolean,
  activeHitId?: string | null
): TemplateRenderResult {
  const items = state.points.slice(0, 10);
  const n = Math.max(1, items.length);
  const t = state.transform ?? DEFAULT_TRANSFORM;
  const useCustom = hasUniversalCustomShape(state.shapePreset, state.customShape);
  const canvasBox = { x: 0, y: 0, w: bounds.width, h: bounds.height };
  const typo = state.typography;
  const { titleStyle, bodyStyle, titleWeight } = textStyleAttrs(typo);
  const fontStack = getSvgFontStack(typo.fontFamily);
  const bodySize = typo.bodySize;
  const titleSize = Math.max(13, bodySize + 2.5);
  const strokeW = state.markers.iconStrokeWidth ?? 2.1;

  const cols = n <= 5 ? n : Math.ceil(n / 2);
  const rows = n <= 5 ? 1 : 2;
  const gapX = Math.max(4, 16 + t.spacing * 0.4);
  const gapY = Math.max(6, 22 + t.spacing * 0.4);
  const colW = Math.max(96, (bounds.contentWidth - gapX * (cols - 1)) / cols);
  const rowH = Math.max(130, (bounds.contentHeight - 24 - gapY * (rows - 1)) / rows);

  const defsArr: string[] = [];
  const parts: string[] = [];

  items.forEach((item, i) => {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const x = bounds.padX + c * (colW + gapX);
    const y = bounds.contentTop + 12 + r * (rowH + gapY);
    const color = palette[i % palette.length];
    const resolved = resolveItemFill(`rm-fill-${i}`, color, state.colors, i);
    if (resolved.def) defsArr.push(resolved.def);

    const objStyle = resolveObjectRenderAttrs({
      idPrefix: `rm-st-${i}`,
      fillPaint: resolved.fill,
      foldPaint: resolved.foldFill,
      color,
      objectStyle: state.objectStyle,
      theme,
      canvasBounds: canvasBox,
    });
    if (objStyle.def) defsArr.push(objStyle.def);

    const itemPaints = resolveItemPaints(`rm-item-${i}`, item.overrides, theme, defsArr, canvasBox);

    const hitId = `point-${i}`;
    const isActive = interactive && activeHitId === hitId;
    const badgeStr = item.badge || String(i + 1).padStart(2, '0');

    const chevronH = 44;
    const tip = 14;
    const chevronPath = t.unitFlipH
      ? `M ${x + tip} ${y} L ${x + colW} ${y} L ${x + colW - tip} ${y + chevronH / 2} L ${x + colW} ${y + chevronH} L ${x + tip} ${y + chevronH} L ${x} ${y + chevronH / 2} Z`
      : c === 0
        ? `M ${x} ${y} L ${x + colW - tip} ${y} L ${x + colW} ${y + chevronH / 2} L ${x + colW - tip} ${y + chevronH} L ${x} ${y + chevronH} Z`
        : `M ${x} ${y} L ${x + colW - tip} ${y} L ${x + colW} ${y + chevronH / 2} L ${x + colW - tip} ${y + chevronH} L ${x} ${y + chevronH} L ${x + tip} ${y + chevronH / 2} Z`;

    const cardY = y + chevronH + 12;
    const cardH = Math.max(96, rowH - chevronH - 12);
    const titleLines = wrapText(applyTextCase(item.title, typo.titleTransform), Math.max(10, Math.floor((colW - 28) / (titleSize * 0.56))), 2);
    const descLines = wrapText(applyTextCase(item.desc, typo.bodyTransform), Math.max(14, Math.floor((colW - 28) / (bodySize * 0.54))), rows === 1 ? 5 : 3);

    const showCardMarker =
      useCustom ||
      shouldShowMarkerIn(state.markers, 'icon', 'shape') ||
      shouldShowMarkerIn(state.markers, 'icon', 'text');

    const rmNodeWScale = Math.max(0.55, Math.min(2.4, state.markers.nodeWidthScale ?? 1));
    const rmNodeHScale = Math.max(0.55, Math.min(2.4, state.markers.nodeHeightScale ?? 1));
    const rmBaseSize = 40;
    const rmW = rmBaseSize * rmNodeWScale;
    const rmH = rmBaseSize * rmNodeHScale;
    const rmPreserve = Math.abs(rmNodeWScale - rmNodeHScale) < 0.01;
    const rmOpt = useCustom
      ? getPlacedShapeOpticalOffset({
          shapePreset: state.shapePreset,
          customShape: state.customShape,
          width: rmW,
          height: rmH,
          preserveAspect: rmPreserve,
          transform: t,
          shapeGeometry: state.shapeGeometry,
        })
      : { dx: 0, dy: 0 };
    const rmCx = x + 14 + rmW / 2;
    const rmCy = cardY + 14 + rmH / 2;

    const emblemMarkup = useCustom
      ? `<g${interactive ? ' data-hit-part="shape"' : ''}>${renderPlacedCustomShape({
          shapePreset: state.shapePreset,
          customShape: state.customShape,
          cx: rmCx,
          cy: rmCy,
          width: rmW,
          height: rmH,
          preserveAspect: rmPreserve,
          color,
          fillPrimary: resolved.fill,
          fillSecondary: resolved.foldFill,
          transform: t,
          objectStyle: state.objectStyle,
          shapeGeometry: state.shapeGeometry,
          strokePaint: objStyle.strokePaint !== 'none' ? objStyle.strokePaint : undefined,
        })}${renderShapeMarkerContent({
          cx: rmCx + rmOpt.dx + (state.markers.iconOffsetX ?? 0),
          cy: rmCy + rmOpt.dy + (state.markers.iconOffsetY ?? 0),
          icon: item.icon,
          customIcon: item.customIcon,
          badge: badgeStr,
          markers: state.markers,
          defaultColor: objStyle.innerContrastColor,
          theme,
          fontFamily: typo.fontFamily,
          maxScale: 0.72,
          iconColorOverride: itemPaints.iconColor,
          numberColorOverride: itemPaints.numberColor,
        })}${renderNodeResizeHandles({
          interactive,
          isActive,
          cx: rmCx,
          cy: rmCy,
          halfW: rmW * 0.48,
          halfH: rmH * 0.48,
          baseSize: rmBaseSize,
          pointIndex: i,
        })}</g>`
      : showCardMarker
        ? `<g${interactive ? ' data-hit-part="shape"' : ''}><circle cx="${(x + 28).toFixed(1)}" cy="${(cardY + 28).toFixed(1)}" r="15" fill="${itemPaints.badgeBg ?? color.tintBg}" />
           ${renderSvgIcon(item.icon, x + 28, cardY + 28, Math.min(22, state.markers.iconSize * 0.8), itemPaints.iconColor ?? color.foldDark, strokeW, item.customIcon)}</g>`
        : '';

    parts.push(`
      <g${hitAttr(interactive, hitId, activeHitId)}>
        <g${interactive ? ' data-hit-part="shape"' : ''}>
          <path d="${chevronPath}" ${objStyle.mainAttrs} fill-opacity="${objStyle.isOutline ? '0' : color.opacity.toFixed(2)}" />
          ${
            shouldShowMarkerIn(state.markers, 'number', 'shape') || shouldShowMarkerIn(state.markers, 'number', 'text')
              ? `<text${interactive ? ' data-hit-part="badge"' : ''} x="${(x + colW / 2 + (c === 0 ? -4 : 3)).toFixed(1)}" y="${(y + 27).toFixed(1)}" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="${Math.min(18, Math.max(11, state.markers.numberSize * 0.82)).toFixed(1)}" font-weight="700" fill="${itemPaints.numberColor ?? objStyle.innerContrastColor}">PHASE ${escapeXml(badgeStr)}</text>`
              : ''
          }
        </g>
        <g${interactive ? ' data-hit-part="textbox"' : ''}>
          <rect x="${x.toFixed(1)}" y="${cardY.toFixed(1)}" width="${colW.toFixed(1)}" height="${cardH.toFixed(1)}" rx="14" fill="${itemPaints.cardFill}" stroke="${isActive ? '#2F5BFF' : itemPaints.cardStroke}" stroke-width="${isActive ? 2.2 : 1.2}" />
          ${titleLines
            .map(
              (line, idx) =>
                `<text x="${(x + 16).toFixed(1)}" y="${(cardY + (showCardMarker ? Math.max(68, rmH + 28) : 32) + idx * (titleSize * 1.24)).toFixed(1)}" font-family="${fontStack}" font-size="${titleSize.toFixed(1)}" font-weight="${titleWeight}"${titleStyle} fill="${itemPaints.titleColor}">${escapeXml(line)}</text>`
            )
            .join('')}
          ${descLines
            .map(
              (line, idx) =>
                `<text x="${(x + 16).toFixed(1)}" y="${(cardY + (showCardMarker ? Math.max(74, rmH + 34) : 38) + titleLines.length * (titleSize * 1.24) + idx * (bodySize * typo.lineHeight)).toFixed(1)}" font-family="${fontStack}" font-size="${bodySize.toFixed(1)}"${bodyStyle} fill="${itemPaints.bodyColor}">${escapeXml(line)}</text>`
            )
            .join('')}
          <rect x="${(x + 16).toFixed(1)}" y="${(cardY + cardH - 16).toFixed(1)}" width="${(colW - 32).toFixed(1)}" height="5" rx="2.5" fill="${theme.lineColor}" />
          <rect x="${(x + 16).toFixed(1)}" y="${(cardY + cardH - 16).toFixed(1)}" width="${(((colW - 32) * (i + 1)) / n).toFixed(1)}" height="5" rx="2.5" fill="${resolved.fill}" fill-opacity="${color.opacity.toFixed(2)}" />
        </g>
        ${emblemMarkup}
        ${renderDeleteBadge(interactive, isActive, x + colW - 4, y + 4, hitId)}
      </g>
    `);
  });

  return {
    defs: defsArr.join('\n'),
    body: `<g id="roadmap-template">${wrapCompositionGroup(bounds, t, parts.join('\n'))}</g>`,
  };
}

/**
 * 5. Conversion Funnel
 */
export function renderFunnel(
  state: InfographicState,
  bounds: LayoutBounds,
  palette: DerivedItemColor[],
  theme: CanvasTheme,
  interactive: boolean,
  activeHitId?: string | null
): TemplateRenderResult {
  const items = state.points.slice(0, 10);
  const n = Math.max(1, items.length);
  const t = state.transform ?? DEFAULT_TRANSFORM;
  const useCustom = hasUniversalCustomShape(state.shapePreset, state.customShape);
  const canvasBox = { x: 0, y: 0, w: bounds.width, h: bounds.height };

  const cx = bounds.width / 2;
  const cy = bounds.contentTop + bounds.contentHeight / 2;
  const maxTopW = Math.min(440, bounds.contentWidth * 0.42);
  const minBotW = Math.max(120, maxTopW * 0.34);
  const gap = Math.max(2, Math.min(28, 48 / n + t.spacing * 0.25));
  const totalH = bounds.contentHeight * 0.88;
  const startY = bounds.contentTop + (bounds.contentHeight - totalH) / 2;
  const stageH = Math.max(20, (totalH - gap * (n - 1)) / n);

  const defsArr: string[] = [];
  const stageShapes: string[] = [];
  const stageLabels: string[] = [];
  const callouts: string[] = [];

  const leftTargets: Array<{
    index: number;
    ax: number;
    ay: number;
    anchorMatrix: [number, number, number, number];
  }> = [];
  const rightTargets: Array<{
    index: number;
    ax: number;
    ay: number;
    anchorMatrix: [number, number, number, number];
  }> = [];

  items.forEach((item, i) => {
    const color = palette[i % palette.length];
    const hitId = `point-${i}`;
    const t0 = t.unitFlipV ? (n - i) / n : i / n;
    const t1 = t.unitFlipV ? (n - 1 - i) / n : (i + 1) / n;
    const wTop = maxTopW - (maxTopW - minBotW) * t0;
    const wBot = maxTopW - (maxTopW - minBotW) * t1;
    const y0 = startY + i * (stageH + gap);
    const y1 = y0 + stageH;
    const midY = (y0 + y1) / 2;
    const midW = (wTop + wBot) / 2;

    const resolved = resolveItemFill(`funnel-fill-${i}`, color, state.colors, i);
    if (resolved.def) defsArr.push(resolved.def);

    const objStyle = resolveObjectRenderAttrs({
      idPrefix: `funnel-st-${i}`,
      fillPaint: resolved.fill,
      foldPaint: resolved.foldFill,
      color,
      objectStyle: state.objectStyle,
      theme,
      canvasBounds: canvasBox,
    });
    if (objStyle.def) defsArr.push(objStyle.def);

    const itemPaints = resolveItemPaints(`funnel-item-${i}`, item.overrides, theme, defsArr, canvasBox);

    const isActive = interactive && activeHitId === hitId;
    const badgeStr = item.badge || String(i + 1).padStart(2, '0');

    if (useCustom) {
      stageShapes.push(`
        <g${hitAttr(interactive, hitId, activeHitId)}${interactive ? ' data-hit-part="shape"' : ''}>
          ${renderPlacedCustomShape({
            shapePreset: state.shapePreset,
            customShape: state.customShape,
            cx,
            cy: midY,
            width: midW * 1.05,
            height: stageH * 1.02,
            color,
            fillPrimary: resolved.fill,
            fillSecondary: resolved.foldFill,
            transform: t,
            preserveAspect: false,
            objectStyle: state.objectStyle,
            shapeGeometry: state.shapeGeometry,
            strokePaint: objStyle.strokePaint !== 'none' ? objStyle.strokePaint : undefined,
          })}
        </g>
      `);
    } else {
      const poly = `M ${(cx - wTop / 2).toFixed(1)} ${y0.toFixed(1)} L ${(cx + wTop / 2).toFixed(1)} ${y0.toFixed(1)} L ${(cx + wBot / 2).toFixed(1)} ${y1.toFixed(1)} L ${(cx - wBot / 2).toFixed(1)} ${y1.toFixed(1)} Z`;
      const stageRot = t.unitRotate ? ` transform="rotate(${t.unitRotate} ${cx.toFixed(1)} ${midY.toFixed(1)})"` : '';
      const activeOverride = isActive && !objStyle.isOutline && !objStyle.isFilledStroke ? ` stroke="#2F5BFF" stroke-width="2.5"` : '';
      stageShapes.push(`
        <g${hitAttr(interactive, hitId, activeHitId)}${interactive ? ' data-hit-part="shape"' : ''}${stageRot}>
          <path d="${poly}" ${objStyle.mainAttrs} fill-opacity="${objStyle.isOutline ? '0' : color.opacity.toFixed(2)}"${activeOverride} />
        </g>
      `);
    }

    const labelPt = applyCompositionToPoint(cx, midY, cx, cy, t);
    const stageMarker = renderShapeMarkerContent({
      cx: labelPt.x,
      cy: labelPt.y,
      icon: item.icon,
      customIcon: item.customIcon,
      badge: badgeStr,
      markers: state.markers,
      defaultColor: objStyle.innerContrastColor,
      theme,
      fontFamily: state.typography.fontFamily,
      maxScale: Math.max(0.58, Math.min(1.05, stageH / 58)),
      iconColorOverride: itemPaints.iconColor,
      numberColorOverride: itemPaints.numberColor,
    });
    if (stageMarker) {
      stageLabels.push(`<g pointer-events="none">${stageMarker}</g>`);
    }

    const rawSideIsLeft = (i + (t.unitFlipH ? 1 : 0)) % 2 === 0;
    const rawAnchorX = rawSideIsLeft ? cx - midW / 2 : cx + midW / 2;
    const wRatio = Math.max(0.28, midW / Math.max(1, maxTopW));
    const sxSign = rawSideIsLeft ? -1 : 1;
    const sySign = t.unitFlipV ? -1 : 1;
    const anchorPt = applyCompositionToPoint(rawAnchorX, midY, cx, cy, t);
    const anchorU = applyCompositionToPoint(rawAnchorX + sxSign * wRatio, midY, cx, cy, t);
    const anchorV = applyCompositionToPoint(rawAnchorX, midY + sySign, cx, cy, t);
    const anchorMatrix: [number, number, number, number] = [
      anchorU.x - anchorPt.x,
      anchorU.y - anchorPt.y,
      anchorV.x - anchorPt.x,
      anchorV.y - anchorPt.y,
    ];
    if (anchorPt.x <= cx) {
      leftTargets.push({ index: i, ax: anchorPt.x, ay: anchorPt.y, anchorMatrix });
    } else {
      rightTargets.push({ index: i, ax: anchorPt.x, ay: anchorPt.y, anchorMatrix });
    }
  });

  const minY = bounds.contentTop + 36;
  const maxY = bounds.contentBottom - 40;
  const minGap = Math.max(76, Math.min(115, bounds.contentHeight / Math.max(leftTargets.length, rightTargets.length, 2)));
  const leftYs = relaxYs(leftTargets.map((x) => x.ay), minGap, minY, maxY);
  const rightYs = relaxYs(rightTargets.map((x) => x.ay), minGap, minY, maxY);

  const leftLabelX = cx - maxTopW / 2 - 44;
  const rightLabelX = cx + maxTopW / 2 + 44;
  const leftMaxW = Math.max(145, leftLabelX - bounds.padX - 6);
  const rightMaxW = Math.max(145, bounds.width - bounds.padX - rightLabelX - 6);

  leftTargets.forEach((trg, idx) => {
    const item = items[trg.index];
    callouts.push(
      renderEditorialCallout(
        {
          index: trg.index,
          side: 'left',
          anchorX: trg.ax,
          anchorY: trg.ay,
          anchorMatrix: trg.anchorMatrix,
          labelX: leftLabelX,
          labelY: leftYs[idx],
          maxWidth: leftMaxW,
          badge: item.badge || String(trg.index + 1).padStart(2, '0'),
          icon: item.icon,
          customIcon: item.customIcon,
          title: item.title,
          desc: item.desc,
          color: palette[trg.index % palette.length],
          overrides: item.overrides,
        },
        state,
        theme,
        interactive,
        activeHitId,
        defsArr,
        canvasBox
      )
    );
  });

  rightTargets.forEach((trg, idx) => {
    const item = items[trg.index];
    callouts.push(
      renderEditorialCallout(
        {
          index: trg.index,
          side: 'right',
          anchorX: trg.ax,
          anchorY: trg.ay,
          anchorMatrix: trg.anchorMatrix,
          labelX: rightLabelX,
          labelY: rightYs[idx],
          maxWidth: rightMaxW,
          badge: item.badge || String(trg.index + 1).padStart(2, '0'),
          icon: item.icon,
          customIcon: item.customIcon,
          title: item.title,
          desc: item.desc,
          color: palette[trg.index % palette.length],
          overrides: item.overrides,
        },
        state,
        theme,
        interactive,
        activeHitId,
        defsArr,
        canvasBox
      )
    );
  });

  const compTf = buildCompositionTransform(cx, cy, t);

  return {
    defs: defsArr.join('\n'),
    body: `
      <g id="funnel-template">
        <g id="funnel-shapes"${compTf ? ` transform="${compTf}"` : ''}>${stageShapes.join('\n')}</g>
        <g id="funnel-labels">${stageLabels.join('\n')}</g>
        <g id="funnel-callouts">${callouts.join('\n')}</g>
      </g>
    `,
  };
}

/**
 * 6. Steps & Listicle
 */
export function renderSteps(
  state: InfographicState,
  bounds: LayoutBounds,
  palette: DerivedItemColor[],
  theme: CanvasTheme,
  interactive: boolean,
  activeHitId?: string | null
): TemplateRenderResult {
  const items = state.points.slice(0, 10);
  const n = Math.max(1, items.length);
  const layout = state.stepsLayout;
  const t = state.transform ?? DEFAULT_TRANSFORM;
  const useCustom = hasUniversalCustomShape(state.shapePreset, state.customShape);
  const canvasBox = { x: 0, y: 0, w: bounds.width, h: bounds.height };
  const typo = state.typography;
  const { titleStyle, bodyStyle, titleWeight } = textStyleAttrs(typo);
  const fontStack = getSvgFontStack(typo.fontFamily);
  const bodySize = typo.bodySize;
  const titleSize = Math.max(13, bodySize + 3);
  const strokeW = state.markers.iconStrokeWidth ?? 2.1;
  const defsArr: string[] = [];
  const parts: string[] = [];

  if (layout === 'horizontal') {
    const cols = n <= 5 ? n : Math.ceil(n / 2);
    const rows = n <= 5 ? 1 : 2;
    const gapX = Math.max(4, 18 + t.spacing * 0.4);
    const gapY = Math.max(6, 24 + t.spacing * 0.4);
    const cardW = Math.max(96, (bounds.contentWidth - gapX * (cols - 1)) / cols);
    const cardH = Math.min(rows === 1 ? 360 : 240, (bounds.contentHeight - 24 - gapY * (rows - 1)) / rows);
    const startY = bounds.contentTop + (bounds.contentHeight - (rows * cardH + (rows - 1) * gapY)) / 2;

    items.forEach((item, i) => {
      const r = Math.floor(i / cols);
      const c = i % cols;
      const x = bounds.padX + c * (cardW + gapX);
      const y = startY + r * (cardH + gapY);
      const color = palette[i % palette.length];
      const resolved = resolveItemFill(`st-fill-${i}`, color, state.colors, i);
      if (resolved.def) defsArr.push(resolved.def);

      const objStyle = resolveObjectRenderAttrs({
        idPrefix: `st-os-${i}`,
        fillPaint: resolved.fill,
        foldPaint: resolved.foldFill,
        color,
        objectStyle: state.objectStyle,
        theme,
        canvasBounds: canvasBox,
      });
      if (objStyle.def) defsArr.push(objStyle.def);

      const itemPaints = resolveItemPaints(`st-item-${i}`, item.overrides, theme, defsArr, canvasBox);

      const hitId = `point-${i}`;
      const isActive = interactive && activeHitId === hitId;
      const badgeStr = item.badge || String(i + 1).padStart(2, '0');
      const titleLines = wrapText(applyTextCase(item.title, typo.titleTransform), Math.max(10, Math.floor((cardW - 30) / (titleSize * 0.56))), 2);
      const descLines = wrapText(applyTextCase(item.desc, typo.bodyTransform), Math.max(14, Math.floor((cardW - 30) / (bodySize * 0.54))), rows === 1 ? 5 : 3);

      const stNodeWScale = Math.max(0.55, Math.min(2.4, state.markers.nodeWidthScale ?? 1));
      const stNodeHScale = Math.max(0.55, Math.min(2.4, state.markers.nodeHeightScale ?? 1));
      const stBaseSize = 48;
      const stW = stBaseSize * stNodeWScale;
      const stH = stBaseSize * stNodeHScale;
      const stPreserve = Math.abs(stNodeWScale - stNodeHScale) < 0.01;
      const stCx = x + 16 + stW / 2;
      const stCy = y + 16 + stH / 2;
      const stOpt = useCustom
        ? getPlacedShapeOpticalOffset({
            shapePreset: state.shapePreset,
            customShape: state.customShape,
            width: stW,
            height: stH,
            preserveAspect: stPreserve,
            transform: t,
            shapeGeometry: state.shapeGeometry,
          })
        : { dx: 0, dy: 0 };

      const badgeShape = useCustom
        ? renderPlacedCustomShape({
            shapePreset: state.shapePreset,
            customShape: state.customShape,
            cx: stCx,
            cy: stCy,
            width: stW,
            height: stH,
            preserveAspect: stPreserve,
            color,
            fillPrimary: resolved.fill,
            fillSecondary: resolved.foldFill,
            transform: t,
            objectStyle: state.objectStyle,
            shapeGeometry: state.shapeGeometry,
            strokePaint: objStyle.strokePaint !== 'none' ? objStyle.strokePaint : undefined,
          })
        : objStyle.isOutline
          ? `<rect x="${(x + 16).toFixed(1)}" y="${(y + 16).toFixed(1)}" width="${(44 * stNodeWScale).toFixed(1)}" height="${(44 * stNodeHScale).toFixed(1)}" rx="12" fill="none" stroke="${objStyle.strokePaint}" stroke-width="${objStyle.strokeWidth.toFixed(1)}" />`
          : `<rect x="${(x + 16).toFixed(1)}" y="${(y + 16).toFixed(1)}" width="${(44 * stNodeWScale).toFixed(1)}" height="${(44 * stNodeHScale).toFixed(1)}" rx="12" fill="${itemPaints.badgeBg ?? resolved.fill}" fill-opacity="${color.opacity.toFixed(2)}"${objStyle.isFilledStroke ? ` stroke="${objStyle.strokePaint}" stroke-width="${objStyle.strokeWidth.toFixed(1)}"` : ''} />`;

      const defaultBadgeContrast = objStyle.isOutline
        ? objStyle.innerContrastColor
        : itemPaints.badgeBgPrimaryHex
          ? getContrastText(itemPaints.badgeBgPrimaryHex)
          : color.textOnBase;

      parts.push(`
        <g${hitAttr(interactive, hitId, activeHitId)}>
          <g${interactive ? ' data-hit-part="textbox"' : ''}>
            <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cardW.toFixed(1)}" height="${cardH.toFixed(1)}" rx="16" fill="${itemPaints.cardFill}" stroke="${isActive ? '#2F5BFF' : itemPaints.cardStroke}" stroke-width="${isActive ? 2.2 : 1.2}" />
            ${
              shouldShowMarkerIn(state.markers, 'number', 'text')
                ? `<text${interactive ? ' data-hit-part="badge"' : ''} x="${(x + cardW - 16).toFixed(1)}" y="${(y + 44).toFixed(1)}" text-anchor="end" font-family="'JetBrains Mono', monospace" font-size="${Math.max(14, state.markers.numberSize * 1.15).toFixed(1)}" font-weight="800" fill="${itemPaints.numberColor ?? (theme.isDark ? 'rgba(255,255,255,0.16)' : '#DCE4FA')}">${escapeXml(badgeStr)}</text>`
                : ''
            }
            ${titleLines
              .map(
                (line, idx) =>
                  `<text x="${(x + 16).toFixed(1)}" y="${(y + Math.max(88, stH + 38) + idx * (titleSize * 1.24)).toFixed(1)}" font-family="${fontStack}" font-size="${titleSize.toFixed(1)}" font-weight="${titleWeight}"${titleStyle} fill="${itemPaints.titleColor}">${escapeXml(line)}</text>`
              )
              .join('')}
            ${descLines
              .map(
                (line, idx) =>
                  `<text x="${(x + 16).toFixed(1)}" y="${(y + Math.max(94, stH + 44) + titleLines.length * (titleSize * 1.24) + idx * (bodySize * typo.lineHeight)).toFixed(1)}" font-family="${fontStack}" font-size="${bodySize.toFixed(1)}"${bodyStyle} fill="${itemPaints.bodyColor}">${escapeXml(line)}</text>`
              )
              .join('')}
          </g>
          <g${interactive ? ' data-hit-part="shape"' : ''}>
            ${badgeShape}
            ${renderShapeMarkerContent({
              cx: (useCustom ? stCx : x + 16 + 22 * stNodeWScale) + stOpt.dx + (state.markers.iconOffsetX ?? 0),
              cy: (useCustom ? stCy : y + 16 + 22 * stNodeHScale) + stOpt.dy + (state.markers.iconOffsetY ?? 0),
              icon: item.icon,
              customIcon: item.customIcon,
              badge: badgeStr,
              markers: state.markers,
              defaultColor: defaultBadgeContrast,
              theme,
              fontFamily: typo.fontFamily,
              maxScale: 0.78,
              iconColorOverride: itemPaints.iconColor,
              numberColorOverride: itemPaints.numberColor,
            })}
            ${renderNodeResizeHandles({
              interactive,
              isActive,
              cx: useCustom ? stCx : x + 16 + 22 * stNodeWScale,
              cy: useCustom ? stCy : y + 16 + 22 * stNodeHScale,
              halfW: (useCustom ? stW : 44 * stNodeWScale) * 0.48,
              halfH: (useCustom ? stH : 44 * stNodeHScale) * 0.48,
              baseSize: stBaseSize,
              pointIndex: i,
            })}
          </g>
          ${renderDeleteBadge(interactive, isActive, x + cardW - 4, y + 4, hitId)}
        </g>
      `);
    });
  } else if (layout === 'vertical') {
    const gap = Math.max(4, Math.min(28, 70 / n + t.spacing * 0.25));
    const rowH = Math.min(96, Math.max(42, (bounds.contentHeight - 16 - gap * (n - 1)) / n));
    const totalH = n * rowH + (n - 1) * gap;
    const startY = bounds.contentTop + (bounds.contentHeight - totalH) / 2;
    const spineX = t.unitFlipH ? bounds.width - bounds.padX - 46 : bounds.padX + 46;
    const cardW = bounds.contentWidth - 94;
    const cardX = t.unitFlipH ? bounds.padX : spineX + 48;

    if (state.connector.showRailLine !== false) {
      parts.push(
        `<line x1="${spineX}" y1="${startY + rowH / 2}" x2="${spineX}" y2="${startY + totalH - rowH / 2}" stroke="${theme.connectorColor}" stroke-width="${Math.max(1.8, state.connector.width + 1)}"${connectorDashAttr(state.connector.style, state.connector.width)} />`
      );
    }

    items.forEach((item, i) => {
      const y = startY + i * (rowH + gap);
      const midY = y + rowH / 2;
      const color = palette[i % palette.length];
      const resolved = resolveItemFill(`st-fill-${i}`, color, state.colors, i);
      if (resolved.def) defsArr.push(resolved.def);

      const objStyle = resolveObjectRenderAttrs({
        idPrefix: `st-os-${i}`,
        fillPaint: resolved.fill,
        foldPaint: resolved.foldFill,
        color,
        objectStyle: state.objectStyle,
        theme,
        canvasBounds: canvasBox,
      });
      if (objStyle.def) defsArr.push(objStyle.def);

      const itemPaints = resolveItemPaints(`st-item-${i}`, item.overrides, theme, defsArr, canvasBox);

      const hitId = `point-${i}`;
      const isActive = interactive && activeHitId === hitId;
      const badgeStr = item.badge || String(i + 1).padStart(2, '0');
      const descLines = wrapText(applyTextCase(item.desc, typo.bodyTransform), Math.floor((cardW - 44) / (bodySize * 0.56)), rowH >= 74 ? 2 : 1);
      const rNode = Math.min(22, rowH * 0.38);
      const showTextIcon = shouldShowMarkerIn(state.markers, 'icon', 'text');

      const vWScale = Math.max(0.55, Math.min(2.4, state.markers.nodeWidthScale ?? 1));
      const vHScale = Math.max(0.55, Math.min(2.4, state.markers.nodeHeightScale ?? 1));
      const vBaseSize = rNode * 2.25;
      const vW = vBaseSize * vWScale;
      const vH = vBaseSize * vHScale;
      const vPreserve = Math.abs(vWScale - vHScale) < 0.01;
      const vOpt = useCustom
        ? getPlacedShapeOpticalOffset({
            shapePreset: state.shapePreset,
            customShape: state.customShape,
            width: vW,
            height: vH,
            preserveAspect: vPreserve,
            transform: t,
            shapeGeometry: state.shapeGeometry,
          })
        : { dx: 0, dy: 0 };

      const nodeShape = useCustom
        ? renderPlacedCustomShape({
            shapePreset: state.shapePreset,
            customShape: state.customShape,
            cx: spineX,
            cy: midY,
            width: vW,
            height: vH,
            preserveAspect: vPreserve,
            color,
            fillPrimary: resolved.fill,
            fillSecondary: resolved.foldFill,
            transform: t,
            objectStyle: state.objectStyle,
            shapeGeometry: state.shapeGeometry,
            strokePaint: objStyle.strokePaint !== 'none' ? objStyle.strokePaint : undefined,
          })
        : objStyle.isOutline
          ? `<ellipse cx="${spineX}" cy="${midY}" rx="${(rNode * vWScale).toFixed(1)}" ry="${(rNode * vHScale).toFixed(1)}" fill="${theme.bgFill ?? '#FFFFFF'}" stroke="${objStyle.strokePaint}" stroke-width="${objStyle.strokeWidth.toFixed(1)}" />`
          : `<ellipse cx="${spineX}" cy="${midY}" rx="${(rNode * vWScale).toFixed(1)}" ry="${(rNode * vHScale).toFixed(1)}" fill="${resolved.fill}" fill-opacity="${color.opacity.toFixed(2)}"${objStyle.isFilledStroke ? ` stroke="${objStyle.strokePaint}" stroke-width="${objStyle.strokeWidth.toFixed(1)}"` : ''} />`;

      parts.push(`
        <g${hitAttr(interactive, hitId, activeHitId)}>
          ${
            state.connector.style !== 'none' && state.connector.showConnectorLine !== false
              ? `<line${interactive ? ' data-hit-part="connector"' : ''} x1="${t.unitFlipH ? cardX + cardW : spineX + 20}" y1="${midY}" x2="${t.unitFlipH ? spineX - 20 : cardX}" y2="${midY}" stroke="${itemPaints.connectorColor}" stroke-width="${Math.max(1.2, state.connector.width)}"${connectorDashAttr(state.connector.style, state.connector.width)} />`
              : ''
          }
          <g${interactive ? ' data-hit-part="shape"' : ''}>
            ${nodeShape}
            ${renderShapeMarkerContent({
              cx: spineX + vOpt.dx + (state.markers.iconOffsetX ?? 0),
              cy: midY + vOpt.dy + (state.markers.iconOffsetY ?? 0),
              icon: item.icon,
              customIcon: item.customIcon,
              badge: badgeStr,
              markers: state.markers,
              defaultColor: objStyle.innerContrastColor,
              theme,
              fontFamily: typo.fontFamily,
              maxScale: 0.72,
              iconColorOverride: itemPaints.iconColor,
              numberColorOverride: itemPaints.numberColor,
            })}
            ${renderNodeResizeHandles({
              interactive,
              isActive,
              cx: spineX,
              cy: midY,
              halfW: (useCustom ? vW * 0.48 : rNode * vWScale),
              halfH: (useCustom ? vH * 0.48 : rNode * vHScale),
              baseSize: vBaseSize,
              pointIndex: i,
            })}
          </g>
          <g${interactive ? ' data-hit-part="textbox"' : ''}>
            <rect x="${cardX}" y="${y.toFixed(1)}" width="${cardW.toFixed(1)}" height="${rowH.toFixed(1)}" rx="12" fill="${itemPaints.cardFill}" stroke="${isActive ? '#2F5BFF' : itemPaints.cardStroke}" stroke-width="${isActive ? 2.2 : 1.1}" />
            ${
              showTextIcon
                ? renderSvgIcon(item.icon, cardX + 28, midY, Math.min(24, state.markers.iconSize * 0.86), itemPaints.iconColor ?? color.base, strokeW, item.customIcon)
                : ''
            }
            <text x="${(cardX + (showTextIcon ? 52 : 20)).toFixed(1)}" y="${(y + (descLines.length > 0 ? rowH * 0.42 : rowH * 0.56)).toFixed(1)}" font-family="${fontStack}" font-size="${titleSize.toFixed(1)}" font-weight="${titleWeight}"${titleStyle} fill="${itemPaints.titleColor}">${escapeXml(applyTextCase(item.title, typo.titleTransform))}</text>
            ${descLines
              .map(
                (line, idx) =>
                  `<text x="${(cardX + (showTextIcon ? 52 : 20)).toFixed(1)}" y="${(y + rowH * 0.42 + 19 + idx * (bodySize * typo.lineHeight * 0.94)).toFixed(1)}" font-family="${fontStack}" font-size="${bodySize.toFixed(1)}"${bodyStyle} fill="${itemPaints.bodyColor}">${escapeXml(line)}</text>`
              )
              .join('')}
          </g>
          ${renderDeleteBadge(interactive, isActive, cardX + cardW - 4, y + 4, hitId)}
        </g>
      `);
    });
  } else {
    const cols = n <= 3 ? 1 : 2;
    const rows = Math.ceil(n / cols);
    const gapX = Math.max(6, 22 + t.spacing * 0.4);
    const gapY = Math.max(6, 14 + t.spacing * 0.35);
    const cardW = (bounds.contentWidth - gapX * (cols - 1)) / cols;
    const cardH = Math.min(116, Math.max(54, (bounds.contentHeight - 16 - gapY * (rows - 1)) / rows));
    const totalH = rows * cardH + (rows - 1) * gapY;
    const startY = bounds.contentTop + (bounds.contentHeight - totalH) / 2;

    items.forEach((item, i) => {
      const c = i % cols;
      const r = Math.floor(i / cols);
      const x = bounds.padX + c * (cardW + gapX);
      const y = startY + r * (cardH + gapY);
      const color = palette[i % palette.length];
      const resolved = resolveItemFill(`st-fill-${i}`, color, state.colors, i);
      if (resolved.def) defsArr.push(resolved.def);

      const objStyle = resolveObjectRenderAttrs({
        idPrefix: `st-os-${i}`,
        fillPaint: resolved.fill,
        foldPaint: resolved.foldFill,
        color,
        objectStyle: state.objectStyle,
        theme,
        canvasBounds: canvasBox,
      });
      if (objStyle.def) defsArr.push(objStyle.def);

      const itemPaints = resolveItemPaints(`st-item-${i}`, item.overrides, theme, defsArr, canvasBox);

      const hitId = `point-${i}`;
      const isActive = interactive && activeHitId === hitId;
      const badgeStr = item.badge || String(i + 1).padStart(2, '0');
      const descLines = wrapText(applyTextCase(item.desc, typo.bodyTransform), Math.floor((cardW - 92) / (bodySize * 0.55)), cardH >= 88 ? 2 : 1);

      const lWScale = Math.max(0.55, Math.min(2.4, state.markers.nodeWidthScale ?? 1));
      const lHScale = Math.max(0.55, Math.min(2.4, state.markers.nodeHeightScale ?? 1));
      const lBaseSize = 54;
      const lW = lBaseSize * lWScale;
      const lH = lBaseSize * lHScale;
      const lPreserve = Math.abs(lWScale - lHScale) < 0.01;
      const lCx = x + 14 + lW / 2;
      const lCy = y + cardH / 2;
      const lOpt = useCustom
        ? getPlacedShapeOpticalOffset({
            shapePreset: state.shapePreset,
            customShape: state.customShape,
            width: lW,
            height: lH,
            preserveAspect: lPreserve,
            transform: t,
            shapeGeometry: state.shapeGeometry,
          })
        : { dx: 0, dy: 0 };

      const badgeTile = useCustom
        ? renderPlacedCustomShape({
            shapePreset: state.shapePreset,
            customShape: state.customShape,
            cx: lCx,
            cy: lCy,
            width: lW,
            height: lH,
            preserveAspect: lPreserve,
            color,
            fillPrimary: resolved.fill,
            fillSecondary: resolved.foldFill,
            transform: t,
            objectStyle: state.objectStyle,
            shapeGeometry: state.shapeGeometry,
            strokePaint: objStyle.strokePaint !== 'none' ? objStyle.strokePaint : undefined,
          })
        : objStyle.isOutline
          ? `<rect x="${(x + 14).toFixed(1)}" y="${(y + 14).toFixed(1)}" width="${(52 * lWScale).toFixed(1)}" height="${(cardH - 28).toFixed(1)}" rx="10" fill="none" stroke="${objStyle.strokePaint}" stroke-width="${objStyle.strokeWidth.toFixed(1)}" />`
          : `<rect x="${(x + 14).toFixed(1)}" y="${(y + 14).toFixed(1)}" width="${(52 * lWScale).toFixed(1)}" height="${(cardH - 28).toFixed(1)}" rx="10" fill="${itemPaints.badgeBg ?? resolved.fill}" fill-opacity="${color.opacity.toFixed(2)}"${objStyle.isFilledStroke ? ` stroke="${objStyle.strokePaint}" stroke-width="${objStyle.strokeWidth.toFixed(1)}"` : ''} />`;

      const defaultTileContrast = objStyle.isOutline
        ? objStyle.innerContrastColor
        : itemPaints.badgeBgPrimaryHex
          ? getContrastText(itemPaints.badgeBgPrimaryHex)
          : color.textOnBase;

      const textStartX = x + Math.max(82, (useCustom ? lW : 52 * lWScale) + 28);

      parts.push(`
        <g${hitAttr(interactive, hitId, activeHitId)}>
          <g${interactive ? ' data-hit-part="textbox"' : ''}>
            <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cardW.toFixed(1)}" height="${cardH.toFixed(1)}" rx="14" fill="${itemPaints.cardFill}" stroke="${isActive ? '#2F5BFF' : itemPaints.cardStroke}" stroke-width="${isActive ? 2.2 : 1.1}" />
            <text x="${textStartX.toFixed(1)}" y="${(y + cardH * 0.4).toFixed(1)}" font-family="${fontStack}" font-size="${titleSize.toFixed(1)}" font-weight="${titleWeight}"${titleStyle} fill="${itemPaints.titleColor}">${escapeXml(applyTextCase(item.title, typo.titleTransform))}</text>
            ${descLines
              .map(
                (line, idx) =>
                  `<text x="${textStartX.toFixed(1)}" y="${(y + cardH * 0.4 + 20 + idx * (bodySize * typo.lineHeight * 0.94)).toFixed(1)}" font-family="${fontStack}" font-size="${bodySize.toFixed(1)}"${bodyStyle} fill="${itemPaints.bodyColor}">${escapeXml(line)}</text>`
              )
              .join('')}
          </g>
          <g${interactive ? ' data-hit-part="shape"' : ''}>
            ${badgeTile}
            ${renderShapeMarkerContent({
              cx: (useCustom ? lCx : x + 14 + 26 * lWScale) + lOpt.dx + (state.markers.iconOffsetX ?? 0),
              cy: lCy + lOpt.dy + (state.markers.iconOffsetY ?? 0),
              icon: item.icon,
              customIcon: item.customIcon,
              badge: badgeStr,
              markers: state.markers,
              defaultColor: defaultTileContrast,
              theme,
              fontFamily: typo.fontFamily,
              maxScale: 0.8,
              iconColorOverride: itemPaints.iconColor,
              numberColorOverride: itemPaints.numberColor,
            })}
            ${renderNodeResizeHandles({
              interactive,
              isActive,
              cx: useCustom ? lCx : x + 14 + 26 * lWScale,
              cy: lCy,
              halfW: (useCustom ? lW : 52 * lWScale) * 0.48,
              halfH: (useCustom ? lH : cardH - 28) * 0.48,
              baseSize: lBaseSize,
              pointIndex: i,
            })}
          </g>
          ${renderDeleteBadge(interactive, isActive, x + cardW - 4, y + 4, hitId)}
        </g>
      `);
    });
  }

  return {
    defs: defsArr.join('\n'),
    body: `<g id="steps-template">${wrapCompositionGroup(bounds, t, parts.join('\n'))}</g>`,
  };
}

/**
 * 7. Bento-Box Modular Grid
 */
export function renderBento(
  state: InfographicState,
  bounds: LayoutBounds,
  palette: DerivedItemColor[],
  theme: CanvasTheme,
  interactive: boolean,
  activeHitId?: string | null
): TemplateRenderResult {
  const items = state.points.slice(0, 10);
  const n = Math.max(1, items.length);
  const t = state.transform ?? DEFAULT_TRANSFORM;
  const useCustom = hasUniversalCustomShape(state.shapePreset, state.customShape);
  const canvasBox = { x: 0, y: 0, w: bounds.width, h: bounds.height };
  const typo = state.typography;
  const { titleStyle, bodyStyle, titleWeight } = textStyleAttrs(typo);
  const fontStack = getSvgFontStack(typo.fontFamily);
  const bodySize = typo.bodySize;
  const strokeW = state.markers.iconStrokeWidth ?? 2.1;

  const gap = Math.max(4, Math.min(36, 14 + t.spacing * 0.3));
  const W = bounds.contentWidth;
  const H = bounds.contentHeight - 12;
  const x0 = bounds.padX;
  const y0 = bounds.contentTop + 6;

  interface Cell {
    c: number;
    r: number;
    cs: number;
    rs: number;
  }
  const totalCols = 12;
  let totalRows = 2;
  let cells: Cell[] = [];

  if (n === 1) {
    totalRows = 1;
    cells = [{ c: 0, r: 0, cs: 12, rs: 1 }];
  } else if (n === 2) {
    totalRows = 1;
    cells = [
      { c: 0, r: 0, cs: 7, rs: 1 },
      { c: 7, r: 0, cs: 5, rs: 1 },
    ];
  } else if (n === 3) {
    totalRows = 2;
    cells = [
      { c: 0, r: 0, cs: 6, rs: 2 },
      { c: 6, r: 0, cs: 6, rs: 1 },
      { c: 6, r: 1, cs: 6, rs: 1 },
    ];
  } else if (n === 4) {
    totalRows = 2;
    cells = [
      { c: 0, r: 0, cs: 7, rs: 1 },
      { c: 7, r: 0, cs: 5, rs: 1 },
      { c: 0, r: 1, cs: 5, rs: 1 },
      { c: 5, r: 1, cs: 7, rs: 1 },
    ];
  } else if (n === 5) {
    totalRows = 2;
    cells = [
      { c: 0, r: 0, cs: 5, rs: 2 },
      { c: 5, r: 0, cs: 4, rs: 1 },
      { c: 9, r: 0, cs: 3, rs: 1 },
      { c: 5, r: 1, cs: 3, rs: 1 },
      { c: 8, r: 1, cs: 4, rs: 1 },
    ];
  } else if (n === 6) {
    totalRows = 2;
    cells = [
      { c: 0, r: 0, cs: 5, rs: 1 },
      { c: 5, r: 0, cs: 4, rs: 1 },
      { c: 9, r: 0, cs: 3, rs: 1 },
      { c: 0, r: 1, cs: 3, rs: 1 },
      { c: 3, r: 1, cs: 4, rs: 1 },
      { c: 7, r: 1, cs: 5, rs: 1 },
    ];
  } else if (n === 7) {
    totalRows = 3;
    cells = [
      { c: 0, r: 0, cs: 5, rs: 2 },
      { c: 5, r: 0, cs: 4, rs: 1 },
      { c: 9, r: 0, cs: 3, rs: 1 },
      { c: 5, r: 1, cs: 3, rs: 1 },
      { c: 8, r: 1, cs: 4, rs: 1 },
      { c: 0, r: 2, cs: 6, rs: 1 },
      { c: 6, r: 2, cs: 6, rs: 1 },
    ];
  } else if (n === 8) {
    totalRows = 3;
    cells = [
      { c: 0, r: 0, cs: 6, rs: 1 },
      { c: 6, r: 0, cs: 3, rs: 1 },
      { c: 9, r: 0, cs: 3, rs: 1 },
      { c: 0, r: 1, cs: 4, rs: 1 },
      { c: 4, r: 1, cs: 4, rs: 1 },
      { c: 8, r: 1, cs: 4, rs: 1 },
      { c: 0, r: 2, cs: 6, rs: 1 },
      { c: 6, r: 2, cs: 6, rs: 1 },
    ];
  } else if (n === 9) {
    totalRows = 3;
    for (let i = 0; i < 9; i++) {
      cells.push({ c: (i % 3) * 4, r: Math.floor(i / 3), cs: 4, rs: 1 });
    }
  } else {
    totalRows = 3;
    cells = [
      { c: 0, r: 0, cs: 6, rs: 1 },
      { c: 6, r: 0, cs: 3, rs: 1 },
      { c: 9, r: 0, cs: 3, rs: 1 },
      { c: 0, r: 1, cs: 3, rs: 1 },
      { c: 3, r: 1, cs: 3, rs: 1 },
      { c: 6, r: 1, cs: 3, rs: 1 },
      { c: 9, r: 1, cs: 3, rs: 1 },
      { c: 0, r: 2, cs: 4, rs: 1 },
      { c: 4, r: 2, cs: 4, rs: 1 },
      { c: 8, r: 2, cs: 4, rs: 1 },
    ];
  }

  const unitW = (W - gap * (totalCols - 1)) / totalCols;
  const unitH = (H - gap * (totalRows - 1)) / totalRows;

  const defsArr: string[] = [];
  const parts: string[] = [];

  items.forEach((item, i) => {
    const cell = cells[i];
    const x = x0 + cell.c * (unitW + gap);
    const y = y0 + cell.r * (unitH + gap);
    const w = cell.cs * unitW + (cell.cs - 1) * gap;
    const h = cell.rs * unitH + (cell.rs - 1) * gap;

    const color = palette[i % palette.length];
    const resolved = resolveItemFill(`bento-fill-${i}`, color, state.colors, i);
    if (resolved.def) defsArr.push(resolved.def);

    const objStyle = resolveObjectRenderAttrs({
      idPrefix: `bento-st-${i}`,
      fillPaint: resolved.fill,
      foldPaint: resolved.foldFill,
      color,
      objectStyle: state.objectStyle,
      theme,
      canvasBounds: canvasBox,
    });
    if (objStyle.def) defsArr.push(objStyle.def);

    const itemPaints = resolveItemPaints(`bento-item-${i}`, item.overrides, theme, defsArr, canvasBox);

    const isHero = i === 0;
    const isHeroOutline = isHero && objStyle.isOutline;
    const cardFill = item.overrides?.cardFillColor
      ? itemPaints.cardFill
      : isHero
        ? isHeroOutline
          ? 'none'
          : resolved.fill
        : itemPaints.cardFill;
    const cardStroke = isActiveHit(interactive, activeHitId, `point-${i}`)
      ? '#2F5BFF'
      : isHero && (objStyle.isOutline || objStyle.isFilledStroke)
        ? objStyle.strokePaint
        : isHero
          ? 'none'
          : itemPaints.cardStroke;
    const cardStrokeW = isActiveHit(interactive, activeHitId, `point-${i}`)
      ? 2.4
      : isHero && (objStyle.isOutline || objStyle.isFilledStroke)
        ? objStyle.strokeWidth
        : 1.2;

    const titleCol = item.overrides?.titleColor
      ? itemPaints.titleColor
      : isHero
        ? isHeroOutline
          ? theme.titleColor
          : color.textOnBase
        : itemPaints.titleColor;
    const descCol = item.overrides?.bodyColor
      ? itemPaints.bodyColor
      : isHero
        ? isHeroOutline
          ? theme.bodyColor
          : color.textOnBase === '#FFFFFF'
            ? 'rgba(255,255,255,0.82)'
            : 'rgba(11,15,20,0.78)'
        : itemPaints.bodyColor;
    const hitId = `point-${i}`;
    const isActive = interactive && activeHitId === hitId;

    const titleSize = isHero ? Math.max(18, bodySize + 7) : w < 250 ? Math.max(13, bodySize + 1.5) : Math.max(14, bodySize + 3);
    const descSize = isHero ? bodySize + 1 : Math.max(10.5, bodySize - 0.5);
    const titleLines = wrapText(applyTextCase(item.title, typo.titleTransform), Math.max(10, Math.floor((w - 36) / (titleSize * 0.56))), 2);
    const maxDescLines = h > 220 ? 5 : h > 155 ? 3 : 2;
    const descLines = wrapText(applyTextCase(item.desc, typo.bodyTransform), Math.max(14, Math.floor((w - 36) / (descSize * 0.55))), maxDescLines);

    const badgeStr = item.badge || String(i + 1).padStart(2, '0');
    const pad = 20;

    const cornerArt = useCustom
      ? `<g opacity="${isHero ? '0.24' : '0.92'}">
           ${renderPlacedCustomShape({
             shapePreset: state.shapePreset,
             customShape: state.customShape,
             cx: x + w - (isHero ? 56 : 30),
             cy: isHero ? y + h - 56 : y + pad + 14,
             width: isHero ? Math.min(130, Math.min(w, h) * 0.44) : 34,
             height: isHero ? Math.min(130, Math.min(w, h) * 0.44) : 34,
             color: isHero ? { ...color, base: color.light, foldDark: color.textOnBase, opacity: 1 } : color,
             fillPrimary: isHero ? color.light : resolved.fill,
             fillSecondary: isHero ? color.textOnBase : resolved.foldFill,
             transform: t,
             objectStyle: state.objectStyle,
             shapeGeometry: state.shapeGeometry,
             strokePaint: objStyle.strokePaint !== 'none' ? objStyle.strokePaint : undefined,
           })}
         </g>`
      : isHero
        ? `<circle cx="${(x + w - 28).toFixed(1)}" cy="${(y + h - 28).toFixed(1)}" r="${Math.min(72, Math.min(w, h) * 0.28).toFixed(1)}" fill="${color.light}" fill-opacity="0.16" />`
        : `<rect x="${(x + pad).toFixed(1)}" y="${(y + h - 10).toFixed(1)}" width="34" height="4" rx="2" fill="${resolved.fill}" fill-opacity="${color.opacity.toFixed(2)}" />`;

    const showNum =
      shouldShowMarkerIn(state.markers, 'number', 'text') ||
      shouldShowMarkerIn(state.markers, 'number', 'shape');
    const showIcon =
      shouldShowMarkerIn(state.markers, 'icon', 'text') ||
      shouldShowMarkerIn(state.markers, 'icon', 'shape');

    const pillBg =
      itemPaints.badgeBg ??
      (isHero
        ? isHeroOutline
          ? resolved.fill
          : color.textOnBase === '#FFFFFF'
            ? 'rgba(255,255,255,0.18)'
            : 'rgba(11,15,20,0.12)'
        : resolved.fill);
    const pillTxt =
      itemPaints.numberColor ??
      (itemPaints.badgeBgPrimaryHex ? getContrastText(itemPaints.badgeBgPrimaryHex) : color.textOnBase);

    parts.push(`
      <g${hitAttr(interactive, hitId, activeHitId)}>
        <g${interactive ? ' data-hit-part="textbox"' : ''}>
          <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="18" fill="${cardFill}" fill-opacity="${isHero && !isHeroOutline ? color.opacity.toFixed(2) : '1'}" stroke="${cardStroke}" stroke-width="${cardStrokeW.toFixed(1)}" />
          ${titleLines
            .map(
              (line, idx) =>
                `<text x="${(x + pad).toFixed(1)}" y="${(y + pad + (isHero ? 62 : 52) + idx * (titleSize * 1.22)).toFixed(1)}" font-family="${fontStack}" font-size="${titleSize.toFixed(1)}" font-weight="${titleWeight}"${titleStyle} fill="${titleCol}">${escapeXml(line)}</text>`
            )
            .join('')}
          ${descLines
            .map(
              (line, idx) =>
                `<text x="${(x + pad).toFixed(1)}" y="${(y + pad + (isHero ? 68 : 58) + titleLines.length * (titleSize * 1.22) + idx * (descSize * typo.lineHeight)).toFixed(1)}" font-family="${fontStack}" font-size="${descSize.toFixed(1)}"${bodyStyle} fill="${descCol}">${escapeXml(line)}</text>`
            )
            .join('')}
        </g>
        <g${interactive ? ' data-hit-part="shape"' : ''}>${cornerArt}</g>
        ${
          showNum
            ? `<g${interactive ? ' data-hit-part="badge"' : ''}><rect x="${(x + pad).toFixed(1)}" y="${(y + pad).toFixed(1)}" width="42" height="24" rx="12" fill="${pillBg}" />
               <text x="${(x + pad + 21).toFixed(1)}" y="${(y + pad + 16).toFixed(1)}" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="${Math.min(15, state.markers.numberSize * 0.72).toFixed(1)}" font-weight="700" fill="${pillTxt}">${escapeXml(badgeStr)}</text></g>`
            : ''
        }
        ${
          showIcon && !useCustom
            ? `<g${interactive ? ' data-hit-part="shape"' : ''}>${renderSvgIcon(
                item.icon,
                x + w - pad - 14,
                y + pad + 12,
                Math.min(isHero ? 30 : 24, state.markers.iconSize * (isHero ? 1.1 : 0.88)),
                itemPaints.iconColor ?? (isHero && !isHeroOutline ? color.textOnBase : color.base),
                strokeW,
                item.customIcon
              )}</g>`
            : ''
        }
        ${renderDeleteBadge(interactive, isActive, x + w - 4, y + 4, hitId)}
      </g>
    `);
  });

  return {
    defs: defsArr.join('\n'),
    body: `<g id="bento-template">${wrapCompositionGroup(bounds, t, parts.join('\n'))}</g>`,
  };
}

function isActiveHit(interactive: boolean, activeHitId: string | null | undefined, hitId: string): boolean {
  return Boolean(interactive && activeHitId === hitId);
}

/**
 * 8. 2x2 Strategic Quadrant Matrix
 */
export function renderQuadrant(
  state: InfographicState,
  bounds: LayoutBounds,
  palette: DerivedItemColor[],
  theme: CanvasTheme,
  interactive: boolean,
  activeHitId?: string | null
): TemplateRenderResult {
  const items = state.points.slice(0, 4);
  const t = state.transform ?? DEFAULT_TRANSFORM;
  const useCustom = hasUniversalCustomShape(state.shapePreset, state.customShape);
  const canvasBox = { x: 0, y: 0, w: bounds.width, h: bounds.height };
  const typo = state.typography;
  const { titleStyle, bodyStyle, titleWeight } = textStyleAttrs(typo);
  const fontStack = getSvgFontStack(typo.fontFamily);
  const bodySize = typo.bodySize;
  const titleSize = Math.max(15, bodySize + 5);
  const strokeW = state.markers.iconStrokeWidth ?? 2.1;

  const padAxis = 42;
  const gridX = bounds.padX + padAxis;
  const gridY = bounds.contentTop + 18;
  const gridW = bounds.contentWidth - padAxis - 12;
  const gridH = bounds.contentHeight - padAxis - 18;
  const gap = Math.max(6, Math.min(40, 16 + t.spacing * 0.35));
  const cellW = (gridW - gap) / 2;
  const cellH = (gridH - gap) / 2;
  const midX = gridX + cellW + gap / 2;
  const midY = gridY + cellH + gap / 2;

  const defsArr: string[] = [];
  const parts: string[] = [];

  if (state.connector.style !== 'none') {
    parts.push(`
      <line x1="${gridX - 10}" y1="${midY}" x2="${gridX + gridW + 6}" y2="${midY}" stroke="${theme.connectorColor}" stroke-width="${Math.max(1.2, state.connector.width)}"${connectorDashAttr(state.connector.style, state.connector.width)} />
      <line x1="${midX}" y1="${gridY - 6}" x2="${midX}" y2="${gridY + gridH + 10}" stroke="${theme.connectorColor}" stroke-width="${Math.max(1.2, state.connector.width)}"${connectorDashAttr(state.connector.style, state.connector.width)} />
    `);
  }

  parts.push(`
    <text x="${(gridX - 24).toFixed(1)}" y="${midY.toFixed(1)}" transform="rotate(-90 ${(gridX - 24).toFixed(1)} ${midY.toFixed(1)})" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="11" font-weight="700" letter-spacing="0.1em" fill="${theme.mutedColor}">STRATEGIC IMPACT ↑</text>
    <text x="${midX.toFixed(1)}" y="${(gridY + gridH + 30).toFixed(1)}" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="11" font-weight="700" letter-spacing="0.1em" fill="${theme.mutedColor}">EXECUTION READINESS →</text>
  `);

  const quadLabels = [
    'QUADRANT I · PRIORITY',
    'QUADRANT II · CORE',
    'QUADRANT III · EFFICIENCY',
    'QUADRANT IV · EVALUATE',
  ];

  items.forEach((item, i) => {
    const c = i % 2;
    const r = Math.floor(i / 2);
    const x = gridX + c * (cellW + gap);
    const y = gridY + r * (cellH + gap);
    const color = palette[i % palette.length];
    const resolved = resolveItemFill(`quad-fill-${i}`, color, state.colors, i);
    if (resolved.def) defsArr.push(resolved.def);

    const objStyle = resolveObjectRenderAttrs({
      idPrefix: `quad-st-${i}`,
      fillPaint: resolved.fill,
      foldPaint: resolved.foldFill,
      color,
      objectStyle: state.objectStyle,
      theme,
      canvasBounds: canvasBox,
    });
    if (objStyle.def) defsArr.push(objStyle.def);

    const itemPaints = resolveItemPaints(`quad-item-${i}`, item.overrides, theme, defsArr, canvasBox);

    const hitId = `point-${i}`;
    const isActive = interactive && activeHitId === hitId;
    const badgeStr = item.badge || String(i + 1).padStart(2, '0');
    const titleLines = wrapText(applyTextCase(item.title, typo.titleTransform), Math.floor((cellW - 44) / (titleSize * 0.56)), 2);
    const descLines = wrapText(applyTextCase(item.desc, typo.bodyTransform), Math.floor((cellW - 44) / (bodySize * 0.55)), 4);

    const showNum =
      shouldShowMarkerIn(state.markers, 'number', 'text') ||
      shouldShowMarkerIn(state.markers, 'number', 'shape');
    const showIcon =
      shouldShowMarkerIn(state.markers, 'icon', 'text') ||
      shouldShowMarkerIn(state.markers, 'icon', 'shape');

    const cardStroke = isActive
      ? '#2F5BFF'
      : objStyle.isOutline || objStyle.isFilledStroke
        ? objStyle.strokePaint
        : itemPaints.cardStroke;
    const cardStrokeW = isActive
      ? 2.4
      : objStyle.isOutline || objStyle.isFilledStroke
        ? objStyle.strokeWidth
        : 1.2;

    parts.push(`
      <g${hitAttr(interactive, hitId, activeHitId)}>
        <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cellW.toFixed(1)}" height="${cellH.toFixed(1)}" rx="18" fill="${objStyle.isOutline ? 'none' : itemPaints.cardFill}" stroke="${cardStroke}" stroke-width="${cardStrokeW.toFixed(1)}" />
        ${
          !objStyle.isOutline
            ? `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cellW.toFixed(1)}" height="8" rx="4" fill="${resolved.fill}" fill-opacity="${color.opacity.toFixed(2)}" />`
            : ''
        }
        ${
          useCustom
            ? renderPlacedCustomShape({
                shapePreset: state.shapePreset,
                customShape: state.customShape,
                cx: x + cellW - 36,
                cy: y + 40,
                width: 42,
                height: 42,
                color,
                fillPrimary: resolved.fill,
                fillSecondary: resolved.foldFill,
                transform: t,
                objectStyle: state.objectStyle,
                shapeGeometry: state.shapeGeometry,
                strokePaint: objStyle.strokePaint !== 'none' ? objStyle.strokePaint : undefined,
              })
            : showIcon
              ? renderSvgIcon(item.icon, x + cellW - 30, y + 36, Math.min(28, state.markers.iconSize), itemPaints.iconColor ?? color.base, strokeW, item.customIcon)
              : ''
        }
        ${
          showNum
            ? `<rect x="${(x + 20).toFixed(1)}" y="${(y + 24).toFixed(1)}" width="42" height="24" rx="12" fill="${itemPaints.badgeBg ?? resolved.fill}" fill-opacity="${color.opacity.toFixed(2)}" />
               <text x="${(x + 41).toFixed(1)}" y="${(y + 40).toFixed(1)}" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="${Math.min(15, state.markers.numberSize * 0.72).toFixed(1)}" font-weight="700" fill="${itemPaints.numberColor ?? (itemPaints.badgeBgPrimaryHex ? getContrastText(itemPaints.badgeBgPrimaryHex) : color.textOnBase)}">${escapeXml(badgeStr)}</text>`
            : ''
        }
        <text x="${(x + (showNum ? 72 : 20)).toFixed(1)}" y="${(y + 40).toFixed(1)}" font-family="'JetBrains Mono', monospace" font-size="10.5" font-weight="600" letter-spacing="0.06em" fill="${theme.mutedColor}">${quadLabels[i]}</text>
        ${titleLines
          .map(
            (line, idx) =>
              `<text x="${(x + 20).toFixed(1)}" y="${(y + 80 + idx * (titleSize * 1.26)).toFixed(1)}" font-family="${fontStack}" font-size="${titleSize.toFixed(1)}" font-weight="${titleWeight}"${titleStyle} fill="${itemPaints.titleColor}">${escapeXml(line)}</text>`
          )
          .join('')}
        ${descLines
          .map(
            (line, idx) =>
              `<text x="${(x + 20).toFixed(1)}" y="${(y + 88 + titleLines.length * (titleSize * 1.26) + idx * (bodySize * typo.lineHeight)).toFixed(1)}" font-family="${fontStack}" font-size="${bodySize.toFixed(1)}"${bodyStyle} fill="${itemPaints.bodyColor}">${escapeXml(line)}</text>`
          )
          .join('')}
        ${renderDeleteBadge(interactive, isActive, x + cellW - 4, y + 4, hitId)}
      </g>
    `);
  });

  return {
    defs: defsArr.join('\n'),
    body: `<g id="quadrant-template">${wrapCompositionGroup(bounds, t, parts.join('\n'))}</g>`,
  };
}
