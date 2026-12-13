import {
  CanvasTheme,
  DerivedItemColor,
  getContrastText,
  resolvePaintSpec,
  UserSpaceBounds,
} from '../colorEngine';
import { getSvgFontStack } from '../googleFonts';
import { renderSvgIcon } from '../icons';
import { escapeXml, wrapText } from '../layoutMath';
import { computeBadgeBoxDims, renderBadgeBoxShape } from '../shapeEngine';
import {
  ConnectorConfig,
  CustomIconData,
  FontFamilyId,
  IconId,
  InfographicState,
  ItemPaintOverrides,
  MarkerConfig,
  TextTransformCase,
} from '../../types/infographic';

export { getSvgFontStack };

export interface LayoutBounds {
  width: number;
  height: number;
  padX: number;
  headerBottom: number;
  footerTop: number;
  contentTop: number;
  contentBottom: number;
  contentHeight: number;
  contentWidth: number;
}

export function applyTextCase(text: string, transform: TextTransformCase = 'none'): string {
  if (!text) return '';
  if (transform === 'uppercase') return text.toUpperCase();
  if (transform === 'lowercase') return text.toLowerCase();
  if (transform === 'capitalize') {
    return text.replace(/\b([a-zA-Z\u00C0-\u024F])/g, (m) => m.toUpperCase());
  }
  return text;
}

export function computeLayoutBounds(
  width: number,
  height: number,
  showHeader = true,
  showFooter = true
): LayoutBounds {
  const padX = Math.round(width * 0.052);
  const compact = height <= 760;
  const headerBottom = showHeader ? (compact ? 128 : 148) : 34;
  const footerTop = showFooter ? height - (compact ? 64 : 74) : height - 34;
  const contentTop = showHeader ? headerBottom + 14 : 38;
  const contentBottom = showFooter ? footerTop - 16 : height - 38;
  return {
    width,
    height,
    padX,
    headerBottom,
    footerTop,
    contentTop,
    contentBottom,
    contentHeight: Math.max(240, contentBottom - contentTop),
    contentWidth: width - padX * 2,
  };
}

export function hitAttr(interactive: boolean, hitId: string, activeHitId?: string | null): string {
  if (!interactive) return '';
  const isActive = activeHitId === hitId;
  return ` class="svg-hit${isActive ? ' svg-hit-active' : ''}" data-hit="${escapeXml(hitId)}"`;
}

/**
 * Interactive-only on-canvas delete button ("×").
 * Automatically omitted when interactive=false so exported SVG/PNG/PDF stays 100% pure!
 */
export function renderDeleteBadge(
  interactive: boolean,
  isActive: boolean,
  cx: number,
  cy: number,
  hitId: string
): string {
  if (!interactive || !isActive) return '';
  return `
    <g class="svg-delete-btn" data-delete-hit="${escapeXml(hitId)}" style="cursor:pointer;">
      <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="11.5" fill="#E11D48" stroke="#FFFFFF" stroke-width="2" />
      <path d="M ${(cx - 4).toFixed(1)} ${(cy - 4).toFixed(1)} L ${(cx + 4).toFixed(1)} ${(cy + 4).toFixed(1)} M ${(cx + 4).toFixed(1)} ${(cy - 4).toFixed(1)} L ${(cx - 4).toFixed(1)} ${(cy + 4).toFixed(1)}" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" />
    </g>
  `;
}

/**
 * Interactive-only Figma/Canva-style horizontal & vertical stretch handles on the selected shape node.
 * Lets users directly drag Left/Right or Top/Bottom to stretch Chevron or any vertical/horizontal shape
 * into 1:1 or custom proportions. Omitted completely when interactive=false.
 */
export function renderNodeResizeHandles(opts: {
  interactive: boolean;
  isActive: boolean;
  cx: number;
  cy: number;
  halfW: number;
  halfH: number;
  baseSize: number;
  pointIndex: number;
}): string {
  const { interactive, isActive, cx, cy, halfW, halfH, baseSize, pointIndex } = opts;
  if (!interactive || !isActive) return '';
  const pad = 6;
  const rx = halfW + pad;
  const ry = halfH + pad;
  const leftX = cx - rx;
  const rightX = cx + rx;
  const topY = cy - ry;
  const botY = cy + ry;
  const commonAttrs = `data-node-base-size="${baseSize.toFixed(2)}" data-node-cx="${cx.toFixed(1)}" data-node-cy="${cy.toFixed(1)}" data-hit="point-${pointIndex}" data-hit-part="shape"`;

  return `
    <g class="svg-node-resize-frame" pointer-events="none">
      <rect x="${leftX.toFixed(1)}" y="${topY.toFixed(1)}" width="${(rx * 2).toFixed(1)}" height="${(ry * 2).toFixed(1)}" rx="8" fill="none" stroke="#2F5BFF" stroke-width="1.4" stroke-dasharray="4 3" />
    </g>
    <g class="svg-resize-handle-x" data-node-resize="left" ${commonAttrs}>
      <rect x="${(leftX - 3.5).toFixed(1)}" y="${(cy - 9).toFixed(1)}" width="7" height="18" rx="3.5" fill="#FFFFFF" stroke="#2F5BFF" stroke-width="2" />
      <rect x="${(leftX - 11).toFixed(1)}" y="${(cy - 15).toFixed(1)}" width="22" height="30" fill="transparent" />
    </g>
    <g class="svg-resize-handle-x" data-node-resize="right" ${commonAttrs}>
      <rect x="${(rightX - 3.5).toFixed(1)}" y="${(cy - 9).toFixed(1)}" width="7" height="18" rx="3.5" fill="#FFFFFF" stroke="#2F5BFF" stroke-width="2" />
      <rect x="${(rightX - 11).toFixed(1)}" y="${(cy - 15).toFixed(1)}" width="22" height="30" fill="transparent" />
    </g>
    <g class="svg-resize-handle-y" data-node-resize="top" ${commonAttrs}>
      <rect x="${(cx - 9).toFixed(1)}" y="${(topY - 3.5).toFixed(1)}" width="18" height="7" rx="3.5" fill="#FFFFFF" stroke="#2F5BFF" stroke-width="2" />
      <rect x="${(cx - 15).toFixed(1)}" y="${(topY - 11).toFixed(1)}" width="30" height="22" fill="transparent" />
    </g>
    <g class="svg-resize-handle-y" data-node-resize="bottom" ${commonAttrs}>
      <rect x="${(cx - 9).toFixed(1)}" y="${(botY - 3.5).toFixed(1)}" width="18" height="7" rx="3.5" fill="#FFFFFF" stroke="#2F5BFF" stroke-width="2" />
      <rect x="${(cx - 15).toFixed(1)}" y="${(botY - 11).toFixed(1)}" width="30" height="22" fill="transparent" />
    </g>
  `;
}

