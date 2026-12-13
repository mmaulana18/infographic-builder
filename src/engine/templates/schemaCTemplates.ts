import {
  CanvasTheme,
  DerivedItemColor,
  resolveItemFill,
  resolveObjectRenderAttrs,
} from '../colorEngine';
import { escapeXml, wrapText } from '../layoutMath';
import {
  buildCompositionTransform,
  DEFAULT_TRANSFORM,
  hasUniversalCustomShape,
  renderPlacedCustomShape,
} from '../shapeEngine';
import { InfographicState } from '../../types/infographic';
import { applyTextCase, getSvgFontStack, hitAttr, LayoutBounds, renderDeleteBadge } from './chrome';
import { TemplateRenderResult } from './schemaATemplates';

/**
 * Schema C: Versus / Split-Screen & Pros-Cons
 */
export function renderVersus(
  state: InfographicState,
  bounds: LayoutBounds,
  palette: DerivedItemColor[],
  theme: CanvasTheme,
  interactive: boolean,
  activeHitId?: string | null
): TemplateRenderResult {
  const vs = state.versus;
  const rows = vs.rows.slice(0, 8);
  const n = Math.max(1, rows.length);
  const t = state.transform ?? DEFAULT_TRANSFORM;
  const useCustom = hasUniversalCustomShape(state.shapePreset, state.customShape);
  const canvasBox = { x: 0, y: 0, w: bounds.width, h: bounds.height };
  const typo = state.typography;
  const fontStack = getSvgFontStack(typo.fontFamily);
  const bodySize = typo.bodySize;
  const bodyItalicAttr = typo.bodyItalic ? ' font-style="italic"' : '';
  const titleItalicAttr = typo.titleItalic ? ' font-style="italic"' : '';
  const titleUnderlineAttr = typo.titleUnderline ? ' text-decoration="underline"' : '';

  const leftColor = palette[0];
  const rightIdx = Math.max(0, palette.length - 1);
  const rightColor = palette[rightIdx] ?? palette[0];

  const defsArr: string[] = [];
  const leftFill = resolveItemFill('vs-left-fill', leftColor, state.colors, 0);
  const rightFill = resolveItemFill('vs-right-fill', rightColor, state.colors, rightIdx);
  if (leftFill.def) defsArr.push(leftFill.def);
  if (rightFill.def) defsArr.push(rightFill.def);

  const leftObjStyle = resolveObjectRenderAttrs({
    idPrefix: 'vs-left-st',
    fillPaint: leftFill.fill,
    foldPaint: leftFill.foldFill,
    color: leftColor,
    objectStyle: state.objectStyle,
    theme,
    canvasBounds: canvasBox,
  });
  const rightObjStyle = resolveObjectRenderAttrs({
    idPrefix: 'vs-right-st',
    fillPaint: rightFill.fill,
    foldPaint: rightFill.foldFill,
    color: rightColor,
    objectStyle: state.objectStyle,
    theme,
    canvasBounds: canvasBox,
  });
  if (leftObjStyle.def) defsArr.push(leftObjStyle.def);
  if (rightObjStyle.def) defsArr.push(rightObjStyle.def);

  const cx = bounds.width / 2;
  const cy = bounds.contentTop + bounds.contentHeight / 2;
  const colGap = Math.max(16, Math.min(72, 36 + t.spacing * 0.35));
  const colW = (bounds.contentWidth - colGap) / 2;
  const leftX = bounds.padX;
  const rightX = cx + colGap / 2;

  const headerY = bounds.contentTop + 8;
  const headerH = 74;

  const rowsTop = headerY + headerH + 18;
  const availH = bounds.contentBottom - rowsTop - 6;
  const rowGap = Math.max(4, Math.min(28, 72 / n + t.spacing * 0.22));
  const rowH = Math.min(86, Math.max(36, (availH - rowGap * (n - 1)) / n));

  const rowsSvg = rows
    .map((row, idx) => {
      const y = rowsTop + idx * (rowH + rowGap);
      const midY = y + rowH / 2;
      const hitId = `versus-row-${idx}`;
      const isActive = interactive && activeHitId === hitId;
      const maxChars = Math.max(16, Math.floor((colW - 86) / (bodySize * 0.54)));

      const leftLines = wrapText(applyTextCase(row.leftText, typo.bodyTransform), maxChars, rowH >= 66 ? 2 : 1);
      const rightLines = wrapText(applyTextCase(row.rightText, typo.bodyTransform), maxChars, rowH >= 66 ? 2 : 1);

      const aspectText = (row.aspect || `Point ${idx + 1}`).slice(0, 18);
      const pillW = Math.max(96, aspectText.length * 6.8 + 26);
      const pillH = 24;

      const lineStep = bodySize * typo.lineHeight;
      const leftTextStartY = midY - ((leftLines.length - 1) * lineStep) / 2 + 4;
      const rightTextStartY = midY - ((rightLines.length - 1) * lineStep) / 2 + 4;

      const leftMarker = useCustom
        ? renderPlacedCustomShape({
            shapePreset: state.shapePreset,
            customShape: state.customShape,
            cx: leftX + 24,
            cy: midY,
            width: 18,
            height: 18,
            color: leftColor,
            fillPrimary: leftFill.fill,
            fillSecondary: leftFill.foldFill,
            transform: t,
            objectStyle: state.objectStyle,
            shapeGeometry: state.shapeGeometry,
            strokePaint: leftObjStyle.strokePaint !== 'none' ? leftObjStyle.strokePaint : undefined,
          })
        : `<circle cx="${(leftX + 24).toFixed(1)}" cy="${midY.toFixed(1)}" r="5" fill="${theme.anchorColorOverride ?? leftFill.fill}" fill-opacity="${leftColor.opacity.toFixed(2)}" />`;

      const rightMarker = useCustom
        ? renderPlacedCustomShape({
            shapePreset: state.shapePreset,
            customShape: state.customShape,
            cx: rightX + colW - 24,
            cy: midY,
            width: 18,
            height: 18,
            color: rightColor,
            fillPrimary: rightFill.fill,
            fillSecondary: rightFill.foldFill,
            transform: t,
            objectStyle: state.objectStyle,
            shapeGeometry: state.shapeGeometry,
            strokePaint: rightObjStyle.strokePaint !== 'none' ? rightObjStyle.strokePaint : undefined,
          })
        : `<circle cx="${(rightX + colW - 24).toFixed(1)}" cy="${midY.toFixed(1)}" r="5" fill="${theme.anchorColorOverride ?? rightFill.fill}" fill-opacity="${rightColor.opacity.toFixed(2)}" />`;

      return `
        <g${hitAttr(interactive, hitId, activeHitId)}>
          <rect x="${leftX.toFixed(1)}" y="${y.toFixed(1)}" width="${colW.toFixed(1)}" height="${rowH.toFixed(1)}" rx="12" fill="${theme.cardFill}" stroke="${isActive ? '#2F5BFF' : theme.cardStroke}" stroke-width="${isActive ? 2 : 1.1}" />
          <rect x="${rightX.toFixed(1)}" y="${y.toFixed(1)}" width="${colW.toFixed(1)}" height="${rowH.toFixed(1)}" rx="12" fill="${theme.cardFill}" stroke="${isActive ? '#2F5BFF' : theme.cardStroke}" stroke-width="${isActive ? 2 : 1.1}" />

          ${leftMarker}
          ${rightMarker}

          ${leftLines
            .map(
              (line, lIdx) =>
                `<text x="${(leftX + 42).toFixed(1)}" y="${(leftTextStartY + lIdx * lineStep).toFixed(1)}" font-family="${fontStack}" font-size="${bodySize.toFixed(1)}" font-weight="500"${bodyItalicAttr} fill="${theme.bodyColor}">${escapeXml(line)}</text>`
            )
            .join('')}
          ${rightLines
            .map(
              (line, rIdx) =>
                `<text x="${(rightX + colW - 42).toFixed(1)}" y="${(rightTextStartY + rIdx * lineStep).toFixed(1)}" text-anchor="end" font-family="${fontStack}" font-size="${bodySize.toFixed(1)}" font-weight="600"${bodyItalicAttr} fill="${theme.titleColor}">${escapeXml(line)}</text>`
            )
            .join('')}

          <rect x="${(cx - pillW / 2).toFixed(1)}" y="${(midY - pillH / 2).toFixed(1)}" width="${pillW.toFixed(1)}" height="${pillH}" rx="12" fill="${theme.badgeBgOverride ?? (theme.bgFill ?? '#FFFFFF')}" stroke="${theme.lineColor}" stroke-width="1.3" />
          <text x="${cx.toFixed(1)}" y="${(midY + 4).toFixed(1)}" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="10.5" font-weight="700" fill="${theme.numberColorOverride ?? theme.mutedColor}">${escapeXml(aspectText)}</text>
          ${renderDeleteBadge(interactive, isActive, rightX + colW - 4, y + 4, hitId)}
        </g>
      `;
    })
    .join('\n');

  const leftActive = interactive && activeHitId === 'versus-header-left';
  const rightActive = interactive && activeHitId === 'versus-header-right';

  const vsCenterEmblem = useCustom
    ? renderPlacedCustomShape({
        shapePreset: state.shapePreset,
        customShape: state.customShape,
        cx,
        cy: headerY + headerH / 2,
        width: 60,
        height: 60,
        color: {
          ...leftColor,
          base: theme.isDark ? '#FFFFFF' : '#0B0F14',
          foldDark: '#2F5BFF',
          light: '#2F5BFF',
          opacity: 1,
        },
        transform: t,
        objectStyle: state.objectStyle,
        shapeGeometry: state.shapeGeometry,
      })
    : `<circle cx="${cx.toFixed(1)}" cy="${(headerY + headerH / 2).toFixed(1)}" r="26" fill="${theme.isDark ? '#FFFFFF' : '#0B0F14'}" stroke="${theme.bgFill ?? '#FFFFFF'}" stroke-width="4" />`;

  const compTf = buildCompositionTransform(cx, cy, t);

  return {
    defs: defsArr.join('\n'),
    body: `
      <g id="versus-template"${compTf ? ` transform="${compTf}"` : ''}>
        <g${hitAttr(interactive, 'versus-header-left', activeHitId)}>
          <rect x="${leftX.toFixed(1)}" y="${headerY.toFixed(1)}" width="${colW.toFixed(1)}" height="${headerH}" rx="16" ${leftObjStyle.mainAttrs} fill-opacity="${leftObjStyle.isOutline ? '0' : leftColor.opacity.toFixed(2)}"${leftActive && !leftObjStyle.isOutline && !leftObjStyle.isFilledStroke ? ' stroke="#D4F53C" stroke-width="2.5"' : ''} />
          <text x="${(leftX + 24).toFixed(1)}" y="${(headerY + 26).toFixed(1)}" font-family="'JetBrains Mono', monospace" font-size="10.5" font-weight="700" letter-spacing="0.08em" fill="${leftObjStyle.innerContrastColor}" fill-opacity="0.78">${escapeXml(vs.leftTag)}</text>
          <text x="${(leftX + 24).toFixed(1)}" y="${(headerY + 54).toFixed(1)}" font-family="${fontStack}" font-size="20" font-weight="${Math.min(800, Math.max(600, typo.titleWeight))}"${titleItalicAttr}${titleUnderlineAttr} fill="${leftObjStyle.innerContrastColor}">${escapeXml(applyTextCase(vs.leftTitle, typo.titleTransform))}</text>
        </g>

        <g${hitAttr(interactive, 'versus-header-right', activeHitId)}>
          <rect x="${rightX.toFixed(1)}" y="${headerY.toFixed(1)}" width="${colW.toFixed(1)}" height="${headerH}" rx="16" ${rightObjStyle.mainAttrs} fill-opacity="${rightObjStyle.isOutline ? '0' : rightColor.opacity.toFixed(2)}"${rightActive && !rightObjStyle.isOutline && !rightObjStyle.isFilledStroke ? ' stroke="#2F5BFF" stroke-width="2.5"' : ''} />
          <text x="${(rightX + colW - 24).toFixed(1)}" y="${(headerY + 26).toFixed(1)}" text-anchor="end" font-family="'JetBrains Mono', monospace" font-size="10.5" font-weight="700" letter-spacing="0.08em" fill="${rightObjStyle.innerContrastColor}" fill-opacity="0.78">${escapeXml(vs.rightTag)}</text>
          <text x="${(rightX + colW - 24).toFixed(1)}" y="${(headerY + 54).toFixed(1)}" text-anchor="end" font-family="${fontStack}" font-size="20" font-weight="${Math.min(800, Math.max(600, typo.titleWeight))}"${titleItalicAttr}${titleUnderlineAttr} fill="${rightObjStyle.innerContrastColor}">${escapeXml(applyTextCase(vs.rightTitle, typo.titleTransform))}</text>
        </g>

        <g id="versus-center-badge">
          ${vsCenterEmblem}
          <text x="${cx.toFixed(1)}" y="${(headerY + headerH / 2 + 6).toFixed(1)}" text-anchor="middle" font-family="${fontStack}" font-size="15" font-weight="800" fill="${theme.isDark ? '#0B0F14' : '#D4F53C'}">${escapeXml((vs.centerBadge || 'VS').slice(0, 4))}</text>
        </g>

        <g id="versus-rows">${rowsSvg}</g>
      </g>
    `,
  };
}
