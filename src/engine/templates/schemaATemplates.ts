import {
  CanvasTheme,
  DerivedItemColor,
  getContrastText,
  resolveItemFill,
  resolveObjectRenderAttrs,
} from '../colorEngine';
import { renderSvgIcon } from '../icons';
import {
  escapeXml,
  MAIN_SHAPE_OPTICAL_CENTER,
  PINWHEEL_TABLE,
  relaxYs,
  transformPinwheelPoint,
  wrapText,
} from '../layoutMath';
import {
  applyCompositionToPoint,
  buildCompositionTransform,
  DEFAULT_TRANSFORM,
  hasUniversalCustomShape,
  renderPlacedCustomShape,
  renderShapeIn700Space,
  transformUnitLocalPoint,
} from '../shapeEngine';
import { InfographicState, ObjectTransform } from '../../types/infographic';
import {
  applyTextCase,
  CalloutSpec,
  getSvgFontStack,
  hitAttr,
  LayoutBounds,
  renderDeleteBadge,
  renderEditorialCallout,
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
        strokePaint: objStyle.strokePaint !== 'none' ? objStyle.strokePaint : undefined,
        scaleFactor: scale * (t.scale || 1),
      }
    );

    const isActive = interactive && activeHitId === hitId;
    petalsMarkup.push(`
      <g${hitAttr(interactive, hitId, activeHitId)}>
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
        <g${hitAttr(interactive, hitId, activeHitId)}>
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
            strokePaint: objStyle.strokePaint !== 'none' ? objStyle.strokePaint : undefined,
          })}
        </g>
      `);
    } else if (i === 0) {
      shapesMarkup.push(`
        <g${hitAttr(interactive, hitId, activeHitId)}>
          <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(2)}" ${objStyle.mainAttrs} fill-opacity="${objStyle.isOutline ? '0' : color.opacity.toFixed(2)}" />
        </g>
      `);
    } else {
      const x0 = cx - r;
      const x1 = cx + r;
      const d = `M ${x0.toFixed(2)} ${cy.toFixed(2)} A ${r.toFixed(2)} ${r.toFixed(2)} 0 0 0 ${x1.toFixed(2)} ${cy.toFixed(2)} Z`;
      shapesMarkup.push(`
        <g${hitAttr(interactive, hitId, activeHitId)}>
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
  const parts: string[] = [];

  const showTextNum = shouldShowMarkerIn(state.markers, 'number', 'text');
  const showTextIcon = shouldShowMarkerIn(state.markers, 'icon', 'text');

  if (n <= 5) {
    const railY = bounds.contentTop + bounds.contentHeight / 2;
    const inset = Math.max(46, Math.min(180, 64 - t.spacing * 0.45));
    const leftX = bounds.padX + inset;
    const rightX = bounds.width - bounds.padX - inset;
    const stepX = n === 1 ? 0 : (rightX - leftX) / (n - 1);
    const cardW = Math.max(130, Math.min(220, n === 1 ? 320 : stepX * 1.06 - t.spacing * 0.25));

    if (state.connector.style !== 'none') {
      parts.push(
        `<line x1="${leftX}" y1="${railY}" x2="${rightX}" y2="${railY}" stroke="${theme.connectorColor}" stroke-width="${Math.max(2, state.connector.width + 2.5)}"${connectorDashAttr(state.connector.style, state.connector.width + 1)} stroke-linecap="round" />`
      );
    }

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

      const nx = n === 1 ? bounds.width / 2 : leftX + i * stepX;
      const above = i % 2 === 0;
      const stemLen = Math.max(24, Math.min(82, bounds.contentHeight * 0.13 + t.spacing * 0.25));
      const cardY = above ? railY - stemLen - 126 : railY + stemLen;
      const hitId = `point-${i}`;
      const isActive = interactive && activeHitId === hitId;
      const badgeStr = item.badge || String(i + 1).padStart(2, '0');

      const titleLines = wrapText(applyTextCase(item.title, typo.titleTransform), Math.max(10, Math.floor((cardW - 24) / (titleSize * 0.56))), 2);
      const descLines = wrapText(applyTextCase(item.desc, typo.bodyTransform), Math.max(14, Math.floor((cardW - 24) / (bodySize * 0.54))), 3);

      const nodeGraphic = useCustom
        ? renderPlacedCustomShape({
            shapePreset: state.shapePreset,
            customShape: state.customShape,
            cx: nx,
            cy: railY,
            width: 54,
            height: 54,
            color,
            fillPrimary: resolved.fill,
            fillSecondary: resolved.foldFill,
            transform: t,
            objectStyle: state.objectStyle,
            strokePaint: objStyle.strokePaint !== 'none' ? objStyle.strokePaint : undefined,
          })
        : objStyle.isOutline
          ? `<circle cx="${nx.toFixed(1)}" cy="${railY}" r="22" fill="${theme.bgFill ?? '#FFFFFF'}" stroke="${objStyle.strokePaint}" stroke-width="${objStyle.strokeWidth.toFixed(1)}" />`
          : `<circle cx="${nx.toFixed(1)}" cy="${railY}" r="22" fill="${resolved.fill}" fill-opacity="${color.opacity.toFixed(2)}" stroke="${objStyle.isFilledStroke ? objStyle.strokePaint : (theme.bgFill ?? '#FFFFFF')}" stroke-width="${objStyle.isFilledStroke ? objStyle.strokeWidth.toFixed(1) : '4'}" />`;

      const pillBg = itemPaints.badgeBg ?? resolved.fill;
      const pillTxt =
        itemPaints.numberColor ??
        (itemPaints.badgeBgPrimaryHex ? getContrastText(itemPaints.badgeBgPrimaryHex) : color.textOnBase);
      const iconTxt = itemPaints.iconColor ?? color.base;

      const topRowY = cardY + 12;
      const hasTopMarker = showTextNum || showTextIcon;
      const textTopY = hasTopMarker ? cardY + 50 : cardY + 28;

      parts.push(`
        <g${hitAttr(interactive, hitId, activeHitId)}>
          ${
            state.connector.style !== 'none'
              ? `<line x1="${nx.toFixed(1)}" y1="${railY}" x2="${nx.toFixed(1)}" y2="${above ? railY - stemLen : railY + stemLen}" stroke="${itemPaints.connectorColor}" stroke-width="${Math.max(1.2, state.connector.width)}"${connectorDashAttr(state.connector.style, state.connector.width)} />`
              : ''
          }
          ${nodeGraphic}
          ${renderShapeMarkerContent({
            cx: nx,
            cy: railY,
            icon: item.icon,
            customIcon: item.customIcon,
            badge: badgeStr,
            markers: state.markers,
            defaultColor: objStyle.innerContrastColor,
            theme,
            fontFamily: typo.fontFamily,
            maxScale: 0.78,
            iconColorOverride: itemPaints.iconColor,
            numberColorOverride: itemPaints.numberColor,
          })}
          <rect x="${(nx - cardW / 2).toFixed(1)}" y="${cardY.toFixed(1)}" width="${cardW.toFixed(1)}" height="126" rx="14" fill="${itemPaints.cardFill}" stroke="${isActive ? '#2F5BFF' : itemPaints.cardStroke}" stroke-width="${isActive ? 2.2 : 1.2}" />
          ${
            showTextNum
              ? `<rect x="${(nx - cardW / 2 + 14).toFixed(1)}" y="${topRowY.toFixed(1)}" width="36" height="20" rx="10" fill="${pillBg}" fill-opacity="${color.opacity.toFixed(2)}" />
                 <text x="${(nx - cardW / 2 + 32).toFixed(1)}" y="${(topRowY + 13.5).toFixed(1)}" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="${Math.min(13, state.markers.numberSize * 0.68).toFixed(1)}" font-weight="700" fill="${pillTxt}">${escapeXml(badgeStr)}</text>`
              : ''
          }
          ${
            showTextIcon
              ? renderSvgIcon(
                  item.icon,
                  nx - cardW / 2 + (showTextNum ? 64 : 24),
                  topRowY + 10,
                  Math.min(20, state.markers.iconSize * 0.8),
                  iconTxt,
                  strokeW,
                  item.customIcon
                )
              : ''
          }
          ${titleLines
            .map(
              (line, idx) =>
                `<text x="${(nx - cardW / 2 + 14).toFixed(1)}" y="${(textTopY + idx * (titleSize * 1.22)).toFixed(1)}" font-family="${fontStack}" font-size="${titleSize.toFixed(1)}" font-weight="${titleWeight}"${titleStyle} fill="${itemPaints.titleColor}">${escapeXml(line)}</text>`
            )
            .join('')}
          ${descLines
            .map(
              (line, idx) =>
                `<text x="${(nx - cardW / 2 + 14).toFixed(1)}" y="${(textTopY + 4 + titleLines.length * (titleSize * 1.22) + idx * (bodySize * typo.lineHeight * 0.92)).toFixed(1)}" font-family="${fontStack}" font-size="${Math.max(10, bodySize - 1).toFixed(1)}"${bodyStyle} fill="${itemPaints.bodyColor}">${escapeXml(line)}</text>`
            )
            .join('')}
          ${renderDeleteBadge(interactive, isActive, nx + cardW / 2 - 4, cardY + 4, hitId)}
        </g>
      `);
    });
  } else {
    const topCount = Math.ceil(n / 2);
    const botCount = n - topCount;
    const rowSpread = Math.max(0.18, Math.min(0.28, 0.215 + t.spacing * 0.0007));
    const row1Y = bounds.contentTop + bounds.contentHeight * (0.5 - rowSpread);
    const row2Y = bounds.contentTop + bounds.contentHeight * (0.5 + rowSpread);
    const bendR = Math.abs(row2Y - row1Y) / 2;
    const railLeft = bounds.padX + 68;
    const railRight = bounds.width - bounds.padX - 68 - bendR * 0.45;

    if (state.connector.style !== 'none') {
      const snakePath = `M ${railLeft} ${row1Y} L ${railRight} ${row1Y} A ${bendR} ${bendR} 0 0 1 ${railRight} ${row2Y} L ${railLeft} ${row2Y}`;
      parts.push(
        `<path d="${snakePath}" fill="none" stroke="${theme.connectorColor}" stroke-width="${Math.max(2.5, state.connector.width + 3)}"${connectorDashAttr(state.connector.style, state.connector.width + 1)} stroke-linecap="round" />`
      );
    }

    const cardW = Math.max(120, Math.min(205, ((railRight - railLeft) / Math.max(topCount, botCount)) * 0.94 - t.spacing * 0.2));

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

      const isFirstRow = i < topCount;
      const ny = isFirstRow ? row1Y : row2Y;
      let nx = railLeft;
      if (isFirstRow) {
        nx = railLeft + (i / Math.max(1, topCount - 1)) * (railRight - railLeft);
      } else {
        const botIdx = i - topCount;
        nx = railRight - (botCount === 1 ? 0 : botIdx / Math.max(1, botCount - 1)) * (railRight - railLeft);
      }

      const cardAbove = ny < bounds.contentTop + bounds.contentHeight / 2;
      const cardH = 104;
      const cardY = cardAbove ? ny - cardH - 34 : ny + 34;
      const hitId = `point-${i}`;
      const isActive = interactive && activeHitId === hitId;
      const badgeStr = item.badge || String(i + 1).padStart(2, '0');
      const titleLines = wrapText(applyTextCase(item.title, typo.titleTransform), Math.max(10, Math.floor((cardW - 22) / (titleSize * 0.56))), 2);
      const descLines = wrapText(applyTextCase(item.desc, typo.bodyTransform), Math.max(13, Math.floor((cardW - 22) / (bodySize * 0.55))), 2);

      const nodeGraphic = useCustom
        ? renderPlacedCustomShape({
            shapePreset: state.shapePreset,
            customShape: state.customShape,
            cx: nx,
            cy: ny,
            width: 44,
            height: 44,
            color,
            fillPrimary: resolved.fill,
            fillSecondary: resolved.foldFill,
            transform: t,
            objectStyle: state.objectStyle,
            strokePaint: objStyle.strokePaint !== 'none' ? objStyle.strokePaint : undefined,
          })
        : objStyle.isOutline
          ? `<circle cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" r="18" fill="${theme.bgFill ?? '#FFFFFF'}" stroke="${objStyle.strokePaint}" stroke-width="${objStyle.strokeWidth.toFixed(1)}" />`
          : `<circle cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" r="18" fill="${resolved.fill}" fill-opacity="${color.opacity.toFixed(2)}" stroke="${objStyle.isFilledStroke ? objStyle.strokePaint : (theme.bgFill ?? '#FFFFFF')}" stroke-width="${objStyle.isFilledStroke ? objStyle.strokeWidth.toFixed(1) : '3.5'}" />`;

      parts.push(`
        <g${hitAttr(interactive, hitId, activeHitId)}>
          ${
            state.connector.style !== 'none'
              ? `<line x1="${nx.toFixed(1)}" y1="${ny.toFixed(1)}" x2="${nx.toFixed(1)}" y2="${(cardAbove ? ny - 34 : ny + 34).toFixed(1)}" stroke="${itemPaints.connectorColor}" stroke-width="${Math.max(1.2, state.connector.width)}"${connectorDashAttr(state.connector.style, state.connector.width)} />`
              : ''
          }
          ${nodeGraphic}
          ${renderShapeMarkerContent({
            cx: nx,
            cy: ny,
            icon: item.icon,
            customIcon: item.customIcon,
            badge: badgeStr,
            markers: state.markers,
            defaultColor: objStyle.innerContrastColor,
            theme,
            fontFamily: typo.fontFamily,
            maxScale: 0.65,
            iconColorOverride: itemPaints.iconColor,
            numberColorOverride: itemPaints.numberColor,
          })}
          <rect x="${(nx - cardW / 2).toFixed(1)}" y="${cardY.toFixed(1)}" width="${cardW.toFixed(1)}" height="${cardH}" rx="12" fill="${itemPaints.cardFill}" stroke="${isActive ? '#2F5BFF' : itemPaints.cardStroke}" stroke-width="${isActive ? 2.2 : 1.1}" />
          ${titleLines
            .map(
              (line, idx) =>
                `<text x="${(nx - cardW / 2 + 12).toFixed(1)}" y="${(cardY + 26 + idx * 17).toFixed(1)}" font-family="${fontStack}" font-size="${Math.max(12, titleSize - 1).toFixed(1)}" font-weight="${titleWeight}"${titleStyle} fill="${itemPaints.titleColor}">${escapeXml(line)}</text>`
            )
            .join('')}
          ${descLines
            .map(
              (line, idx) =>
                `<text x="${(nx - cardW / 2 + 12).toFixed(1)}" y="${(cardY + 30 + titleLines.length * 17 + idx * 15).toFixed(1)}" font-family="${fontStack}" font-size="${Math.max(10, bodySize - 1.5).toFixed(1)}"${bodyStyle} fill="${itemPaints.bodyColor}">${escapeXml(line)}</text>`
            )
            .join('')}
          ${renderDeleteBadge(interactive, isActive, nx + cardW / 2 - 4, cardY + 4, hitId)}
        </g>
      `);
    });
  }

  return {
    defs: defsArr.join('\n'),
    body: `<g id="timeline-template">${wrapCompositionGroup(bounds, t, parts.join('\n'))}</g>`,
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

    const emblemMarkup = useCustom
      ? `${renderPlacedCustomShape({
          shapePreset: state.shapePreset,
          customShape: state.customShape,
          cx: x + 32,
          cy: cardY + 32,
          width: 40,
          height: 40,
          color,
          fillPrimary: resolved.fill,
          fillSecondary: resolved.foldFill,
          transform: t,
          objectStyle: state.objectStyle,
          strokePaint: objStyle.strokePaint !== 'none' ? objStyle.strokePaint : undefined,
        })}${renderShapeMarkerContent({
          cx: x + 32,
          cy: cardY + 32,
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
        })}`
      : showCardMarker
        ? `<circle cx="${(x + 28).toFixed(1)}" cy="${(cardY + 28).toFixed(1)}" r="15" fill="${itemPaints.badgeBg ?? color.tintBg}" />
           ${renderSvgIcon(item.icon, x + 28, cardY + 28, Math.min(22, state.markers.iconSize * 0.8), itemPaints.iconColor ?? color.foldDark, strokeW, item.customIcon)}`
        : '';

    parts.push(`
      <g${hitAttr(interactive, hitId, activeHitId)}>
        <path d="${chevronPath}" ${objStyle.mainAttrs} fill-opacity="${objStyle.isOutline ? '0' : color.opacity.toFixed(2)}" />
        ${
          shouldShowMarkerIn(state.markers, 'number', 'shape') || shouldShowMarkerIn(state.markers, 'number', 'text')
            ? `<text x="${(x + colW / 2 + (c === 0 ? -4 : 3)).toFixed(1)}" y="${(y + 27).toFixed(1)}" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="${Math.min(18, Math.max(11, state.markers.numberSize * 0.82)).toFixed(1)}" font-weight="700" fill="${itemPaints.numberColor ?? objStyle.innerContrastColor}">PHASE ${escapeXml(badgeStr)}</text>`
            : ''
        }
        <rect x="${x.toFixed(1)}" y="${cardY.toFixed(1)}" width="${colW.toFixed(1)}" height="${cardH.toFixed(1)}" rx="14" fill="${itemPaints.cardFill}" stroke="${isActive ? '#2F5BFF' : itemPaints.cardStroke}" stroke-width="${isActive ? 2.2 : 1.2}" />
        ${emblemMarkup}
        ${titleLines
          .map(
            (line, idx) =>
              `<text x="${(x + 16).toFixed(1)}" y="${(cardY + (showCardMarker ? 68 : 32) + idx * (titleSize * 1.24)).toFixed(1)}" font-family="${fontStack}" font-size="${titleSize.toFixed(1)}" font-weight="${titleWeight}"${titleStyle} fill="${itemPaints.titleColor}">${escapeXml(line)}</text>`
          )
          .join('')}
        ${descLines
          .map(
            (line, idx) =>
              `<text x="${(x + 16).toFixed(1)}" y="${(cardY + (showCardMarker ? 74 : 38) + titleLines.length * (titleSize * 1.24) + idx * (bodySize * typo.lineHeight)).toFixed(1)}" font-family="${fontStack}" font-size="${bodySize.toFixed(1)}"${bodyStyle} fill="${itemPaints.bodyColor}">${escapeXml(line)}</text>`
          )
          .join('')}
        <rect x="${(x + 16).toFixed(1)}" y="${(cardY + cardH - 16).toFixed(1)}" width="${(colW - 32).toFixed(1)}" height="5" rx="2.5" fill="${theme.lineColor}" />
        <rect x="${(x + 16).toFixed(1)}" y="${(cardY + cardH - 16).toFixed(1)}" width="${(((colW - 32) * (i + 1)) / n).toFixed(1)}" height="5" rx="2.5" fill="${resolved.fill}" fill-opacity="${color.opacity.toFixed(2)}" />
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
        <g${hitAttr(interactive, hitId, activeHitId)}>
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
            strokePaint: objStyle.strokePaint !== 'none' ? objStyle.strokePaint : undefined,
          })}
        </g>
      `);
    } else {
      const poly = `M ${(cx - wTop / 2).toFixed(1)} ${y0.toFixed(1)} L ${(cx + wTop / 2).toFixed(1)} ${y0.toFixed(1)} L ${(cx + wBot / 2).toFixed(1)} ${y1.toFixed(1)} L ${(cx - wBot / 2).toFixed(1)} ${y1.toFixed(1)} Z`;
      const stageRot = t.unitRotate ? ` transform="rotate(${t.unitRotate} ${cx.toFixed(1)} ${midY.toFixed(1)})"` : '';
      const activeOverride = isActive && !objStyle.isOutline && !objStyle.isFilledStroke ? ` stroke="#2F5BFF" stroke-width="2.5"` : '';
      stageShapes.push(`
        <g${hitAttr(interactive, hitId, activeHitId)}${stageRot}>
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

      const badgeShape = useCustom
        ? renderPlacedCustomShape({
            shapePreset: state.shapePreset,
            customShape: state.customShape,
            cx: x + 38,
            cy: y + 38,
            width: 48,
            height: 48,
            color,
            fillPrimary: resolved.fill,
            fillSecondary: resolved.foldFill,
            transform: t,
            objectStyle: state.objectStyle,
            strokePaint: objStyle.strokePaint !== 'none' ? objStyle.strokePaint : undefined,
          })
        : objStyle.isOutline
          ? `<rect x="${(x + 16).toFixed(1)}" y="${(y + 16).toFixed(1)}" width="44" height="44" rx="12" fill="none" stroke="${objStyle.strokePaint}" stroke-width="${objStyle.strokeWidth.toFixed(1)}" />`
          : `<rect x="${(x + 16).toFixed(1)}" y="${(y + 16).toFixed(1)}" width="44" height="44" rx="12" fill="${itemPaints.badgeBg ?? resolved.fill}" fill-opacity="${color.opacity.toFixed(2)}"${objStyle.isFilledStroke ? ` stroke="${objStyle.strokePaint}" stroke-width="${objStyle.strokeWidth.toFixed(1)}"` : ''} />`;

      const defaultBadgeContrast = objStyle.isOutline
        ? objStyle.innerContrastColor
        : itemPaints.badgeBgPrimaryHex
          ? getContrastText(itemPaints.badgeBgPrimaryHex)
          : color.textOnBase;

      parts.push(`
        <g${hitAttr(interactive, hitId, activeHitId)}>
          <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cardW.toFixed(1)}" height="${cardH.toFixed(1)}" rx="16" fill="${itemPaints.cardFill}" stroke="${isActive ? '#2F5BFF' : itemPaints.cardStroke}" stroke-width="${isActive ? 2.2 : 1.2}" />
          ${badgeShape}
          ${renderShapeMarkerContent({
            cx: x + 38,
            cy: y + 38,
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
          ${
            shouldShowMarkerIn(state.markers, 'number', 'text')
              ? `<text x="${(x + cardW - 16).toFixed(1)}" y="${(y + 44).toFixed(1)}" text-anchor="end" font-family="'JetBrains Mono', monospace" font-size="${Math.max(14, state.markers.numberSize * 1.15).toFixed(1)}" font-weight="800" fill="${itemPaints.numberColor ?? (theme.isDark ? 'rgba(255,255,255,0.16)' : '#DCE4FA')}">${escapeXml(badgeStr)}</text>`
              : ''
          }
          ${titleLines
            .map(
              (line, idx) =>
                `<text x="${(x + 16).toFixed(1)}" y="${(y + 88 + idx * (titleSize * 1.24)).toFixed(1)}" font-family="${fontStack}" font-size="${titleSize.toFixed(1)}" font-weight="${titleWeight}"${titleStyle} fill="${itemPaints.titleColor}">${escapeXml(line)}</text>`
            )
            .join('')}
          ${descLines
            .map(
              (line, idx) =>
                `<text x="${(x + 16).toFixed(1)}" y="${(y + 94 + titleLines.length * (titleSize * 1.24) + idx * (bodySize * typo.lineHeight)).toFixed(1)}" font-family="${fontStack}" font-size="${bodySize.toFixed(1)}"${bodyStyle} fill="${itemPaints.bodyColor}">${escapeXml(line)}</text>`
            )
            .join('')}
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

    if (state.connector.style !== 'none') {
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

      const nodeShape = useCustom
        ? renderPlacedCustomShape({
            shapePreset: state.shapePreset,
            customShape: state.customShape,
            cx: spineX,
            cy: midY,
            width: rNode * 2.25,
            height: rNode * 2.25,
            color,
            fillPrimary: resolved.fill,
            fillSecondary: resolved.foldFill,
            transform: t,
            objectStyle: state.objectStyle,
            strokePaint: objStyle.strokePaint !== 'none' ? objStyle.strokePaint : undefined,
          })
        : objStyle.isOutline
          ? `<circle cx="${spineX}" cy="${midY}" r="${rNode.toFixed(1)}" fill="${theme.bgFill ?? '#FFFFFF'}" stroke="${objStyle.strokePaint}" stroke-width="${objStyle.strokeWidth.toFixed(1)}" />`
          : `<circle cx="${spineX}" cy="${midY}" r="${rNode.toFixed(1)}" fill="${resolved.fill}" fill-opacity="${color.opacity.toFixed(2)}"${objStyle.isFilledStroke ? ` stroke="${objStyle.strokePaint}" stroke-width="${objStyle.strokeWidth.toFixed(1)}"` : ''} />`;

      parts.push(`
        <g${hitAttr(interactive, hitId, activeHitId)}>
          ${
            state.connector.style !== 'none'
              ? `<line x1="${t.unitFlipH ? cardX + cardW : spineX + 20}" y1="${midY}" x2="${t.unitFlipH ? spineX - 20 : cardX}" y2="${midY}" stroke="${itemPaints.connectorColor}" stroke-width="${Math.max(1.2, state.connector.width)}"${connectorDashAttr(state.connector.style, state.connector.width)} />`
              : ''
          }
          ${nodeShape}
          ${renderShapeMarkerContent({
            cx: spineX,
            cy: midY,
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

      const badgeTile = useCustom
        ? renderPlacedCustomShape({
            shapePreset: state.shapePreset,
            customShape: state.customShape,
            cx: x + 40,
            cy: y + cardH / 2,
            width: 54,
            height: 54,
            color,
            fillPrimary: resolved.fill,
            fillSecondary: resolved.foldFill,
            transform: t,
            objectStyle: state.objectStyle,
            strokePaint: objStyle.strokePaint !== 'none' ? objStyle.strokePaint : undefined,
          })
        : objStyle.isOutline
          ? `<rect x="${(x + 14).toFixed(1)}" y="${(y + 14).toFixed(1)}" width="52" height="${(cardH - 28).toFixed(1)}" rx="10" fill="none" stroke="${objStyle.strokePaint}" stroke-width="${objStyle.strokeWidth.toFixed(1)}" />`
          : `<rect x="${(x + 14).toFixed(1)}" y="${(y + 14).toFixed(1)}" width="52" height="${(cardH - 28).toFixed(1)}" rx="10" fill="${itemPaints.badgeBg ?? resolved.fill}" fill-opacity="${color.opacity.toFixed(2)}"${objStyle.isFilledStroke ? ` stroke="${objStyle.strokePaint}" stroke-width="${objStyle.strokeWidth.toFixed(1)}"` : ''} />`;

      const defaultTileContrast = objStyle.isOutline
        ? objStyle.innerContrastColor
        : itemPaints.badgeBgPrimaryHex
          ? getContrastText(itemPaints.badgeBgPrimaryHex)
          : color.textOnBase;

      parts.push(`
        <g${hitAttr(interactive, hitId, activeHitId)}>
          <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cardW.toFixed(1)}" height="${cardH.toFixed(1)}" rx="14" fill="${itemPaints.cardFill}" stroke="${isActive ? '#2F5BFF' : itemPaints.cardStroke}" stroke-width="${isActive ? 2.2 : 1.1}" />
          ${badgeTile}
          ${renderShapeMarkerContent({
            cx: x + 40,
            cy: y + cardH / 2,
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
          <text x="${(x + 82).toFixed(1)}" y="${(y + cardH * 0.4).toFixed(1)}" font-family="${fontStack}" font-size="${titleSize.toFixed(1)}" font-weight="${titleWeight}"${titleStyle} fill="${itemPaints.titleColor}">${escapeXml(applyTextCase(item.title, typo.titleTransform))}</text>
          ${descLines
            .map(
              (line, idx) =>
                `<text x="${(x + 82).toFixed(1)}" y="${(y + cardH * 0.4 + 20 + idx * (bodySize * typo.lineHeight * 0.94)).toFixed(1)}" font-family="${fontStack}" font-size="${bodySize.toFixed(1)}"${bodyStyle} fill="${itemPaints.bodyColor}">${escapeXml(line)}</text>`
            )
            .join('')}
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
        <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="18" fill="${cardFill}" fill-opacity="${isHero && !isHeroOutline ? color.opacity.toFixed(2) : '1'}" stroke="${cardStroke}" stroke-width="${cardStrokeW.toFixed(1)}" />
        ${cornerArt}
        ${
          showNum
            ? `<rect x="${(x + pad).toFixed(1)}" y="${(y + pad).toFixed(1)}" width="42" height="24" rx="12" fill="${pillBg}" />
               <text x="${(x + pad + 21).toFixed(1)}" y="${(y + pad + 16).toFixed(1)}" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="${Math.min(15, state.markers.numberSize * 0.72).toFixed(1)}" font-weight="700" fill="${pillTxt}">${escapeXml(badgeStr)}</text>`
            : ''
        }
        ${
          showIcon && !useCustom
            ? renderSvgIcon(
                item.icon,
                x + w - pad - 14,
                y + pad + 12,
                Math.min(isHero ? 30 : 24, state.markers.iconSize * (isHero ? 1.1 : 0.88)),
                itemPaints.iconColor ?? (isHero && !isHeroOutline ? color.textOnBase : color.base),
                strokeW,
                item.customIcon
              )
            : ''
        }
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