/**
 * Fully decoupled marker visibility check: Icons and Numbers toggle & place independently!
 */
export function shouldShowMarkerIn(
  markers: MarkerConfig,
  kind: 'icon' | 'number',
  area: 'shape' | 'text'
): boolean {
  if (kind === 'icon') {
    if (!markers.showIcon) return false;
    return markers.iconPlacement === area || markers.iconPlacement === 'both';
  }
  if (!markers.showNumber) return false;
  return markers.numberPlacement === area || markers.numberPlacement === 'both';
}

export interface ResolvedItemPaints {
  titleColor: string;
  bodyColor: string;
  iconColor: string | null;
  numberColor: string | null;
  badgeBg: string | null;
  badgeBgPrimaryHex: string | null;
  connectorColor: string;
  anchorColor: string | null;
  cardFill: string;
  cardStroke: string;
}

/**
 * Resolves independent per-item paint overrides (Solid / Linear / Radial) merged over CanvasTheme defaults.
 */
export function resolveItemPaints(
  prefix: string,
  overrides: ItemPaintOverrides | undefined,
  theme: CanvasTheme,
  defsArr: string[],
  bounds: UserSpaceBounds
): ResolvedItemPaints {
  const resolveOpt = (
    key: string,
    spec: ItemPaintOverrides[keyof ItemPaintOverrides],
    fallback: string,
    useUserSpace = true
  ): { paint: string; primaryHex: string; has: boolean } => {
    if (!spec) return { paint: fallback, primaryHex: fallback, has: false };
    const r = resolvePaintSpec(`${prefix}-${key}`, spec, fallback, useUserSpace ? bounds : undefined);
    if (r.def) defsArr.push(r.def);
    return { paint: r.paint, primaryHex: r.primaryHex, has: true };
  };

  const titleR = resolveOpt('title', overrides?.titleColor, theme.titleColor, true);
  const bodyR = resolveOpt('body', overrides?.bodyColor, theme.bodyColor, true);
  const iconR = resolveOpt('icon', overrides?.iconColor, theme.iconColorOverride ?? '#FFFFFF', true);
  const numR = resolveOpt('num', overrides?.numberColor, theme.numberColorOverride ?? '#FFFFFF', true);
  const badgeR = resolveOpt('badge', overrides?.badgeBgColor, theme.badgeBgOverride ?? '#2F5BFF', false);
  const connR = resolveOpt('conn', overrides?.connectorColor, theme.connectorColor, true);
  const anchorR = resolveOpt('anchor', overrides?.anchorColor, theme.anchorColorOverride ?? '#2F5BFF', false);
  const cardFillR = resolveOpt('cfill', overrides?.cardFillColor, theme.cardFill, false);
  const cardStrokeR = resolveOpt('cstroke', overrides?.cardStrokeColor, theme.cardStroke, true);

  return {
    titleColor: titleR.paint,
    bodyColor: bodyR.paint,
    iconColor: iconR.has ? iconR.paint : theme.iconColorOverride,
    numberColor: numR.has ? numR.paint : theme.numberColorOverride,
    badgeBg: badgeR.has ? badgeR.paint : theme.badgeBgOverride,
    badgeBgPrimaryHex: badgeR.has ? badgeR.primaryHex : theme.badgeBgPrimaryHex,
    connectorColor: connR.paint,
    anchorColor: anchorR.has ? anchorR.paint : theme.anchorColorOverride,
    cardFill: cardFillR.paint,
    cardStroke: cardStrokeR.paint,
  };
}

/**
 * Renders Icon and/or Number centered inside a shape/object area with responsive sizing,
 * adjustable stroke width, and global or per-item paint overrides (Solid / Linear / Radial).
 */
