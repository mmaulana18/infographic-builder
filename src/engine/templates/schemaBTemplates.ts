import {
  CanvasTheme,
  DerivedItemColor,
  resolveItemFill,
  resolveObjectRenderAttrs,
  resolvePaintSpec,
} from '../colorEngine';
import { allocateWaffle100, escapeXml, formatMetric } from '../layoutMath';
import {
  buildCompositionTransform,
  DEFAULT_TRANSFORM,
  hasUniversalCustomShape,
  renderPlacedCustomShape,
} from '../shapeEngine';
import { InfographicState, ObjectTransform } from '../../types/infographic';
import { applyTextCase, getSvgFontStack, hitAttr, LayoutBounds, renderDeleteBadge } from './chrome';
import { TemplateRenderResult } from './schemaATemplates';

function niceMaxValue(maxVal: number): number {
  const safe = Math.max(1, maxVal);
  const mag = Math.pow(10, Math.floor(Math.log10(safe)));
  const norm = safe / mag;
  let step = 1;
  if (norm <= 1.2) step = 1.2;
  else if (norm <= 2) step = 2;
  else if (norm <= 2.5) step = 2.5;
  else if (norm <= 5) step = 5;
  else if (norm <= 8) step = 8;
  else step = 10;
  const candidate = step * mag;
  return candidate < safe ? candidate * 1.15 : candidate;
}

function wrapChartTransform(bounds: LayoutBounds, t: ObjectTransform, inner: string): string {
  const cx = bounds.width / 2;
  const cy = bounds.contentTop + bounds.contentHeight / 2;
  const tf = buildCompositionTransform(cx, cy, t);
  return tf ? `<g transform="${tf}">${inner}</g>` : inner;
}

/**
 * Schema B.1: Custom-Shape Bar Chart — 6 skins + Universal Custom Shape + Solid/Outline/Stroke + Per-Item Paint
 */
