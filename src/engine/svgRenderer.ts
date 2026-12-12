import { InfographicState } from '../types/infographic';
import { getTemplateMeta } from '../data/presets';
import { resolveCanvasTheme, resolveItemPalette } from './colorEngine';
import { getGoogleFontSvgImport } from './googleFonts';
import { ASPECT_RATIOS } from './layoutMath';
import {
  computeLayoutBounds,
  renderPageNumber,
  renderZBottomFooter,
  renderZGuideOverlay,
  renderZTopHeader,
} from './templates/chrome';
import {
  renderBento,
  renderFunnel,
  renderPinwheel,
  renderQuadrant,
  renderRoadmap,
  renderSteps,
  renderTieredStack,
  renderTimeline,
  TemplateRenderResult,
} from './templates/schemaATemplates';
import {
  renderBarChart,
  renderLineChart,
  renderProportionChart,
} from './templates/schemaBTemplates';
import { renderVersus } from './templates/schemaCTemplates';

export interface RenderOptions {
  interactive: boolean;
  activeHitId?: string | null;
}

/**
 * Generates clean, self-contained, editable SVG markup.
 * When `interactive: false` (export mode), strips all editor hit boxes & delete badges
 * so the output pastes/imports seamlessly into Figma, Adobe Illustrator, CorelDRAW, and Inkscape.
 */
export function renderInfographicSvg(
  state: InfographicState,
  options: RenderOptions
): string {
  const { interactive, activeHitId } = options;
  const dims = ASPECT_RATIOS[state.aspectRatio] ?? ASPECT_RATIOS['4:3'];
  const bounds = computeLayoutBounds(
    dims.width,
    dims.height,
    state.showHeader,
    state.showFooter
  );
  const meta = getTemplateMeta(state.template);

  const itemCount =
    meta.schema === 'points'
      ? Math.max(1, state.points.length)
      : meta.schema === 'series'
        ? Math.max(1, state.series.length)
        : 2;

  const palette = resolveItemPalette(state.colors, itemCount);
  const theme = resolveCanvasTheme(
    state.colors.canvasBg,
    state.colors.customBgHex,
    palette,
    state.colors.elements,
    { x: 0, y: 0, w: dims.width, h: dims.height }
  );

  let templateOut: TemplateRenderResult;

  switch (state.template) {
    case 'pinwheel':
      templateOut = renderPinwheel(state, bounds, palette, theme, interactive, activeHitId);
      break;
    case 'tiered-stack':
      templateOut = renderTieredStack(state, bounds, palette, theme, interactive, activeHitId);
      break;
    case 'timeline':
      templateOut = renderTimeline(state, bounds, palette, theme, interactive, activeHitId);
      break;
    case 'roadmap':
      templateOut = renderRoadmap(state, bounds, palette, theme, interactive, activeHitId);
      break;
    case 'funnel':
      templateOut = renderFunnel(state, bounds, palette, theme, interactive, activeHitId);
      break;
    case 'steps':
      templateOut = renderSteps(state, bounds, palette, theme, interactive, activeHitId);
      break;
    case 'bento':
      templateOut = renderBento(state, bounds, palette, theme, interactive, activeHitId);
      break;
    case 'quadrant':
      templateOut = renderQuadrant(state, bounds, palette, theme, interactive, activeHitId);
      break;
    case 'bar-chart':
      templateOut = renderBarChart(state, bounds, palette, theme, interactive, activeHitId);
      break;
    case 'line-chart':
      templateOut = renderLineChart(state, bounds, palette, theme, interactive, activeHitId);
      break;
    case 'proportion-chart':
      templateOut = renderProportionChart(state, bounds, palette, theme, interactive, activeHitId);
      break;
    case 'versus':
      templateOut = renderVersus(state, bounds, palette, theme, interactive, activeHitId);
      break;
    default:
      templateOut = renderPinwheel(state, bounds, palette, theme, interactive, activeHitId);
  }

  const bgRect = theme.bgFill
    ? `<rect id="canvas-background" x="0" y="0" width="${dims.width}" height="${dims.height}" fill="${theme.bgFill}" />`
    : '';

  const chromeDefs: string[] = [];
  const zTop = renderZTopHeader(state, bounds, theme, palette, interactive, activeHitId, chromeDefs);
  const zBottom = renderZBottomFooter(state, bounds, theme, palette, interactive, activeHitId, chromeDefs);
  const pageNum = renderPageNumber(state, bounds, theme);
  const zGuide = state.showZGuide && interactive ? renderZGuideOverlay(bounds) : '';
  const fontImport = getGoogleFontSvgImport(state.typography.fontFamily);
  const fontStyleDef = fontImport ? `<style>${fontImport}</style>` : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dims.width} ${dims.height}" width="${dims.width}" height="${dims.height}">
  <defs>
    ${fontStyleDef}
    ${theme.defs}
    ${chromeDefs.join('\n    ')}
    ${templateOut.defs}
  </defs>
  ${bgRect}
  ${zTop}
  ${templateOut.body}
  ${zBottom}
  ${pageNum}
  ${zGuide}
</svg>`;
}