export function renderShapeMarkerContent(opts: {
  cx: number;
  cy: number;
  icon: IconId;
  customIcon?: CustomIconData | null;
  badge: string;
  markers: MarkerConfig;
  defaultColor: string;
  theme: CanvasTheme;
  fontFamily: FontFamilyId;
  maxScale?: number;
  iconColorOverride?: string | null;
  numberColorOverride?: string | null;
}): string {
  const {
    cx,
    cy,
    icon,
    customIcon,
    badge,
    markers,
    defaultColor,
    theme,
    fontFamily,
    maxScale = 1,
    iconColorOverride,
    numberColorOverride,
  } = opts;
  const showIcon = shouldShowMarkerIn(markers, 'icon', 'shape');
  const showNum = shouldShowMarkerIn(markers, 'number', 'shape');
  if (!showIcon && !showNum) return '';

  const iconColor = iconColorOverride ?? theme.iconColorOverride ?? defaultColor;
  const numColor = numberColorOverride ?? theme.numberColorOverride ?? defaultColor;
  const iSize = Math.max(10, markers.iconSize * maxScale);
  const nSize = Math.max(9, markers.numberSize * maxScale);
  const strokeW = markers.iconStrokeWidth ?? 2.1;
  const fontStack = getSvgFontStack(fontFamily);

  if (showIcon && showNum) {
    const gap = Math.max(4, iSize * 0.24);
    const iconCy = cy - nSize * 0.45 - gap * 0.35;
    const numY = cy + iSize * 0.52 + gap * 0.45;
    return `
      ${renderSvgIcon(icon, cx, iconCy, iSize * 0.88, iconColor, strokeW, customIcon)}
      <text x="${cx.toFixed(1)}" y="${numY.toFixed(1)}" text-anchor="middle" font-family="${fontStack}" font-size="${(nSize * 0.88).toFixed(1)}" font-weight="800" fill="${numColor}">${escapeXml(badge)}</text>
    `;
  }

  if (showIcon) {
    return renderSvgIcon(icon, cx, cy, iSize, iconColor, strokeW, customIcon);
  }

  return `<text x="${cx.toFixed(1)}" y="${(cy + nSize * 0.35).toFixed(1)}" text-anchor="middle" font-family="${fontStack}" font-size="${nSize.toFixed(1)}" font-weight="800" fill="${numColor}">${escapeXml(badge)}</text>`;
}

/**
 * Renders a customizable connector / leader line (solid | dashed | dotted | curved | none)
 * plus flexible anchor dot (solid | outline | none) with full paint support.
 */
export function renderConnectorPath(opts: {
  x1: number;
  y1: number;
  elbowX: number;
  y2: number;
  endX: number;
  connector: ConnectorConfig;
  strokeColor: string;
  dotColor: string;
  dotRingColor: string;
  interactive?: boolean;
  pointIndex?: number;
  baseAnchorX?: number;
  baseAnchorY?: number;
  /** 2x2 local-to-world Jacobian [a, b, c, d]: worldDx = a*du + c*dv, worldDy = b*du + d*dv */
  anchorMatrix?: [number, number, number, number];
  isDragging?: boolean;
  orientation?: 'horizontal' | 'vertical';
}): string {
  const {
    x1,
    y1,
    elbowX,
    y2,
    endX,
    connector,
    strokeColor,
    dotColor,
    dotRingColor,
    interactive = false,
    pointIndex,
    baseAnchorX = x1,
    baseAnchorY = y1,
    anchorMatrix = [1, 0, 0, 1],
    isDragging = false,
    orientation = 'horizontal',
  } = opts;
  if (connector.style === 'none' || connector.showConnectorLine === false) return '';

  const sw = Math.max(0.8, Math.min(5, connector.width));
  let dashAttr = '';
  if (connector.style === 'dashed') {
    dashAttr = ` stroke-dasharray="${(sw * 4.2).toFixed(1)} ${(sw * 3.0).toFixed(1)}"`;
  } else if (connector.style === 'dotted') {
    dashAttr = ` stroke-dasharray="1.5 ${(sw * 3.2).toFixed(1)}" stroke-linecap="round"`;
  }

  let lineMarkup = '';
  if (orientation === 'vertical') {
    const midY = (y1 + y2) / 2;
    if (connector.style === 'curved') {
      lineMarkup = `<path d="M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${x1.toFixed(1)} ${midY.toFixed(1)}, ${endX.toFixed(1)} ${midY.toFixed(1)}, ${endX.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="${strokeColor}" stroke-width="${sw}" stroke-linecap="round" />`;
    } else if (Math.abs(x1 - endX) < 1.5) {
      lineMarkup = `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${endX.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${strokeColor}" stroke-width="${sw}"${dashAttr} stroke-linecap="round" />`;
    } else {
      lineMarkup = `<polyline points="${x1.toFixed(1)},${y1.toFixed(1)} ${x1.toFixed(1)},${midY.toFixed(1)} ${endX.toFixed(1)},${midY.toFixed(1)} ${endX.toFixed(1)},${y2.toFixed(1)}" fill="none" stroke="${strokeColor}" stroke-width="${sw}"${dashAttr} stroke-linejoin="round" stroke-linecap="round" />`;
    }
  } else if (connector.style === 'curved') {
    const midX = (x1 + endX) / 2;
    lineMarkup = `<path d="M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${midX.toFixed(1)} ${y1.toFixed(1)}, ${elbowX.toFixed(1)} ${y2.toFixed(1)}, ${endX.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="${strokeColor}" stroke-width="${sw}" stroke-linecap="round" />`;
  } else {
    lineMarkup = `<polyline points="${x1.toFixed(1)},${y1.toFixed(1)} ${elbowX.toFixed(1)},${y2.toFixed(1)} ${endX.toFixed(1)},${y2.toFixed(1)}" fill="none" stroke="${strokeColor}" stroke-width="${sw}"${dashAttr} stroke-linejoin="round" />`;
  }

  let dotMarkup = '';
  const dotRNum = 4.4 + sw * 0.55;
  const dotR = dotRNum.toFixed(1);
  if (connector.dotStyle === 'solid') {
    dotMarkup = `<circle cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="${dotR}" fill="${dotColor}" stroke="${dotRingColor}" stroke-width="2.2" />`;
  } else if (connector.dotStyle === 'outline') {
    dotMarkup = `<circle cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="${dotR}" fill="${dotRingColor}" stroke="${dotColor}" stroke-width="${Math.max(2, sw + 0.6).toFixed(1)}" />`;
  }

  if (interactive && pointIndex !== undefined) {
    const haloR = (dotRNum + 5.5).toFixed(1);
    const matrixAttr = anchorMatrix.map((v) => v.toFixed(6)).join(',');
    const ghostHandle =
      connector.dotStyle === 'none'
        ? `<circle class="svg-anchor-halo" cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="4.5" fill="#2F5BFF" fill-opacity="0.7" stroke="#FFFFFF" stroke-width="1.5" />`
        : '';
    return `<g data-hit="point-${pointIndex}" data-hit-part="connector">${lineMarkup}
      <g class="svg-anchor-handle${isDragging ? ' is-dragging' : ''}" data-hit="point-${pointIndex}" data-hit-part="connector" data-anchor-drag="${pointIndex}" data-anchor-base-x="${baseAnchorX.toFixed(1)}" data-anchor-base-y="${baseAnchorY.toFixed(1)}" data-anchor-matrix="${matrixAttr}">
        <circle class="svg-anchor-halo" cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="${haloR}" fill="rgba(47,91,255,0.16)" stroke="#2F5BFF" stroke-width="1.4" stroke-dasharray="3 2" />
        ${dotMarkup}
        ${ghostHandle}
        <circle cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="15" fill="transparent" />
      </g></g>`;
  }

  return `${lineMarkup}${dotMarkup}`;
}