export function renderBarChart(
  state: InfographicState,
  bounds: LayoutBounds,
  palette: DerivedItemColor[],
  theme: CanvasTheme,
  interactive: boolean,
  activeHitId?: string | null
): TemplateRenderResult {
  const rows = state.series.slice(0, 10);
  const n = Math.max(1, rows.length);
  const skin = state.barSkin;
  const t = state.transform ?? DEFAULT_TRANSFORM;
  const useCustom = hasUniversalCustomShape(state.shapePreset, state.customShape);
  const canvasBox = { x: 0, y: 0, w: bounds.width, h: bounds.height };
  const typo = state.typography;
  const fontStack = getSvgFontStack(typo.fontFamily);
  const bodySize = typo.bodySize;
  const bodyItalicAttr = typo.bodyItalic ? ' font-style="italic"' : '';

  const chartLeft = bounds.padX + 54;
  const chartRight = bounds.width - bounds.padX - 18;
  const chartTop = bounds.contentTop + 34;
  const chartBottom = bounds.contentBottom - 46;
  const chartW = chartRight - chartLeft;
  const chartH = chartBottom - chartTop;

  const rawMax = Math.max(...rows.map((r) => Math.max(0, r.value)), 1);
  const yMax = niceMaxValue(rawMax);
  const gridSteps = 4;

  const defsArr: string[] = [];
  const gridSvg: string[] = [];
  const barsSvg: string[] = [];

  for (let s = 0; s <= gridSteps; s++) {
    const frac = s / gridSteps;
    const y = t.unitFlipV ? chartTop + frac * chartH : chartBottom - frac * chartH;
    const tickVal = Math.round(frac * yMax);
    gridSvg.push(`
      <line x1="${chartLeft}" y1="${y.toFixed(1)}" x2="${chartRight}" y2="${y.toFixed(1)}" stroke="${theme.lineColor}" stroke-width="${s === 0 ? 1.5 : 1}" stroke-dasharray="${s === 0 ? '' : '4 4'}" />
      <text x="${chartLeft - 12}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-family="'JetBrains Mono', monospace" font-size="11.5" fill="${theme.mutedColor}">${escapeXml(formatMetric(tickVal, state.seriesUnit))}</text>
    `);
  }

  const slotW = chartW / n;
  const fillRatio = Math.max(0.24, Math.min(0.86, 0.56 - t.spacing * 0.0034));
  const barW = Math.min(110, Math.max(16, slotW * fillRatio));

  rows.forEach((row, i) => {
    const color = palette[i % palette.length];
    const hitId = `series-${i}`;
    const isActive = interactive && activeHitId === hitId;
    const val = Math.max(0, row.value);
    const ratio = Math.min(1, val / yMax);
    const h = Math.max(14, ratio * chartH);

    const cx = chartLeft + slotW * (i + 0.5);
    const x = cx - barW / 2;
    const y = t.unitFlipV ? chartTop : chartBottom - h;
    const baseEdgeY = t.unitFlipV ? chartTop : chartBottom;
    const tipEdgeY = t.unitFlipV ? chartTop + h : chartBottom - h;

    const resolved = resolveItemFill(`bar-fill-${i}`, color, state.colors, i);
    if (resolved.def) defsArr.push(resolved.def);

    const objStyle = resolveObjectRenderAttrs({
      idPrefix: `bar-st-${i}`,
      fillPaint: resolved.fill,
      foldPaint: resolved.foldFill,
      color,
      objectStyle: state.objectStyle,
      theme,
      canvasBounds: canvasBox,
    });
    if (objStyle.def) defsArr.push(objStyle.def);

    const labelPaintR = resolvePaintSpec(
      `bar-lbl-${i}`,
      row.overrides?.labelColor,
      theme.bodyColor,
      canvasBox
    );
    if (labelPaintR.def) defsArr.push(labelPaintR.def);
    const valPaintR = resolvePaintSpec(
      `bar-val-${i}`,
      row.overrides?.valueColor,
      theme.numberColorOverride ?? theme.titleColor,
      canvasBox
    );
    if (valPaintR.def) defsArr.push(valPaintR.def);

    const opAttr = !objStyle.isOutline && color.opacity < 0.999 ? ` fill-opacity="${color.opacity.toFixed(2)}"` : '';
    const activeExtra = isActive && !objStyle.isOutline && !objStyle.isFilledStroke ? ` stroke="#2F5BFF" stroke-width="2.5"` : '';
    const barPaintAttrs = `${objStyle.mainAttrs}${opAttr}${activeExtra}`;

    let shapeMarkup = '';

    if (useCustom) {
      shapeMarkup = renderPlacedCustomShape({
        shapePreset: state.shapePreset,
        customShape: state.customShape,
        cx,
        cy: y + h / 2,
        width: barW * 1.06,
        height: h,
        color,
        fillPrimary: resolved.fill,
        fillSecondary: resolved.foldFill,
        transform: t,
        preserveAspect: false,
        objectStyle: state.objectStyle,
        shapeGeometry: state.shapeGeometry,
        strokePaint: objStyle.strokePaint !== 'none' ? objStyle.strokePaint : undefined,
      });
    } else if (skin === 'folded-ribbon') {
      const foldH = Math.min(barW * 0.42, h * 0.4, 28);
      const r = Math.min(14, barW * 0.22);
      const backTab = `M ${(x + barW * 0.42).toFixed(1)} ${y.toFixed(1)} L ${(x + barW).toFixed(1)} ${y.toFixed(1)} L ${(x + barW).toFixed(1)} ${(y + foldH * 1.45).toFixed(1)} L ${(x + barW * 0.42).toFixed(1)} ${(y + foldH * 1.45).toFixed(1)} Z`;
      const frontPath = `M ${x.toFixed(1)} ${(y + foldH).toFixed(1)} Q ${x.toFixed(1)} ${y.toFixed(1)} ${(x + r * 1.3).toFixed(1)} ${y.toFixed(1)} L ${(x + barW * 0.68).toFixed(1)} ${y.toFixed(1)} Q ${(x + barW).toFixed(1)} ${y.toFixed(1)} ${(x + barW).toFixed(1)} ${(y + foldH).toFixed(1)} L ${(x + barW).toFixed(1)} ${(y + h).toFixed(1)} L ${x.toFixed(1)} ${(y + h).toFixed(1)} Z`;
      const curlLip = `M ${(x + barW * 0.64).toFixed(1)} ${y.toFixed(1)} Q ${(x + barW).toFixed(1)} ${y.toFixed(1)} ${(x + barW).toFixed(1)} ${(y + foldH).toFixed(1)} L ${(x + barW * 0.64).toFixed(1)} ${(y + foldH).toFixed(1)} Z`;
      const sx = t.unitFlipH ? -1 : 1;
      const sy = t.unitFlipV ? -1 : 1;
      const unitTf =
        sx !== 1 || sy !== 1 || t.unitRotate
          ? ` transform="translate(${cx.toFixed(1)}, ${(y + h / 2).toFixed(1)}) rotate(${t.unitRotate}) scale(${sx}, ${sy}) translate(${(-cx).toFixed(1)}, ${(-(y + h / 2)).toFixed(1)})"`
          : '';
      shapeMarkup = `
        <g${unitTf}>
          ${!objStyle.isOutline ? `<path d="${backTab}" fill="${color.foldShadow}" opacity="0.4" />` : ''}
          <path d="${frontPath}" ${barPaintAttrs} />
          <path d="${curlLip}" ${objStyle.secondaryAttrs}${opAttr} />
        </g>
      `;
    } else if (skin === 'capsule-pill') {
      const r = Math.min(barW / 2, h / 2);
      const d = t.unitFlipV
        ? `M ${x.toFixed(1)} ${chartTop.toFixed(1)} L ${x.toFixed(1)} ${(tipEdgeY - r).toFixed(1)} A ${r.toFixed(1)} ${r.toFixed(1)} 0 0 0 ${(x + barW).toFixed(1)} ${(tipEdgeY - r).toFixed(1)} L ${(x + barW).toFixed(1)} ${chartTop.toFixed(1)} Z`
        : `M ${x.toFixed(1)} ${chartBottom.toFixed(1)} L ${x.toFixed(1)} ${(y + r).toFixed(1)} A ${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${(x + barW).toFixed(1)} ${(y + r).toFixed(1)} L ${(x + barW).toFixed(1)} ${chartBottom.toFixed(1)} Z`;
      shapeMarkup = `
        <path d="${d}" ${barPaintAttrs} />
        ${!objStyle.isOutline ? `<line x1="${(x + barW * 0.28).toFixed(1)}" y1="${(y + r + 8).toFixed(1)}" x2="${(x + barW * 0.28).toFixed(1)}" y2="${(y + h - 10).toFixed(1)}" stroke="${color.textOnBase}" stroke-opacity="0.16" stroke-width="3" stroke-linecap="round" />` : ''}
      `;
    } else if (skin === 'cone-peak') {
      const tipR = Math.min(8, barW * 0.14);
      const d = t.unitFlipV
        ? `M ${x.toFixed(1)} ${chartTop.toFixed(1)} Q ${(cx - barW * 0.18).toFixed(1)} ${(chartTop + h * 0.58).toFixed(1)} ${(cx - tipR * 0.4).toFixed(1)} ${(tipEdgeY - 2).toFixed(1)} Q ${cx.toFixed(1)} ${(tipEdgeY + 2).toFixed(1)} ${(cx + tipR * 0.4).toFixed(1)} ${(tipEdgeY - 2).toFixed(1)} Q ${(cx + barW * 0.18).toFixed(1)} ${(chartTop + h * 0.58).toFixed(1)} ${(x + barW).toFixed(1)} ${chartTop.toFixed(1)} Z`
        : `M ${x.toFixed(1)} ${chartBottom.toFixed(1)} Q ${(cx - barW * 0.18).toFixed(1)} ${(y + h * 0.42).toFixed(1)} ${(cx - tipR * 0.4).toFixed(1)} ${(y + 2).toFixed(1)} Q ${cx.toFixed(1)} ${(y - 2).toFixed(1)} ${(cx + tipR * 0.4).toFixed(1)} ${(y + 2).toFixed(1)} Q ${(cx + barW * 0.18).toFixed(1)} ${(y + h * 0.42).toFixed(1)} ${(x + barW).toFixed(1)} ${chartBottom.toFixed(1)} Z`;
      shapeMarkup = `<path d="${d}" ${barPaintAttrs} />`;
    } else if (skin === 'classic-bar') {
      const r = 8;
      const d = t.unitFlipV
        ? `M ${x.toFixed(1)} ${chartTop.toFixed(1)} L ${(x + barW).toFixed(1)} ${chartTop.toFixed(1)} L ${(x + barW).toFixed(1)} ${(tipEdgeY - r).toFixed(1)} Q ${(x + barW).toFixed(1)} ${tipEdgeY.toFixed(1)} ${(x + barW - r).toFixed(1)} ${tipEdgeY.toFixed(1)} L ${(x + r).toFixed(1)} ${tipEdgeY.toFixed(1)} Q ${x.toFixed(1)} ${tipEdgeY.toFixed(1)} ${x.toFixed(1)} ${(tipEdgeY - r).toFixed(1)} Z`
        : `M ${x.toFixed(1)} ${chartBottom.toFixed(1)} L ${x.toFixed(1)} ${(y + r).toFixed(1)} Q ${x.toFixed(1)} ${y.toFixed(1)} ${(x + r).toFixed(1)} ${y.toFixed(1)} L ${(x + barW - r).toFixed(1)} ${y.toFixed(1)} Q ${(x + barW).toFixed(1)} ${y.toFixed(1)} ${(x + barW).toFixed(1)} ${(y + r).toFixed(1)} L ${(x + barW).toFixed(1)} ${chartBottom.toFixed(1)} Z`;
      shapeMarkup = `<path d="${d}" ${barPaintAttrs} />`;
    } else if (skin === 'lollipop-pin') {
      const pinR = Math.min(24, barW * 0.42);
      const headY = t.unitFlipV
        ? Math.max(chartTop + pinR + 4, tipEdgeY - pinR * 0.2)
        : Math.min(chartBottom - pinR - 4, y + pinR * 0.2);
      const stemStroke = objStyle.isOutline ? objStyle.strokePaint : color.base;
      shapeMarkup = `
        <line x1="${cx.toFixed(1)}" y1="${baseEdgeY.toFixed(1)}" x2="${cx.toFixed(1)}" y2="${headY.toFixed(1)}" stroke="${stemStroke}" stroke-opacity="${color.opacity.toFixed(2)}" stroke-width="${objStyle.isOutline ? Math.max(2, objStyle.strokeWidth) : 5}" stroke-linecap="round" />
        ${!objStyle.isOutline ? `<circle cx="${cx.toFixed(1)}" cy="${headY.toFixed(1)}" r="${(pinR + 4).toFixed(1)}" fill="${color.tintBg}" />` : ''}
        <circle cx="${cx.toFixed(1)}" cy="${headY.toFixed(1)}" r="${pinR.toFixed(1)}" ${barPaintAttrs} />
        ${!objStyle.isOutline ? `<circle cx="${cx.toFixed(1)}" cy="${headY.toFixed(1)}" r="${(pinR * 0.42).toFixed(1)}" fill="${theme.bgFill ?? '#FFFFFF'}" />` : ''}
      `;
    } else {
      const sliceH = 14;
      const sliceGap = Math.max(2, 5 + t.spacing * 0.08);
      const countSlices = Math.max(1, Math.round(h / (sliceH + sliceGap)));
      const slices: string[] = [];
      for (let s = 0; s < countSlices; s++) {
        const sy = t.unitFlipV
          ? chartTop + s * (sliceH + sliceGap)
          : chartBottom - (s + 1) * sliceH - s * sliceGap;
        if (sy < chartTop - 6 || sy > chartBottom) break;
        const opacity = (0.55 + (s / Math.max(1, countSlices - 1)) * 0.45) * color.opacity;
        slices.push(
          `<rect x="${x.toFixed(1)}" y="${sy.toFixed(1)}" width="${barW.toFixed(1)}" height="${sliceH}" rx="7" ${objStyle.mainAttrs} fill-opacity="${objStyle.isOutline ? '0' : opacity.toFixed(2)}"${isActive && s === countSlices - 1 ? activeExtra : ''} />`
        );
      }
      shapeMarkup = slices.join('');
    }

    const labelY = t.unitFlipV ? chartTop - 14 : chartBottom + 24;
    const valLabelY = t.unitFlipV
      ? Math.min(bounds.contentBottom - 6, tipEdgeY + (skin === 'lollipop-pin' && !useCustom ? 32 : 18))
      : Math.max(bounds.contentTop + 14, y - (skin === 'lollipop-pin' && !useCustom ? 24 : 12));
    const displayLabel = applyTextCase(row.label.slice(0, 14), typo.bodyTransform);

    barsSvg.push(`
      <g${hitAttr(interactive, hitId, activeHitId)}>
        ${shapeMarkup}
        <text x="${cx.toFixed(1)}" y="${valLabelY.toFixed(1)}" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="${Math.max(11, bodySize).toFixed(1)}" font-weight="700" fill="${valPaintR.paint}">${escapeXml(formatMetric(row.value, state.seriesUnit))}</text>
        <text x="${cx.toFixed(1)}" y="${labelY.toFixed(1)}" text-anchor="middle" font-family="${fontStack}" font-size="${bodySize.toFixed(1)}" font-weight="600"${bodyItalicAttr} fill="${labelPaintR.paint}">${escapeXml(displayLabel)}</text>
        ${renderDeleteBadge(interactive, isActive, x + barW + 4, y + 4, hitId)}
      </g>
    `);
  });

  const inner = `
    <g id="bar-grid">${gridSvg.join('\n')}</g>
    <g id="bar-series">${barsSvg.join('\n')}</g>
  `;

  return {
    defs: defsArr.join('\n'),
    body: `<g id="bar-chart-template">${wrapChartTransform(bounds, t, inner)}</g>`,
  };
}