function renderDividerLine(opts: {
  id: string;
  x1: number;
  x2: number;
  y: number;
  state: InfographicState;
  theme: CanvasTheme;
  defsArr?: string[];
}): string {
  const { id, x1, x2, y, state, theme, defsArr } = opts;
  const div = state.dividers ?? {
    showHeaderLine: true,
    showFooterLine: true,
    style: 'solid' as const,
    width: 1,
    opacity: 1,
    paint: null,
  };
  const sw = Math.max(0.5, Math.min(6, div.width ?? 1));
  const opacity = Math.max(0.1, Math.min(1, div.opacity ?? 1));

  let dashAttr = '';
  if (div.style === 'dashed') {
    dashAttr = ` stroke-dasharray="${(sw * 4.5).toFixed(1)} ${(sw * 3).toFixed(1)}"`;
  } else if (div.style === 'dotted') {
    dashAttr = ` stroke-dasharray="1.5 ${(sw * 3.2).toFixed(1)}" stroke-linecap="round"`;
  }

  let strokePaint = theme.lineColor;
  if (div.paint) {
    // Use userSpaceOnUse bounds with non-zero height so gradients render crisply on horizontal SVG <line>s
    const resolved = resolvePaintSpec(id, div.paint, theme.lineColor, {
      x: x1,
      y: y - 10,
      w: Math.max(10, x2 - x1),
      h: 20,
    });
    if (resolved.def && defsArr) defsArr.push(resolved.def);
    strokePaint = resolved.paint;
  }

  const opacityAttr = opacity < 0.999 ? ` stroke-opacity="${opacity.toFixed(2)}"` : '';
  return `<line x1="${x1.toFixed(1)}" y1="${y.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${strokePaint}" stroke-width="${sw.toFixed(1)}"${dashAttr}${opacityAttr} />`;
}

export function renderZTopHeader(
  state: InfographicState,
  bounds: LayoutBounds,
  theme: CanvasTheme,
  palette: DerivedItemColor[],
  interactive: boolean,
  activeHitId?: string | null,
  defsArr?: string[]
): string {
  if (!state.showHeader) return '';

  const { width, padX, headerBottom } = bounds;
  const compact = bounds.height <= 760;
  const topY = compact ? 36 : 44;
  const typo = state.typography;
  const fontStack = getSvgFontStack(typo.fontFamily);

  const scaleFactor = compact ? 0.9 : 1;
  const titleSize = Math.round(typo.titleSize * scaleFactor);
  const subSize = Math.round(typo.subtitleSize * scaleFactor);
  const align = typo.titleAlign;
  const showBadge = state.showContextBadge && Boolean((state.contextBadge || '').trim());

  const titleText = applyTextCase(state.title || 'Infographic Title', typo.titleTransform);
  const subText = applyTextCase(state.subtitle || '', typo.bodyTransform);

  const availTitleRatio = align === 'center' ? 0.84 : showBadge ? 0.66 : 0.92;
  const maxTitleChars = Math.max(16, Math.floor((width * availTitleRatio) / (titleSize * 0.56)));
  const maxSubChars = Math.max(24, Math.floor((width * availTitleRatio) / (subSize * 0.52)));
  const titleLines = wrapText(titleText, maxTitleChars, 2);
  const subLines = wrapText(subText, maxSubChars, 2);

  const textAnchor = align === 'center' ? 'middle' : align === 'right' ? 'end' : 'start';
  const titleX = align === 'center' ? width / 2 : align === 'right' ? width - padX : padX;

  const badgeText = (state.contextBadge || '').trim();
  const badgeFontSize = 11.5;
  const badgeWidth = showBadge ? Math.max(92, badgeText.length * 7.6 + 32) : 0;
  const badgeHeight = 30;
  const badgeX =
    align === 'right'
      ? padX
      : align === 'center'
        ? width - padX - badgeWidth
        : width - padX - badgeWidth;
  const badgeY = topY + 2;

  const badgeFill = theme.badgeBgOverride ?? (theme.isDark ? '#D4F53C' : palette[0]?.base ?? '#0B1A5C');
  const badgeTextColor =
    theme.numberColorOverride ??
    (theme.badgeBgPrimaryHex
      ? getContrastText(theme.badgeBgPrimaryHex)
      : theme.isDark
        ? '#0B0F14'
        : palette[0]?.textOnBase ?? '#FFFFFF');

  const titleLineStep = titleSize * Math.max(1.05, Math.min(1.45, typo.lineHeight * 0.86));
  const subLineStep = subSize * typo.lineHeight;
  const titleSubtitleGap = Math.max(0, Math.min(48, typo.titleSubtitleGap ?? 10));
  const titleStyleAttr = typo.titleItalic ? ' font-style="italic"' : '';
  const titleDecoAttr = typo.titleUnderline ? ' text-decoration="underline"' : '';
  const bodyStyleAttr = typo.bodyItalic ? ' font-style="italic"' : '';

  const titleFirstBaselineY = topY + 26;
  const titleSvg = titleLines
    .map(
      (line, idx) =>
        `<text x="${titleX.toFixed(1)}" y="${(titleFirstBaselineY + idx * titleLineStep).toFixed(1)}" text-anchor="${textAnchor}" font-family="${fontStack}" font-size="${titleSize}" font-weight="${typo.titleWeight}"${titleStyleAttr}${titleDecoAttr} letter-spacing="${typo.letterSpacing}em" fill="${theme.titleColor}">${escapeXml(line)}</text>`
    )
    .join('');

  const lastTitleBaselineY = titleFirstBaselineY + Math.max(0, titleLines.length - 1) * titleLineStep;
  const subStartY = lastTitleBaselineY + titleSize * 0.2 + titleSubtitleGap + subSize * 0.76;
  const subSvg = subLines
    .map(
      (line, idx) =>
        `<text x="${titleX.toFixed(1)}" y="${(subStartY + idx * subLineStep).toFixed(1)}" text-anchor="${textAnchor}" font-family="${fontStack}" font-size="${subSize}" font-weight="500"${bodyStyleAttr} fill="${theme.subtitleColor}">${escapeXml(line)}</text>`
    )
    .join('');

  const lastContentBottomY =
    subLines.length > 0
      ? subStartY + (subLines.length - 1) * subLineStep + subSize * 0.25
      : lastTitleBaselineY + titleSize * 0.25;
  const dividerY = Math.max(headerBottom - 6, lastContentBottomY + 14);
  const hitBoxH = Math.max(headerBottom - topY - 4, dividerY - topY);

  const hitBoxX =
    align === 'center'
      ? width * 0.08
      : align === 'right'
        ? width - padX - width * availTitleRatio - 8
        : padX - 8;
  const hitBoxW = width * availTitleRatio + 16;

  const headerOutline =
    interactive && activeHitId === 'header'
      ? `<rect x="${hitBoxX.toFixed(1)}" y="${topY - 8}" width="${hitBoxW.toFixed(1)}" height="${hitBoxH.toFixed(1)}" rx="12" fill="none" stroke="#2F5BFF" stroke-width="2" stroke-dasharray="5 4" />`
      : '';

  const badgeOutline =
    interactive && activeHitId === 'badge' && showBadge
      ? `<rect x="${badgeX - 5}" y="${badgeY - 5}" width="${badgeWidth + 10}" height="${badgeHeight + 10}" rx="20" fill="none" stroke="#2F5BFF" stroke-width="2" stroke-dasharray="5 4" />`
      : '';

  const badgeGroup = showBadge
    ? `<g${hitAttr(interactive, 'badge', activeHitId)}>
        <rect x="${badgeX.toFixed(1)}" y="${badgeY}" width="${badgeWidth.toFixed(1)}" height="${badgeHeight}" rx="${badgeHeight / 2}" fill="${badgeFill}" />
        <text x="${(badgeX + badgeWidth / 2).toFixed(1)}" y="${badgeY + badgeHeight / 2 + 4.2}" text-anchor="middle" font-family="${fontStack}" font-size="${badgeFontSize}" font-weight="700" letter-spacing="0.06em" fill="${badgeTextColor}">${escapeXml(badgeText)}</text>
        ${badgeOutline}
      </g>`
    : '';

  const showHeaderDivider = state.dividers?.showHeaderLine ?? true;
  const headerDividerSvg = showHeaderDivider
    ? renderDividerLine({
        id: 'header-divider-paint',
        x1: padX,
        x2: width - padX,
        y: dividerY,
        state,
        theme,
        defsArr,
      })
    : '';

  return `
    <g id="z-top-header">
      <g${hitAttr(interactive, 'header', activeHitId)}>
        <rect x="${hitBoxX.toFixed(1)}" y="${topY - 6}" width="${hitBoxW.toFixed(1)}" height="${(hitBoxH - 4).toFixed(1)}" fill="transparent" />
        ${titleSvg}
        ${subSvg}
        ${headerOutline}
      </g>
      ${badgeGroup}
      ${headerDividerSvg}
    </g>
  `;
}