function buildSmoothSplinePath(pts: Array<{ x: number; y: number }>): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const tension = 0.22;
    const cp1x = p1.x + (p2.x - p0.x) * tension;
    const cp1y = p1.y + (p2.y - p0.y) * tension;
    const cp2x = p2.x - (p3.x - p1.x) * tension;
    const cp2y = p2.y - (p3.y - p1.y) * tension;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

/**
 * Schema B.2: Custom-Shape Line & Area Chart
 */
export function renderLineChart(
  state: InfographicState,
  bounds: LayoutBounds,
  palette: DerivedItemColor[],
  theme: CanvasTheme,
  interactive: boolean,
  activeHitId?: string | null
): TemplateRenderResult {
  const rows = state.series.slice(0, 10);
  const n = Math.max(1, rows.length);
  const skin = state.lineSkin;
  const t = state.transform ?? DEFAULT_TRANSFORM;
  const useCustom = hasUniversalCustomShape(state.shapePreset, state.customShape);
  const canvasBox = { x: 0, y: 0, w: bounds.width, h: bounds.height };
  const isOutline = state.objectStyle?.renderStyle === 'outline';
  const typo = state.typography;
  const fontStack = getSvgFontStack(typo.fontFamily);
  const bodySize = typo.bodySize;
  const bodyItalicAttr = typo.bodyItalic ? ' font-style="italic"' : '';

  const sidePad = Math.max(16, Math.min(140, 28 - t.spacing * 0.45));
  const chartLeft = bounds.padX + 56 + Math.max(0, sidePad - 28);
  const chartRight = bounds.width - bounds.padX - sidePad;
  const chartTop = bounds.contentTop + 38;
  const chartBottom = bounds.contentBottom - 48;
  const chartW = Math.max(120, chartRight - chartLeft);
  const chartH = chartBottom - chartTop;

  const rawMax = Math.max(...rows.map((r) => Math.max(0, r.value)), 1);
  const yMax = niceMaxValue(rawMax);
  const gridSteps = 4;

  const gridSvg: string[] = [];
  for (let s = 0; s <= gridSteps; s++) {
    const frac = s / gridSteps;
    const y = t.unitFlipV ? chartTop + frac * chartH : chartBottom - frac * chartH;
    const tickVal = Math.round(frac * yMax);
    gridSvg.push(`
      <line x1="${chartLeft}" y1="${y.toFixed(1)}" x2="${chartRight}" y2="${y.toFixed(1)}" stroke="${theme.lineColor}" stroke-width="${s === 0 ? 1.5 : 1}" stroke-dasharray="${s === 0 ? '' : '4 4'}" />
      <text x="${chartLeft - 12}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-family="'JetBrains Mono', monospace" font-size="11.5" fill="${theme.mutedColor}">${escapeXml(formatMetric(tickVal, state.seriesUnit))}</text>
    `);
  }

  const pts = rows.map((row, i) => {
    const x = n === 1 ? (chartLeft + chartRight) / 2 : chartLeft + (i / (n - 1)) * chartW;
    const y = t.unitFlipV
      ? chartTop + (Math.max(0, row.value) / yMax) * chartH
      : chartBottom - (Math.max(0, row.value) / yMax) * chartH;
    return { x, y, row, i };
  });

  const startColor = palette[0]?.base ?? '#0B1A5C';
  const midColor = palette[Math.floor(palette.length / 2)]?.base ?? '#2F5BFF';
  const endColor = palette[palette.length - 1]?.base ?? '#D4F53C';
  const avgOp = palette[0]?.opacity ?? 1;

  const defsArr: string[] = [];
  if (state.colors.fillStyle === 'solid') {
    defsArr.push(`
      <linearGradient id="line-area-grad" x1="0" y1="${t.unitFlipV ? chartBottom : chartTop}" x2="0" y2="${t.unitFlipV ? chartTop : chartBottom}" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${midColor}" stop-opacity="${(0.24 * avgOp).toFixed(3)}" />
        <stop offset="100%" stop-color="${midColor}" stop-opacity="${(0.24 * avgOp).toFixed(3)}" />
      </linearGradient>
    `);
  } else if (state.colors.fillStyle === 'radial') {
    defsArr.push(`
      <radialGradient id="line-area-grad" cx="50%" cy="35%" r="70%">
        <stop offset="0%" stop-color="${endColor}" stop-opacity="${(0.42 * avgOp).toFixed(3)}" />
        <stop offset="55%" stop-color="${midColor}" stop-opacity="${(0.25 * avgOp).toFixed(3)}" />
        <stop offset="100%" stop-color="${startColor}" stop-opacity="0.04" />
      </radialGradient>
    `);
  } else {
    defsArr.push(`
      <linearGradient id="line-area-grad" x1="0" y1="${t.unitFlipV ? chartBottom : chartTop}" x2="0" y2="${t.unitFlipV ? chartTop : chartBottom}" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${midColor}" stop-opacity="${(0.34 * avgOp).toFixed(3)}" />
        <stop offset="100%" stop-color="${midColor}" stop-opacity="0.02" />
      </linearGradient>
    `);
  }

  defsArr.push(`
    <linearGradient id="line-stroke-grad" x1="${chartLeft}" y1="0" x2="${chartRight}" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${startColor}" stop-opacity="${avgOp.toFixed(2)}" />
      <stop offset="52%" stop-color="${midColor}" stop-opacity="${avgOp.toFixed(2)}" />
      <stop offset="100%" stop-color="${endColor}" stop-opacity="${avgOp.toFixed(2)}" />
    </linearGradient>
  `);

  const strokeOverrideR = state.objectStyle?.strokePaint
    ? resolvePaintSpec('line-main-stroke', state.objectStyle.strokePaint, midColor, canvasBox)
    : null;
  if (strokeOverrideR?.def) defsArr.push(strokeOverrideR.def);

  const lineStroke =
    strokeOverrideR?.paint ??
    (state.colors.fillStyle === 'solid' ? midColor : 'url(#line-stroke-grad)');
  const lineW =
    state.objectStyle && state.objectStyle.renderStyle !== 'solid'
      ? Math.max(1.5, state.objectStyle.strokeWidth)
      : 4;

  let linePath = '';
  if (skin === 'smooth-wave' || skin === 'ribbon-band') {
    linePath = buildSmoothSplinePath(pts);
  } else if (skin === 'sharp-polyline') {
    linePath = pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  } else {
    linePath = pts
      .map((p, idx) => {
        if (idx === 0) return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
        const prev = pts[idx - 1];
        const midX = ((prev.x + p.x) / 2).toFixed(1);
        return `L ${midX} ${prev.y.toFixed(1)} L ${midX} ${p.y.toFixed(1)} L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      })
      .join(' ');
  }

  const baseLineY = t.unitFlipV ? chartTop : chartBottom;
  const areaPath =
    pts.length > 1
      ? `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${baseLineY.toFixed(1)} L ${pts[0].x.toFixed(1)} ${baseLineY.toFixed(1)} Z`
      : '';

  let curveMarkup = '';
  if (skin === 'smooth-wave' || skin === 'stepped-area') {
    curveMarkup = `
      ${areaPath && !isOutline ? `<path d="${areaPath}" fill="url(#line-area-grad)" />` : ''}
      <path d="${linePath}" fill="none" stroke="${lineStroke}" stroke-width="${lineW}" stroke-linecap="round" stroke-linejoin="round" />
    `;
  } else if (skin === 'sharp-polyline') {
    curveMarkup = `
      <path d="${linePath}" fill="none" stroke="${lineStroke}" stroke-width="${lineW}" stroke-linecap="round" stroke-linejoin="miter" />
    `;
  } else {
    curveMarkup = `
      ${!isOutline ? `<path d="${linePath}" fill="none" stroke="${lineStroke}" stroke-width="26" stroke-opacity="0.22" stroke-linecap="round" stroke-linejoin="round" />` : ''}
      <path d="${linePath}" fill="none" stroke="${lineStroke}" stroke-width="${lineW}" stroke-linecap="round" stroke-linejoin="round" />
    `;
  }

  const nodesSvg = pts
    .map((p) => {
      const color = palette[p.i % palette.length];
      const hitId = `series-${p.i}`;
      const isActive = interactive && activeHitId === hitId;
      const resolved = resolveItemFill(`line-node-${p.i}`, color, state.colors, p.i);
      if (resolved.def) defsArr.push(resolved.def);

      const objStyle = resolveObjectRenderAttrs({
        idPrefix: `ln-st-${p.i}`,
        fillPaint: resolved.fill,
        foldPaint: resolved.foldFill,
        color,
        objectStyle: state.objectStyle,
        theme,
        canvasBounds: canvasBox,
      });
      if (objStyle.def) defsArr.push(objStyle.def);

      const labelPaintR = resolvePaintSpec(
        `ln-lbl-${p.i}`,
        p.row.overrides?.labelColor,
        theme.bodyColor,
        canvasBox
      );
      if (labelPaintR.def) defsArr.push(labelPaintR.def);
      const valPaintR = resolvePaintSpec(
        `ln-val-${p.i}`,
        p.row.overrides?.valueColor,
        theme.numberColorOverride ?? theme.titleColor,
        canvasBox
      );
      if (valPaintR.def) defsArr.push(valPaintR.def);

      const marker = useCustom
        ? renderPlacedCustomShape({
            shapePreset: state.shapePreset,
            customShape: state.customShape,
            cx: p.x,
            cy: p.y,
            width: isActive ? 34 : 28,
            height: isActive ? 34 : 28,
            color,
            fillPrimary: resolved.fill,
            fillSecondary: resolved.foldFill,
            transform: t,
            objectStyle: state.objectStyle,
            shapeGeometry: state.shapeGeometry,
            strokePaint: objStyle.strokePaint !== 'none' ? objStyle.strokePaint : undefined,
          })
        : objStyle.isOutline
          ? `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${isActive ? 11 : 8}" fill="${theme.bgFill ?? '#FFFFFF'}" stroke="${theme.anchorColorOverride ?? objStyle.strokePaint}" stroke-width="${Math.max(2, objStyle.strokeWidth).toFixed(1)}" />`
          : `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${isActive ? 11 : 8}" fill="${theme.anchorColorOverride ?? resolved.fill}" fill-opacity="${color.opacity.toFixed(2)}" stroke="${objStyle.isFilledStroke ? objStyle.strokePaint : (theme.bgFill ?? '#FFFFFF')}" stroke-width="${objStyle.isFilledStroke ? objStyle.strokeWidth.toFixed(1) : '3.2'}" />`;

      const displayLabel = applyTextCase(p.row.label.slice(0, 14), typo.bodyTransform);

      return `
        <g${hitAttr(interactive, hitId, activeHitId)}>
          <line x1="${p.x.toFixed(1)}" y1="${p.y.toFixed(1)}" x2="${p.x.toFixed(1)}" y2="${baseLineY.toFixed(1)}" stroke="${theme.connectorColor}" stroke-opacity="0.35" stroke-width="1" stroke-dasharray="3 3" />
          ${marker}
          <text x="${p.x.toFixed(1)}" y="${(t.unitFlipV ? p.y + 24 : p.y - 18).toFixed(1)}" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="${Math.max(11, bodySize).toFixed(1)}" font-weight="700" fill="${valPaintR.paint}">${escapeXml(formatMetric(p.row.value, state.seriesUnit))}</text>
          <text x="${p.x.toFixed(1)}" y="${(t.unitFlipV ? chartTop - 14 : chartBottom + 24).toFixed(1)}" text-anchor="middle" font-family="${fontStack}" font-size="${bodySize.toFixed(1)}" font-weight="600"${bodyItalicAttr} fill="${labelPaintR.paint}">${escapeXml(displayLabel)}</text>
          ${renderDeleteBadge(interactive, isActive, p.x + 18, p.y - 18, hitId)}
        </g>
      `;
    })
    .join('\n');

  const inner = `
    <g id="line-grid">${gridSvg.join('\n')}</g>
    <g id="line-curve">${curveMarkup}</g>
    <g id="line-nodes">${nodesSvg}</g>
  `;

  return {
    defs: defsArr.join('\n'),
    body: `<g id="line-chart-template">${wrapChartTransform(bounds, t, inner)}</g>`,
  };
}

/**
 * Schema B.3: Proportion & Part-to-Whole (Donut Ring / Waffle 10x10)
 */
export function renderProportionChart(
  state: InfographicState,
  bounds: LayoutBounds,
  palette: DerivedItemColor[],
  theme: CanvasTheme,
  interactive: boolean,
  activeHitId?: string | null
): TemplateRenderResult {
  const rows = state.series.slice(0, 10);
  const safeVals = rows.map((r) => Math.max(0, r.value));
  const total = safeVals.reduce((a, b) => a + b, 0) || 1;
  const skin = state.proportionSkin;
  const t = state.transform ?? DEFAULT_TRANSFORM;
  const useCustom = hasUniversalCustomShape(state.shapePreset, state.customShape);
  const canvasBox = { x: 0, y: 0, w: bounds.width, h: bounds.height };
  const typo = state.typography;
  const fontStack = getSvgFontStack(typo.fontFamily);
  const bodySize = typo.bodySize;
  const isPortrait = bounds.height > bounds.width;

  const visualCx = isPortrait ? bounds.width / 2 : bounds.padX + bounds.contentWidth * 0.29;
  const visualCy = isPortrait
    ? bounds.contentTop + bounds.contentHeight * 0.34
    : bounds.contentTop + bounds.contentHeight * 0.5;

  const compTf = buildCompositionTransform(visualCx, visualCy, t);
  const defsArr: string[] = [];
  const itemFills = rows.map((_, i) => {
    const color = palette[i % palette.length];
    const resolved = resolveItemFill(`prop-fill-${i}`, color, state.colors, i);
    if (resolved.def) defsArr.push(resolved.def);
    return resolved;
  });
  const itemObjStyles = rows.map((_, i) => {
    const color = palette[i % palette.length];
    const resolved = itemFills[i];
    const os = resolveObjectRenderAttrs({
      idPrefix: `prop-st-${i}`,
      fillPaint: resolved.fill,
      foldPaint: resolved.foldFill,
      color,
      objectStyle: state.objectStyle,
      theme,
      canvasBounds: canvasBox,
    });
    if (os.def) defsArr.push(os.def);
    return os;
  });

  let graphicSvg = '';

  if (skin === 'donut-ring') {
    const outerR = isPortrait
      ? Math.min(bounds.contentWidth * 0.34, bounds.contentHeight * 0.27)
      : Math.min(bounds.contentWidth * 0.22, bounds.contentHeight * 0.42);
    const innerR = outerR * 0.58;
    const gapDeg = rows.length > 1 ? Math.max(0.4, Math.min(12, 2.4 + t.spacing * 0.08)) : 0;

    let currentAngle = -90 + (t.unitRotate || 0);
    const arcs: string[] = [];

    rows.forEach((_, i) => {
      const color = palette[i % palette.length];
      const objStyle = itemObjStyles[i];
      const frac = safeVals[i] / total;
      const sweep = Math.max(0.5, frac * 360 - gapDeg);
      const startDeg = currentAngle + gapDeg / 2;
      const endDeg = startDeg + sweep;
      currentAngle += frac * 360;

      const hitId = `series-${i}`;
      const isActive = interactive && activeHitId === hitId;
      const rOut = isActive ? outerR + 7 : outerR;

      const rad = (deg: number) => (deg * Math.PI) / 180;
      const x1 = visualCx + rOut * Math.cos(rad(startDeg));
      const y1 = visualCy + rOut * Math.sin(rad(startDeg));
      const x2 = visualCx + rOut * Math.cos(rad(endDeg));
      const y2 = visualCy + rOut * Math.sin(rad(endDeg));
      const x3 = visualCx + innerR * Math.cos(rad(endDeg));
      const y3 = visualCy + innerR * Math.sin(rad(endDeg));
      const x4 = visualCx + innerR * Math.cos(rad(startDeg));
      const y4 = visualCy + innerR * Math.sin(rad(startDeg));
      const largeArc = sweep > 180 ? 1 : 0;

      const d =
        rows.length === 1
          ? `M ${visualCx} ${visualCy - rOut} A ${rOut} ${rOut} 0 1 1 ${visualCx - 0.01} ${visualCy - rOut} Z M ${visualCx} ${visualCy - innerR} A ${innerR} ${innerR} 0 1 0 ${visualCx - 0.01} ${visualCy - innerR} Z`
          : `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${rOut.toFixed(2)} ${rOut.toFixed(2)} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} L ${x3.toFixed(2)} ${y3.toFixed(2)} A ${innerR.toFixed(2)} ${innerR.toFixed(2)} 0 ${largeArc} 0 ${x4.toFixed(2)} ${y4.toFixed(2)} Z`;

      arcs.push(
        `<path${hitAttr(interactive, hitId, activeHitId)} d="${d}" ${objStyle.mainAttrs} fill-opacity="${objStyle.isOutline ? '0' : color.opacity.toFixed(2)}" fill-rule="evenodd" />`
      );
    });

    const totalFormatted = formatMetric(
      safeVals.reduce((a, b) => a + b, 0),
      state.seriesUnit
    );

    const centerCustomBadge = useCustom
      ? `<g opacity="0.16" pointer-events="none">
           ${renderPlacedCustomShape({
             shapePreset: state.shapePreset,
             customShape: state.customShape,
             cx: visualCx + (t.offsetX || 0),
             cy: visualCy + (t.offsetY || 0),
             width: innerR * 1.45,
             height: innerR * 1.45,
             color: palette[0],
             fillPrimary: itemFills[0]?.fill,
             fillSecondary: itemFills[0]?.foldFill,
             transform: t,
             objectStyle: state.objectStyle,
             shapeGeometry: state.shapeGeometry,
             strokePaint: itemObjStyles[0]?.strokePaint !== 'none' ? itemObjStyles[0]?.strokePaint : undefined,
           })}
         </g>`
      : '';

    graphicSvg = `
      <g id="donut-arcs"${compTf ? ` transform="${compTf}"` : ''}>${arcs.join('\n')}</g>
      ${centerCustomBadge}
      <g id="donut-center-kpi" pointer-events="none">
        <text x="${(visualCx + (t.offsetX || 0)).toFixed(1)}" y="${(visualCy + (t.offsetY || 0) - 10).toFixed(1)}" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="11.5" font-weight="600" letter-spacing="0.08em" fill="${theme.mutedColor}">TOTAL</text>
        <text x="${(visualCx + (t.offsetX || 0)).toFixed(1)}" y="${(visualCy + (t.offsetY || 0) + 22).toFixed(1)}" text-anchor="middle" font-family="${fontStack}" font-size="${Math.min(34, outerR * 0.24).toFixed(1)}" font-weight="800" fill="${theme.titleColor}">${escapeXml(totalFormatted)}</text>
      </g>
    `;
  } else {
    const counts = allocateWaffle100(safeVals);
    const gridSize = isPortrait
      ? Math.min(bounds.contentWidth * 0.68, bounds.contentHeight * 0.44)
      : Math.min(bounds.contentWidth * 0.42, bounds.contentHeight * 0.8);
    const cellGap = Math.max(1.5, Math.min(12, 5 + t.spacing * 0.08));
    const cellSize = (gridSize - cellGap * 9) / 10;
    const startX = visualCx - gridSize / 2;
    const startY = visualCy - gridSize / 2;

    const ownerByCell: number[] = [];
    counts.forEach((c, idx) => {
      for (let k = 0; k < c; k++) ownerByCell.push(idx);
    });

    const cellsSvg: string[] = [];
    for (let idx = 0; idx < 100; idx++) {
      const owner = ownerByCell[idx] ?? 0;
      const color = palette[owner % palette.length];
      const resolved = itemFills[owner] ?? itemFills[0];
      const objStyle = itemObjStyles[owner] ?? itemObjStyles[0];
      const hitId = `series-${owner}`;
      const isActive = interactive && activeHitId === hitId;
      const rowFromBottom = Math.floor(idx / 10);
      const r = 9 - rowFromBottom;
      const c = idx % 10;
      const cx = startX + c * (cellSize + cellGap) + cellSize / 2;
      const cy = startY + r * (cellSize + cellGap) + cellSize / 2;

      if (useCustom) {
        cellsSvg.push(
          `<g${hitAttr(interactive, hitId, activeHitId)}>
             ${renderPlacedCustomShape({
               shapePreset: state.shapePreset,
               customShape: state.customShape,
               cx,
               cy,
               width: cellSize * 1.08,
               height: cellSize * 1.08,
               color,
               fillPrimary: resolved.fill,
               fillSecondary: resolved.foldFill,
               transform: t,
               objectStyle: state.objectStyle,
               shapeGeometry: state.shapeGeometry,
               strokePaint: objStyle.strokePaint !== 'none' ? objStyle.strokePaint : undefined,
             })}
           </g>`
        );
      } else {
        cellsSvg.push(
          `<rect${hitAttr(interactive, hitId, activeHitId)} x="${(cx - cellSize / 2).toFixed(1)}" y="${(cy - cellSize / 2).toFixed(1)}" width="${cellSize.toFixed(1)}" height="${cellSize.toFixed(1)}" rx="${Math.max(4, cellSize * 0.24).toFixed(1)}" ${objStyle.mainAttrs} fill-opacity="${objStyle.isOutline ? '0' : color.opacity.toFixed(2)}"${isActive && !objStyle.isOutline && !objStyle.isFilledStroke ? ' stroke="#0B0F14" stroke-width="1.8"' : ''} />`
        );
      }
    }

    graphicSvg = `<g id="waffle-10x10"${compTf ? ` transform="${compTf}"` : ''}>${cellsSvg.join('\n')}</g>`;
  }

  const legendX = isPortrait ? bounds.padX + 24 : bounds.padX + bounds.contentWidth * 0.57;
  const legendW = isPortrait ? bounds.contentWidth - 48 : bounds.width - bounds.padX - legendX;
  const legendTop = isPortrait
    ? bounds.contentTop + bounds.contentHeight * 0.65
    : bounds.contentTop + Math.max(24, (bounds.contentHeight - rows.length * 54) / 2);
  const rowStep = Math.min(54, ((isPortrait ? bounds.contentBottom - legendTop : bounds.contentHeight - 24) / Math.max(1, rows.length)));

  const legendItems = rows
    .map((row, i) => {
      const color = palette[i % palette.length];
      const resolved = itemFills[i];
      const objStyle = itemObjStyles[i];
      const pct = Math.round((safeVals[i] / total) * 1000) / 10;
      const y = legendTop + i * rowStep;
      const hitId = `series-${i}`;
      const isActive = interactive && activeHitId === hitId;
      const displayLabel = applyTextCase(row.label, typo.titleTransform);

      const labelPaintR = resolvePaintSpec(
        `pr-lbl-${i}`,
        row.overrides?.labelColor,
        theme.titleColor,
        canvasBox
      );
      if (labelPaintR.def) defsArr.push(labelPaintR.def);
      const valPaintR = resolvePaintSpec(
        `pr-val-${i}`,
        row.overrides?.valueColor,
        theme.numberColorOverride ?? theme.titleColor,
        canvasBox
      );
      if (valPaintR.def) defsArr.push(valPaintR.def);

      const bullet = useCustom
        ? renderPlacedCustomShape({
            shapePreset: state.shapePreset,
            customShape: state.customShape,
            cx: legendX + 8,
            cy: y + 9,
            width: 18,
            height: 18,
            color,
            fillPrimary: resolved.fill,
            fillSecondary: resolved.foldFill,
            transform: t,
            objectStyle: state.objectStyle,
            shapeGeometry: state.shapeGeometry,
            strokePaint: objStyle.strokePaint !== 'none' ? objStyle.strokePaint : undefined,
          })
        : `<rect x="${legendX.toFixed(1)}" y="${(y + 2).toFixed(1)}" width="14" height="14" rx="4" ${objStyle.mainAttrs} fill-opacity="${objStyle.isOutline ? '0' : color.opacity.toFixed(2)}" />`;

      return `
        <g${hitAttr(interactive, hitId, activeHitId)}>
          <rect x="${(legendX - 10).toFixed(1)}" y="${(y - 10).toFixed(1)}" width="${(legendW + 20).toFixed(1)}" height="${(rowStep - 4).toFixed(1)}" rx="10" fill="${isActive ? (theme.isDark ? 'rgba(47,91,255,0.16)' : 'rgba(47,91,255,0.06)') : 'transparent'}" stroke="${isActive ? '#2F5BFF' : 'none'}" stroke-width="1.5" />
          ${bullet}
          <text x="${(legendX + 24).toFixed(1)}" y="${(y + 14).toFixed(1)}" font-family="${fontStack}" font-size="${(bodySize + 1).toFixed(1)}" font-weight="700" fill="${labelPaintR.paint}">${escapeXml(displayLabel)}</text>
          <text x="${(legendX + legendW).toFixed(1)}" y="${(y + 14).toFixed(1)}" text-anchor="end" font-family="'JetBrains Mono', monospace" font-size="${bodySize.toFixed(1)}" font-weight="700" fill="${valPaintR.paint}">${escapeXml(formatMetric(row.value, state.seriesUnit))} <tspan fill="${theme.mutedColor}" font-weight="500">(${pct.toFixed(1)}%)</tspan></text>
          <rect x="${(legendX + 24).toFixed(1)}" y="${(y + 24).toFixed(1)}" width="${(legendW - 24).toFixed(1)}" height="6" rx="3" fill="${theme.lineColor}" />
          <rect x="${(legendX + 24).toFixed(1)}" y="${(y + 24).toFixed(1)}" width="${Math.max(4, ((legendW - 24) * safeVals[i]) / total).toFixed(1)}" height="6" rx="3" fill="${resolved.fill}" fill-opacity="${color.opacity.toFixed(2)}" />
          ${renderDeleteBadge(interactive, isActive, legendX + legendW + 6, y - 6, hitId)}
        </g>
      `;
    })
    .join('\n');

  return {
    defs: defsArr.join('\n'),
    body: `
      <g id="proportion-chart-template">
        ${graphicSvg}
        <g id="proportion-legend">${legendItems}</g>
      </g>
    `,
  };
}