export function renderZBottomFooter(
  state: InfographicState,
  bounds: LayoutBounds,
  theme: CanvasTheme,
  palette: DerivedItemColor[],
  interactive: boolean,
  activeHitId?: string | null,
  defsArr?: string[]
): string {
  if (!state.showFooter) return '';

  const { width, height, padX, footerTop } = bounds;
  const fontStack = getSvgFontStack(state.typography.fontFamily);
  const midY = footerTop + (height - footerTop) / 2 + 2;
  const source = (state.sourceNote || '').trim();
  const takeaway = (state.takeaway || '').trim();
  const accentDot =
    theme.anchorColorOverride ??
    (theme.isDark ? '#D4F53C' : palette[Math.min(2, palette.length - 1)]?.base ?? '#2F5BFF');

  const pageRightReserve =
    state.pageNumber.show && state.pageNumber.position === 'bottom-right' ? 62 : 0;
  const pageLeftReserve =
    state.pageNumber.show && state.pageNumber.position === 'bottom-left' ? 62 : 0;

  const footerOutline =
    interactive && activeHitId === 'footer'
      ? `<rect x="${padX - 8}" y="${footerTop + 4}" width="${width - padX * 2 + 16}" height="${height - footerTop - 12}" rx="10" fill="none" stroke="#2F5BFF" stroke-width="2" stroke-dasharray="5 4" />`
      : '';

  const showFooterDivider = state.dividers?.showFooterLine ?? true;
  const footerDividerSvg = showFooterDivider
    ? renderDividerLine({
        id: 'footer-divider-paint',
        x1: padX,
        x2: width - padX,
        y: footerTop,
        state,
        theme,
        defsArr,
      })
    : '';

  return `
    <g id="z-bottom-footer"${hitAttr(interactive, 'footer', activeHitId)}>
      ${footerDividerSvg}
      <rect x="${padX - 6}" y="${footerTop + 2}" width="${width - padX * 2 + 12}" height="${height - footerTop - 8}" fill="transparent" />
      ${
        source
          ? `<text x="${padX + pageLeftReserve}" y="${midY}" font-family="${fontStack}" font-size="12.5" font-weight="500" fill="${theme.footerColor}">${escapeXml(source)}</text>`
          : ''
      }
      ${
        takeaway
          ? `<g>
              <circle cx="${width - padX - pageRightReserve - takeaway.length * 6.8 - 16}" cy="${midY - 4}" r="4" fill="${accentDot}" />
              <text x="${width - padX - pageRightReserve}" y="${midY}" text-anchor="end" font-family="${fontStack}" font-size="13.5" font-weight="700" fill="${theme.ctaColor}">${escapeXml(takeaway)}</text>
            </g>`
          : ''
      }
      ${footerOutline}
    </g>
  `;
}

export function renderPageNumber(
  state: InfographicState,
  bounds: LayoutBounds,
  theme: CanvasTheme
): string {
  if (!state.pageNumber.show) return '';
  const text = (state.pageNumber.text || '01').trim();
  if (!text) return '';

  const { width, height, padX, footerTop } = bounds;
  const pos = state.pageNumber.position;
  const bottomY = state.showFooter ? footerTop + (height - footerTop) / 2 + 2 : height - 16;

  let x = width - padX;
  let y = bottomY;
  let anchor: 'start' | 'middle' | 'end' = 'end';

  if (pos === 'bottom-center') {
    x = width / 2;
    y = bottomY;
    anchor = 'middle';
  } else if (pos === 'bottom-left') {
    x = padX;
    y = bottomY;
    anchor = 'start';
  } else if (pos === 'top-right') {
    x = width - padX;
    y = 24;
    anchor = 'end';
  }

  return `
    <g id="page-number">
      <text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" font-family="'JetBrains Mono', monospace" font-size="12" font-weight="700" letter-spacing="0.06em" fill="${theme.footerColor}">${escapeXml(text)}</text>
    </g>
  `;
}

export function renderZGuideOverlay(bounds: LayoutBounds): string {
  const { width, padX, headerBottom, footerTop, contentTop, contentBottom } = bounds;
  const xL = padX + 40;
  const xR = width - padX - 40;
  const yTop = Math.max(46, headerBottom - 56);
  const yMid1 = contentTop + (contentBottom - contentTop) * 0.34;
  const yMid2 = contentTop + (contentBottom - contentTop) * 0.68;
  const yBot = footerTop + 20;

  const points = [
    { x: xL, y: yTop, label: 'Z1' },
    { x: xR, y: yTop, label: 'Z2' },
    { x: xL + 40, y: yMid1, label: 'Z3' },
    { x: xR - 40, y: yMid2, label: 'Z4' },
    { x: xL, y: yBot, label: 'Z5' },
    { x: xR, y: yBot, label: 'Z6' },
  ];

  const pathD = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const markers = points
    .map(
      (p) => `
      <g>
        <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="13" fill="#2F5BFF" fill-opacity="0.92" stroke="#FFFFFF" stroke-width="2" />
        <text x="${p.x.toFixed(1)}" y="${(p.y + 4).toFixed(1)}" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="10" font-weight="600" fill="#FFFFFF">${p.label}</text>
      </g>`
    )
    .join('');

  return `
    <g id="z-flow-guide" pointer-events="none">
      <path d="${pathD}" fill="none" stroke="#2F5BFF" stroke-width="2.2" stroke-dasharray="8 6" stroke-opacity="0.72" />
      ${markers}
    </g>
  `;
}

export interface CalloutSpec {
  index: number;
  side: 'left' | 'right';
  anchorX: number;
  anchorY: number;
  /** 2x2 shape-local to world Jacobian [a, b, c, d] for synchronized parametric anchor dragging. */
  anchorMatrix?: [number, number, number, number];
  labelX: number;
  labelY: number;
  maxWidth: number;
  badge: string;
  icon: IconId;
  customIcon?: CustomIconData | null;
  title: string;
  desc: string;
  color: DerivedItemColor;
  overrides?: ItemPaintOverrides;
}

/**
 * Renders a crisp editorial Z-callout with customizable connector line,
 * flexible anchor dot, independent icon/number placement, full typography styling,
 * per-item paint overrides (Solid / Linear / Radial), and interactive delete badge.
 */
export function renderEditorialCallout(
  spec: CalloutSpec,
  state: InfographicState,
  theme: CanvasTheme,
  interactive: boolean,
  activeHitId?: string | null,
  defsArr?: string[],
  canvasBounds?: UserSpaceBounds
): string {
  const {
    index,
    side,
    anchorX,
    anchorY,
    anchorMatrix = [1, 0, 0, 1],
    labelX,
    labelY,
    maxWidth,
    badge,
    icon,
    customIcon,
    title,
    desc,
    color,
    overrides,
  } = spec;
  const hitId = `point-${index}`;
  const isLeft = side === 'left';
  const textAnchor = isLeft ? 'end' : 'start';
  const typo = state.typography;
  const fontStack = getSvgFontStack(typo.fontFamily);
  const bodySize = typo.bodySize;
  const titleFontSize = Math.max(13, bodySize + 3);
  const lineH = typo.lineHeight;

  const textOffset = state.points[index]?.textOffset;
  const effLabelX = labelX + (textOffset?.dx ?? 0);
  const effLabelY = labelY + (textOffset?.dy ?? 0);

  const elbowX = isLeft ? effLabelX + 18 : effLabelX - 18;
  const textX = effLabelX;
  const lineEndX = isLeft ? effLabelX + 10 : effLabelX - 10;

  const formattedTitle = applyTextCase(title, typo.titleTransform);
  const formattedDesc = applyTextCase(desc, typo.bodyTransform);

  const titleChars = Math.max(13, Math.floor(maxWidth / (titleFontSize * 0.56)));
  const descChars = Math.max(17, Math.floor(maxWidth / (bodySize * 0.54)));
  const titleLines = wrapText(formattedTitle, titleChars, 2);
  const descLines = wrapText(formattedDesc, descChars, 3);

  const titleStep = titleFontSize * Math.max(1.15, lineH * 0.88);
  const descStep = bodySize * lineH;

  const showTextNum = shouldShowMarkerIn(state.markers, 'number', 'text');
  const showTextIcon = shouldShowMarkerIn(state.markers, 'icon', 'text');
  const hasTopRow = showTextNum || showTextIcon;

  const titleStartY = effLabelY - (descLines.length > 0 ? 6 : -4);
  const descStartY = titleStartY + titleLines.length * titleStep + 4;

  const badgeStr = (badge || `${index + 1}`).slice(0, 6);
  const badgeBox = state.markers.badgeBox;
  const numFontSize = Math.max(9.5, Math.min(20, state.markers.numberSize * 0.68));
  const badgeDims = computeBadgeBoxDims(badgeBox, badgeStr, numFontSize);
  const pillW = badgeDims.w;
  const pillH = badgeDims.h;
  const iconBadgeSize = Math.max(20, Math.min(34, state.markers.iconSize * 0.92));
  const topRowH = hasTopRow ? Math.max(showTextNum ? pillH : 0, showTextIcon ? iconBadgeSize : 0) : 0;
  const topRowY = titleStartY - titleFontSize - topRowH - 6;

  const localDefs = defsArr ?? [];
  const itemPaints = resolveItemPaints(
    `co-${index}`,
    overrides,
    theme,
    localDefs,
    canvasBounds ?? { x: 0, y: 0, w: 1200, h: 900 }
  );

  const pillBg = itemPaints.badgeBg ?? color.base;
  const pillContrast = itemPaints.badgeBgPrimaryHex
    ? getContrastText(itemPaints.badgeBgPrimaryHex)
    : color.textOnBase;
  const isHollowBadge =
    badgeBox?.renderStyle === 'outline' || badgeBox?.renderStyle === 'none';
  const pillTextFill =
    itemPaints.numberColor ?? (isHollowBadge ? color.base : pillContrast);
  const iconFill = itemPaints.iconColor ?? pillContrast;
  const strokeW = state.markers.iconStrokeWidth ?? 2.1;

  let topMarkersSvg = '';
  let cursorX = textX;
  if (showTextNum) {
    const px = isLeft ? cursorX - pillW : cursorX;
    const py = topRowY + (topRowH - pillH) / 2;
    let badgeStrokePaint = color.base;
    if (badgeBox?.strokePaint) {
      const rSt = resolvePaintSpec(
        `co-bst-${index}`,
        badgeBox.strokePaint,
        color.base,
        { x: px, y: py, w: pillW, h: pillH }
      );
      if (rSt.def) localDefs.push(rSt.def);
      badgeStrokePaint = rSt.paint;
    }
    const badgeBgSvg = renderBadgeBoxShape({
      badgeBox,
      x: px,
      y: py,
      w: pillW,
      h: pillH,
      fillPaint: pillBg,
      strokePaint: badgeStrokePaint,
    });
    const textShiftY = badgeBox?.shape === 'shield' ? -pillH * 0.06 : 0;
    const textShiftX = badgeBox?.shape === 'ribbon' ? pillW * 0.03 : 0;
    topMarkersSvg += `
      <g${interactive ? ' data-hit-part="badge"' : ''}>
        ${badgeBgSvg}
        <text x="${(px + pillW / 2 + textShiftX).toFixed(1)}" y="${(py + pillH / 2 + numFontSize * 0.35 + textShiftY).toFixed(1)}" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="${numFontSize.toFixed(1)}" font-weight="700" fill="${pillTextFill}">${escapeXml(badgeStr)}</text>
      </g>
    `;
    cursorX = isLeft ? px - 6 : px + pillW + 6;
  }
  if (showTextIcon) {
    const ix = isLeft ? cursorX - iconBadgeSize : cursorX;
    const iy = topRowY + (topRowH - iconBadgeSize) / 2;
    topMarkersSvg += `
      <rect x="${ix.toFixed(1)}" y="${iy.toFixed(1)}" width="${iconBadgeSize.toFixed(1)}" height="${iconBadgeSize.toFixed(1)}" rx="${(iconBadgeSize * 0.32).toFixed(1)}" fill="${pillBg}" />
      ${renderSvgIcon(icon, ix + iconBadgeSize / 2, iy + iconBadgeSize / 2, iconBadgeSize * 0.56, iconFill, strokeW, customIcon)}
    `;
  }

  const isActive = interactive && activeHitId === hitId;
  const boxTop = hasTopRow ? topRowY - 6 : titleStartY - titleFontSize - 6;
  const boxX = isLeft ? textX - maxWidth - 8 : textX - 8;
  const boxW = maxWidth + 16;
  const boxBottom = descStartY + Math.max(0, descLines.length - 1) * descStep + 10;
  const boxH = Math.max(48, boxBottom - boxTop);

  const isSyncedMode = state.connector.anchorSync !== false;
  const syncOff = state.connector.syncAnchorOffset;
  const [ma, mb, mc, md] = anchorMatrix;
  const syncWorldDx = syncOff ? ma * syncOff.du + mc * syncOff.dv : 0;
  const syncWorldDy = syncOff ? mb * syncOff.du + md * syncOff.dv : 0;
  const pointOffset = isSyncedMode ? undefined : state.points[index]?.anchorOffset;
  const finalAnchorX = anchorX + syncWorldDx + (pointOffset?.dx ?? 0);
  const finalAnchorY = anchorY + syncWorldDy + (pointOffset?.dy ?? 0);

  const connectorSvg = renderConnectorPath({
    x1: finalAnchorX,
    y1: finalAnchorY,
    elbowX,
    y2: effLabelY,
    endX: lineEndX,
    connector: state.connector,
    strokeColor: itemPaints.connectorColor,
    dotColor: itemPaints.anchorColor ?? color.base,
    dotRingColor: theme.bgFill ?? '#FFFFFF',
    interactive,
    pointIndex: index,
    baseAnchorX: anchorX,
    baseAnchorY: anchorY,
    anchorMatrix,
  });

  const itemTitleWeight = Math.min(800, Math.max(600, typo.titleWeight));
  const titleStyleAttr = typo.titleItalic ? ' font-style="italic"' : '';
  const titleDecoAttr = typo.titleUnderline ? ' text-decoration="underline"' : '';
  const bodyStyleAttr = typo.bodyItalic ? ' font-style="italic"' : '';

  const textBodySvg = `
    ${
      interactive
        ? `<rect class="svg-text-box-frame" x="${boxX.toFixed(1)}" y="${boxTop.toFixed(1)}" width="${boxW.toFixed(1)}" height="${boxH.toFixed(1)}" rx="10" fill="${isActive ? (theme.isDark ? 'rgba(47,91,255,0.16)' : 'rgba(47,91,255,0.06)') : 'transparent'}" stroke="${isActive ? '#2F5BFF' : 'none'}" stroke-width="1.6" stroke-dasharray="${isActive ? '5 4' : ''}" />`
        : ''
    }
    ${topMarkersSvg}
    ${titleLines
      .map(
        (line, idx) =>
          `<text x="${textX.toFixed(1)}" y="${(titleStartY + idx * titleStep).toFixed(1)}" text-anchor="${textAnchor}" font-family="${fontStack}" font-size="${titleFontSize.toFixed(1)}" font-weight="${itemTitleWeight}"${titleStyleAttr}${titleDecoAttr} letter-spacing="${typo.letterSpacing}em" fill="${itemPaints.titleColor}">${escapeXml(line)}</text>`
      )
      .join('')}
    ${descLines
      .map(
        (line, idx) =>
          `<text x="${textX.toFixed(1)}" y="${(descStartY + idx * descStep).toFixed(1)}" text-anchor="${textAnchor}" font-family="${fontStack}" font-size="${bodySize.toFixed(1)}" font-weight="400"${bodyStyleAttr} fill="${itemPaints.bodyColor}">${escapeXml(line)}</text>`
      )
      .join('')}
  `;

  const baseBoxX = isLeft ? labelX - maxWidth - 8 : labelX - 8;
  const baseBoxTop = boxTop - (textOffset?.dy ?? 0);

  const wrappedTextBox = interactive
    ? `<g class="svg-text-drag-handle" data-hit-part="textbox" data-text-drag="${index}" data-text-base-box-x="${baseBoxX.toFixed(1)}" data-text-base-box-y="${baseBoxTop.toFixed(1)}" data-text-box-w="${boxW.toFixed(1)}" data-text-box-h="${boxH.toFixed(1)}">${textBodySvg}</g>`
    : textBodySvg;

  return `
    <g${hitAttr(interactive, hitId, activeHitId)}>
      ${connectorSvg}
      ${wrappedTextBox}
      ${renderDeleteBadge(interactive, isActive, boxX + boxW - 2, boxTop + 2, hitId)}
    </g>
  `;
}
