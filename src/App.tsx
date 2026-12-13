import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Undo2,
  Redo2,
  Copy,
  Download,
  ChevronDown,
  FileImage,
  FileText,
  Save,
  FolderOpen,
  Wand2,
  Compass,
  LayoutGrid,
  FileEdit,
  Palette,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  ActiveFocusTarget,
  AnchorDotStyle,
  AspectRatioId,
  InfographicState,
} from './types/infographic';
import { EXTRA_POINT_DEFAULTS, getTemplateMeta, INITIAL_STATE } from './data/presets';
import {
  copySvgToClipboard,
  downloadMultiSlidePdfFile,
  downloadPngFile,
  downloadProjectJson,
  downloadSvgFile,
  downloadVectorPdfFile,
  parseProjectDeckJson,
} from './engine/exporter';
import { loadGoogleFont } from './engine/googleFonts';
import { normalizePaintSpec } from './engine/colorEngine';
import { TemplatePanel } from './components/TemplatePanel';
import { ContentPanel } from './components/ContentPanel';
import { ColorPanel } from './components/ColorPanel';
import { ContextualInspector } from './components/ContextualInspector';
import { ArtboardCanvas } from './components/ArtboardCanvas';
import { SlideStrip } from './components/SlideStrip';
import { AiExtractModal } from './components/AiExtractModal';

type SidebarTab = 'template' | 'content' | 'color';

interface SlideEntry {
  id: string;
  stack: InfographicState[];
  index: number;
}

interface DeckState {
  slides: SlideEntry[];
  activeSlideIndex: number;
}

const STORAGE_KEY = 'parametric_infographic_studio_v4';
const MAX_HISTORY = 40;
const RATIOS: AspectRatioId[] = ['4:3', '16:9', '1:1', '4:5'];

function hydrateState(raw: Partial<InfographicState>): InfographicState {
  const rawConnector = (raw.connector ?? {}) as Partial<InfographicState['connector']> & {
    showDot?: boolean;
  };
  let dotStyle: AnchorDotStyle = INITIAL_STATE.connector.dotStyle;
  if (rawConnector.dotStyle === 'solid' || rawConnector.dotStyle === 'outline' || rawConnector.dotStyle === 'none') {
    dotStyle = rawConnector.dotStyle;
  } else if (typeof rawConnector.showDot === 'boolean') {
    dotStyle = rawConnector.showDot ? 'solid' : 'none';
  }

  // Migrate legacy markers.mode ('both' | 'icon' | 'number' | 'none') to decoupled showIcon/showNumber
  const rawMarkers = (raw.markers ?? {}) as Partial<InfographicState['markers']> & {
    mode?: 'both' | 'icon' | 'number' | 'none';
  };
  let showIcon = INITIAL_STATE.markers.showIcon;
  let showNumber = INITIAL_STATE.markers.showNumber;
  if (typeof rawMarkers.showIcon === 'boolean') {
    showIcon = rawMarkers.showIcon;
  } else if (rawMarkers.mode) {
    showIcon = rawMarkers.mode === 'both' || rawMarkers.mode === 'icon';
  }
  if (typeof rawMarkers.showNumber === 'boolean') {
    showNumber = rawMarkers.showNumber;
  } else if (rawMarkers.mode) {
    showNumber = rawMarkers.mode === 'both' || rawMarkers.mode === 'number';
  }

  // Migrate any legacy string hex overrides in colors.elements into PaintSpec
  const rawEl = (raw.colors?.elements ?? {}) as Record<string, unknown>;
  const hydratedElements: InfographicState['colors']['elements'] = {
    titleColor: normalizePaintSpec(rawEl.titleColor as never),
    subtitleColor: normalizePaintSpec(rawEl.subtitleColor as never),
    bodyColor: normalizePaintSpec(rawEl.bodyColor as never),
    iconColor: normalizePaintSpec(rawEl.iconColor as never),
    numberColor: normalizePaintSpec(rawEl.numberColor as never),
    badgeBgColor: normalizePaintSpec(rawEl.badgeBgColor as never),
    lineColor: normalizePaintSpec(rawEl.lineColor as never),
    anchorColor: normalizePaintSpec(rawEl.anchorColor as never),
    cardFillColor: normalizePaintSpec(rawEl.cardFillColor as never),
    cardStrokeColor: normalizePaintSpec(rawEl.cardStrokeColor as never),
    footerColor: normalizePaintSpec(rawEl.footerColor as never),
  };

  return {
    ...INITIAL_STATE,
    ...raw,
    shapeGeometry: {
      ...INITIAL_STATE.shapeGeometry,
      ...(raw.shapeGeometry ?? {}),
    },
    objectStyle: {
      ...INITIAL_STATE.objectStyle,
      ...(raw.objectStyle ?? {}),
      strokePaint: normalizePaintSpec(raw.objectStyle?.strokePaint),
    },
    cardBox: {
      ...INITIAL_STATE.cardBox,
      ...(raw.cardBox ?? {}),
    },
    transform: { ...INITIAL_STATE.transform, ...(raw.transform ?? {}) },
    markers: {
      ...INITIAL_STATE.markers,
      ...rawMarkers,
      showIcon,
      showNumber,
      badgeSyncOffset: rawMarkers.badgeSyncOffset ?? { du: 0, dv: 0 },
      badgeBox: {
        ...INITIAL_STATE.markers.badgeBox!,
        ...(rawMarkers.badgeBox ?? {}),
        strokePaint: normalizePaintSpec(rawMarkers.badgeBox?.strokePaint),
      },
      nodeWidthScale: rawMarkers.nodeWidthScale ?? 1,
      nodeHeightScale: rawMarkers.nodeHeightScale ?? 1,
      iconOffsetX: rawMarkers.iconOffsetX ?? 0,
      iconOffsetY: rawMarkers.iconOffsetY ?? 0,
    },
    connector: {
      style: rawConnector.style ?? INITIAL_STATE.connector.style,
      width: rawConnector.width ?? INITIAL_STATE.connector.width,
      dotStyle,
      showConnectorLine:
        typeof rawConnector.showConnectorLine === 'boolean'
          ? rawConnector.showConnectorLine
          : true,
      showRailLine:
        typeof rawConnector.showRailLine === 'boolean'
          ? rawConnector.showRailLine
          : true,
      anchorSync:
        typeof rawConnector.anchorSync === 'boolean'
          ? rawConnector.anchorSync
          : INITIAL_STATE.connector.anchorSync,
      syncAnchorOffset: rawConnector.syncAnchorOffset ?? { du: 0, dv: 0 },
    },
    typography: { ...INITIAL_STATE.typography, ...(raw.typography ?? {}) },
    dividers: {
      ...INITIAL_STATE.dividers,
      ...(raw.dividers ?? {}),
      paint: normalizePaintSpec(raw.dividers?.paint),
    },
    pageNumber: { ...INITIAL_STATE.pageNumber, ...(raw.pageNumber ?? {}) },
    colors: {
      ...INITIAL_STATE.colors,
      ...(raw.colors ?? {}),
      perItemFillStyle:
        raw.colors?.perItemFillStyle ?? INITIAL_STATE.colors.perItemFillStyle,
      perItemGradientEndHex:
        raw.colors?.perItemGradientEndHex ?? INITIAL_STATE.colors.perItemGradientEndHex,
      perItemGradientAngle:
        raw.colors?.perItemGradientAngle ?? INITIAL_STATE.colors.perItemGradientAngle,
      elements: hydratedElements,
    },
    versus: { ...INITIAL_STATE.versus, ...(raw.versus ?? {}) },
    uploadedIcons: Array.isArray(raw.uploadedIcons) ? raw.uploadedIcons : [],
  };
}

const ANCHOR_CLEANUP_KEY = 'parametric_anchor_reset_v1';

function sanitizeHydratedSlide(raw: Partial<InfographicState>): InfographicState {
  const hydrated = hydrateState(raw);
  const needsOneTimeAnchorReset = !localStorage.getItem(ANCHOR_CLEANUP_KEY);
  if (needsOneTimeAnchorReset) {
    localStorage.setItem(ANCHOR_CLEANUP_KEY, '1');
    return {
      ...hydrated,
      connector: {
        ...hydrated.connector,
        anchorSync: true,
        syncAnchorOffset: { du: 0, dv: 0 },
      },
      points: hydrated.points.map((pt) =>
        pt.anchorOffset ? { ...pt, anchorOffset: undefined } : pt
      ),
    };
  }
  if (hydrated.connector.anchorSync !== false) {
    return {
      ...hydrated,
      points: hydrated.points.map((pt) =>
        pt.anchorOffset ? { ...pt, anchorOffset: undefined } : pt
      ),
    };
  }
  return hydrated;
}

function makeSlideEntry(initial: InfographicState, suffix = 1): SlideEntry {
  return {
    id: `slide-${Date.now()}-${suffix}-${Math.random().toString(36).slice(2, 6)}`,
    stack: [initial],
    index: 0,
  };
}

function loadInitialDeck(): DeckState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { slides: [makeSlideEntry(INITIAL_STATE, 1)], activeSlideIndex: 0 };
    }
    const parsed = JSON.parse(raw);
    // V2 Multi-slide deck format
    if (parsed && Array.isArray(parsed.slides) && parsed.slides.length > 0) {
      const hydratedSlides = parsed.slides
        .filter((s: unknown) => s && typeof s === 'object' && Array.isArray((s as InfographicState).points))
        .map((s: Partial<InfographicState>, idx: number) =>
          makeSlideEntry(sanitizeHydratedSlide(s), idx + 1)
        );
      if (hydratedSlides.length > 0) {
        const safeIdx =
          typeof parsed.activeSlideIndex === 'number'
            ? Math.max(0, Math.min(hydratedSlides.length - 1, Math.floor(parsed.activeSlideIndex)))
            : 0;
        return { slides: hydratedSlides, activeSlideIndex: safeIdx };
      }
    }
    // Legacy V1 single-slide format
    if (parsed && Array.isArray(parsed.points) && parsed.colors) {
      return {
        slides: [makeSlideEntry(sanitizeHydratedSlide(parsed), 1)],
        activeSlideIndex: 0,
      };
    }
  } catch {
    // ignore storage errors
  }
  return { slides: [makeSlideEntry(INITIAL_STATE, 1)], activeSlideIndex: 0 };
}

export default function App() {
  const [deck, setDeck] = useState<DeckState>(() => loadInitialDeck());

  const activeSlideIndex = Math.max(0, Math.min(deck.slides.length - 1, deck.activeSlideIndex));
  const activeSlide = deck.slides[activeSlideIndex];
  const state = activeSlide.stack[activeSlide.index];
  const canUndo = activeSlide.index > 0;
  const canRedo = activeSlide.index < activeSlide.stack.length - 1;

  const [activeTab, setActiveTab] = useState<SidebarTab>('template');
  const [focusTarget, setFocusTarget] = useState<ActiveFocusTarget>(null);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [exportBusy, setExportBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; isError?: boolean } | null>(null);

  const exportMenuRef = useRef<HTMLDivElement | null>(null);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback((msg: string, isError = false) => {
    setToast({ msg, isError });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  // Dynamically load active Google Font whenever fontFamily changes
  useEffect(() => {
    loadGoogleFont(state.typography.fontFamily);
  }, [state.typography.fontFamily]);

  // Persist entire multi-slide deck in localStorage
  useEffect(() => {
    try {
      const payload = {
        version: 2,
        activeSlideIndex: deck.activeSlideIndex,
        slides: deck.slides.map((s) => s.stack[s.index]),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota errors
    }
  }, [deck]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setExportMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, []);

  const updateState = useCallback(
    (updater: (prev: InfographicState) => InfographicState) => {
      setDeck((prevDeck) => {
        const idx = Math.max(0, Math.min(prevDeck.slides.length - 1, prevDeck.activeSlideIndex));
        const slide = prevDeck.slides[idx];
        const current = slide.stack[slide.index];
        const next = updater(current);
        if (next === current) return prevDeck;
        const truncated = slide.stack.slice(0, slide.index + 1);
        truncated.push(next);
        if (truncated.length > MAX_HISTORY) {
          truncated.shift();
        }
        const updatedSlides = prevDeck.slides.map((s, i) =>
          i === idx ? { ...s, stack: truncated, index: truncated.length - 1 } : s
        );
        return { ...prevDeck, slides: updatedSlides };
      });
    },
    []
  );

  const handleUndo = useCallback(() => {
    setDeck((prevDeck) => {
      const idx = Math.max(0, Math.min(prevDeck.slides.length - 1, prevDeck.activeSlideIndex));
      const slide = prevDeck.slides[idx];
      if (slide.index <= 0) return prevDeck;
      return {
        ...prevDeck,
        slides: prevDeck.slides.map((s, i) =>
          i === idx ? { ...s, index: s.index - 1 } : s
        ),
      };
    });
  }, []);

  const handleRedo = useCallback(() => {
    setDeck((prevDeck) => {
      const idx = Math.max(0, Math.min(prevDeck.slides.length - 1, prevDeck.activeSlideIndex));
      const slide = prevDeck.slides[idx];
      if (slide.index >= slide.stack.length - 1) return prevDeck;
      return {
        ...prevDeck,
        slides: prevDeck.slides.map((s, i) =>
          i === idx ? { ...s, index: s.index + 1 } : s
        ),
      };
    });
  }, []);

  const handleSelectSlide = useCallback((idx: number) => {
    setDeck((prev) => ({
      ...prev,
      activeSlideIndex: Math.max(0, Math.min(prev.slides.length - 1, idx)),
    }));
    setFocusTarget(null);
  }, []);

  const handleAddSlide = useCallback(() => {
    setDeck((prev) => {
      const current = prev.slides[prev.activeSlideIndex]?.stack[prev.slides[prev.activeSlideIndex].index] ?? INITIAL_STATE;
      const nextNum = prev.slides.length + 1;
      const freshSlide: InfographicState = {
        ...INITIAL_STATE,
        aspectRatio: current.aspectRatio,
        template: current.template,
        title: `Slide ${nextNum} — Strategic Overview`,
        colors: JSON.parse(JSON.stringify(current.colors)),
        typography: { ...current.typography },
        pageNumber: {
          ...current.pageNumber,
          text: `${String(nextNum).padStart(2, '0')} / ${String(nextNum).padStart(2, '0')}`,
        },
        points: INITIAL_STATE.points.map((pt, i) => ({
          ...pt,
          id: `pt-${Date.now()}-${nextNum}-${i + 1}`,
        })),
      };
      const nextSlides = [...prev.slides, makeSlideEntry(freshSlide, nextNum)];
      return {
        slides: nextSlides,
        activeSlideIndex: nextSlides.length - 1,
      };
    });
    setFocusTarget(null);
    notify('New slide added to deck');
  }, [notify]);

  const handleDuplicateSlide = useCallback(
    (idx: number) => {
      setDeck((prev) => {
        const source = prev.slides[idx];
        if (!source) return prev;
        const sourceState = source.stack[source.index];
        const cloned: InfographicState = JSON.parse(JSON.stringify(sourceState));
        const nextSlides = [...prev.slides];
        nextSlides.splice(idx + 1, 0, makeSlideEntry(cloned, prev.slides.length + 1));
        return {
          slides: nextSlides,
          activeSlideIndex: idx + 1,
        };
      });
      setFocusTarget(null);
      notify(`Slide ${idx + 1} duplicated`);
    },
    [notify]
  );

  const handleDeleteSlide = useCallback(
    (idx: number) => {
      setDeck((prev) => {
        if (prev.slides.length <= 1) return prev;
        const nextSlides = prev.slides.filter((_, i) => i !== idx);
        const nextActive = Math.max(
          0,
          Math.min(nextSlides.length - 1, prev.activeSlideIndex > idx ? prev.activeSlideIndex - 1 : prev.activeSlideIndex)
        );
        return {
          slides: nextSlides,
          activeSlideIndex: nextActive,
        };
      });
      setFocusTarget(null);
      notify(`Slide ${idx + 1} deleted`);
    },
    [notify]
  );

  const handleAddPoint = useCallback(() => {
    updateState((prev) => {
      if (prev.points.length >= 10) return prev;
      const nextNum = prev.points.length + 1;
      const preset = EXTRA_POINT_DEFAULTS[(nextNum - 1) % EXTRA_POINT_DEFAULTS.length];
      return {
        ...prev,
        points: [
          ...prev.points,
          {
            id: `pt-${Date.now()}-${nextNum}`,
            badge: String(nextNum).padStart(2, '0'),
            icon: preset.icon,
            title: preset.title,
            desc: preset.desc,
          },
        ],
      };
    });
  }, [updateState]);

  const handleAddSeriesRow = useCallback(() => {
    updateState((prev) => {
      if (prev.series.length >= 10) return prev;
      const idx = prev.series.length + 1;
      return {
        ...prev,
        series: [
          ...prev.series,
          {
            id: `sr-${Date.now()}-${idx}`,
            label: `Period ${idx}`,
            value: Math.min(100, 40 + idx * 7),
          },
        ],
      };
    });
  }, [updateState]);

  const handleAddVersusRow = useCallback(() => {
    updateState((prev) => {
      if (prev.versus.rows.length >= 8) return prev;
      const idx = prev.versus.rows.length + 1;
      return {
        ...prev,
        versus: {
          ...prev.versus,
          rows: [
            ...prev.versus.rows,
            {
              id: `vs-${Date.now()}-${idx}`,
              aspect: `Criteria ${idx}`,
              leftText: 'Fragmented workflow requiring manual adjustments',
              rightText: 'Automatically synchronized inside one unified system',
            },
          ],
        },
      };
    });
  }, [updateState]);

  const handleAdjustActiveSchemaCount = useCallback(
    (delta: number) => {
      const meta = getTemplateMeta(state.template);
      if (meta.schema === 'points') {
        if (delta > 0) handleAddPoint();
        else if (delta < 0) {
          updateState((prev) =>
            prev.points.length > 1 ? { ...prev, points: prev.points.slice(0, -1) } : prev
          );
        }
      } else if (meta.schema === 'series') {
        if (delta > 0) handleAddSeriesRow();
        else if (delta < 0) {
          updateState((prev) =>
            prev.series.length > 1 ? { ...prev, series: prev.series.slice(0, -1) } : prev
          );
        }
      } else {
        if (delta > 0) handleAddVersusRow();
        else if (delta < 0) {
          updateState((prev) =>
            prev.versus.rows.length > 2
              ? { ...prev, versus: { ...prev.versus, rows: prev.versus.rows.slice(0, -1) } }
              : prev
          );
        }
      }
    },
    [state.template, handleAddPoint, handleAddSeriesRow, handleAddVersusRow, updateState]
  );

  const handleDeleteItem = useCallback(
    (target: ActiveFocusTarget) => {
      if (!target) return;
      if (target.type === 'point') {
        if (state.points.length <= 1) {
          notify('At least 1 point must remain on the canvas.', true);
          return;
        }
        updateState((prev) => ({
          ...prev,
          points: prev.points.filter((_, idx) => idx !== target.index),
        }));
        setFocusTarget(null);
        notify('Point removed — geometry reflowed automatically');
      } else if (target.type === 'series') {
        if (state.series.length <= 1) {
          notify('At least 1 data row must remain.', true);
          return;
        }
        updateState((prev) => ({
          ...prev,
          series: prev.series.filter((_, idx) => idx !== target.index),
        }));
        setFocusTarget(null);
        notify('Series row removed — chart scale updated automatically');
      } else if (target.type === 'versus-row') {
        if (state.versus.rows.length <= 2) {
          notify('At least 2 comparison rows must remain.', true);
          return;
        }
        updateState((prev) => ({
          ...prev,
          versus: {
            ...prev.versus,
            rows: prev.versus.rows.filter((_, idx) => idx !== target.index),
          },
        }));
        setFocusTarget(null);
        notify('Comparison row removed');
      }
    },
    [state.points.length, state.series.length, state.versus.rows.length, updateState, notify]
  );

  // Keyboard shortcuts: Undo/Redo + Delete selected canvas item
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inField =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT');
      if (inField) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }

      if (
        (e.key === 'Delete' || e.key === 'Backspace') &&
        focusTarget &&
        (focusTarget.type === 'point' ||
          focusTarget.type === 'series' ||
          focusTarget.type === 'versus-row')
      ) {
        e.preventDefault();
        handleDeleteItem(focusTarget);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo, focusTarget, handleDeleteItem]);

  const handleSelectHit = useCallback((target: ActiveFocusTarget) => {
    setFocusTarget(target);
    if (target) {
      setMobileDrawerOpen(true);
    }
  }, []);

  const handleCopySvg = async () => {
    try {
      await copySvgToClipboard(state);
      notify('Pure SVG copied — paste directly into Figma or Illustrator');
    } catch {
      notify('Failed to copy SVG to clipboard.', true);
    }
  };

  const handleExportSvg = () => {
    downloadSvgFile(state);
    notify('Pure SVG file downloaded');
  };

  const handleExportPng = async (scale: 2 | 3) => {
    setExportMenuOpen(false);
    setExportBusy(`PNG ${scale}×`);
    try {
      await downloadPngFile(state, scale);
      notify(`Retina PNG ${scale}× downloaded`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to export PNG.', true);
    } finally {
      setExportBusy(null);
    }
  };

  const handleExportPdf = async () => {
    setExportMenuOpen(false);
    setExportBusy('PDF');
    try {
      await downloadVectorPdfFile(state);
      notify('Vector PDF downloaded');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to export Vector PDF.', true);
    } finally {
      setExportBusy(null);
    }
  };

  const handleExportAllSlidesPdf = async () => {
    setExportMenuOpen(false);
    setExportBusy(`PDF (${deck.slides.length})`);
    try {
      const allSlides = deck.slides.map((s) => s.stack[s.index]);
      await downloadMultiSlidePdfFile(allSlides);
      notify(`Multi-slide Vector PDF (${allSlides.length} slides) downloaded`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to export multi-slide PDF.', true);
    } finally {
      setExportBusy(null);
    }
  };

  const handleSaveJson = () => {
    setExportMenuOpen(false);
    const allSlides = deck.slides.map((s) => s.stack[s.index]);
    downloadProjectJson(allSlides, activeSlideIndex);
    notify(
      allSlides.length > 1
        ? `Deck project (${allSlides.length} slides) saved as JSON`
        : 'Project JSON saved'
    );
  };

  const handleLoadJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const loadedDeck = parseProjectDeckJson(text);
      const nextSlides = loadedDeck.slides.map((s, i) => makeSlideEntry(hydrateState(s), i + 1));
      setDeck({
        slides: nextSlides,
        activeSlideIndex: loadedDeck.activeSlideIndex,
      });
      setFocusTarget(null);
      notify(
        nextSlides.length > 1
          ? `Loaded "${file.name}" (${nextSlides.length} slides)`
          : `Project "${file.name}" loaded`
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to read JSON file.', true);
    }
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white">
      <div className="grid grid-cols-3 border-b border-[#E6ECFA] px-3 pt-2.5 shrink-0">
        {[
          { id: 'template' as const, label: 'Templates', icon: LayoutGrid },
          { id: 'content' as const, label: 'Content', icon: FileEdit },
          { id: 'color' as const, label: 'Colors', icon: Palette },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = !focusTarget && activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setFocusTarget(null);
              }}
              className={`flex items-center justify-center gap-1.5 pb-2.5 pt-1.5 text-xs font-bold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'border-[#2F5BFF] text-[#0B1A5C]'
                  : 'border-transparent text-[#6E7C99] hover:text-[#0B0F14]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-y-auto studio-scroll px-4 pt-4">
        {focusTarget ? (
          <ContextualInspector
            state={state}
            focusTarget={focusTarget}
            onSelectFocus={setFocusTarget}
            onChange={updateState}
            onDeleteItem={handleDeleteItem}
            onNotify={notify}
          />
        ) : (
          <>
            {activeTab === 'template' && (
              <TemplatePanel
                state={state}
                onChange={updateState}
                onNotify={notify}
              />
            )}
            {activeTab === 'content' && (
              <ContentPanel
                state={state}
                focusTarget={focusTarget}
                onChange={updateState}
                onAddPoint={handleAddPoint}
                onAddSeriesRow={handleAddSeriesRow}
                onAddVersusRow={handleAddVersusRow}
                onNotify={notify}
              />
            )}
            {activeTab === 'color' && (
              <ColorPanel state={state} onChange={updateState} />
            )}
          </>
        )}
      </div>
    </div>
  );

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#EEF2FF]">
      <header className="h-14 shrink-0 bg-[#0B0F14] text-white px-4 flex items-center justify-between gap-4 border-b border-white/10 z-30">
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setMobileDrawerOpen((v) => !v)}
            className="lg:hidden p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label="Open inspector panel"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
          <svg viewBox="0 0 32 32" className="w-7 h-7 shrink-0" aria-hidden="true">
            <path d="M17 20 H24 A5 5 0 0 1 24 30 H17 Z" fill="#1B38B8" />
            <path d="M21 4 A3 3 0 0 1 26 6 V25 A5 5 0 0 0 21 20 H8 A3 3 0 0 1 6 15 Z" fill="#2F5BFF" />
            <circle cx="20" cy="14" r="2.6" fill="#D4F53C" />
          </svg>
          <span className="text-[15px] font-extrabold tracking-tight whitespace-nowrap">
            Infographic Builder
          </span>
        </div>

        <div className="hidden md:flex items-center gap-2.5">
          <div className="flex items-center p-0.5 rounded-lg bg-white/8 border border-white/10">
            {RATIOS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => updateState((prev) => ({ ...prev, aspectRatio: r }))}
                className={`px-2.5 py-1 text-[11.5px] font-mono font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  state.aspectRatio === r
                    ? 'bg-[#2F5BFF] text-white'
                    : 'text-white/65 hover:text-white'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <div className="h-5 w-px bg-white/15" />

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleUndo}
              disabled={!canUndo}
              className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10 disabled:opacity-30 transition-colors cursor-pointer"
              title="Undo (Ctrl+Z)"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={!canRedo}
              className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10 disabled:opacity-30 transition-colors cursor-pointer"
              title="Redo (Ctrl+Shift+Z)"
            >
              <Redo2 className="w-4 h-4" />
            </button>
          </div>

          <div className="h-5 w-px bg-white/15" />

          <button
            type="button"
            onClick={() => updateState((prev) => ({ ...prev, showZGuide: !prev.showZGuide }))}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
              state.showZGuide
                ? 'bg-[#2F5BFF]/25 border-[#2F5BFF] text-white'
                : 'border-white/15 text-white/75 hover:text-white hover:bg-white/8'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            Z-Guide
          </button>

          <button
            type="button"
            onClick={() => setAiModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 border border-white/15 text-white hover:bg-[#2F5BFF] hover:border-[#2F5BFF] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Wand2 className="w-3.5 h-3.5" />
            AI Extract
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopySvg}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-white/15 text-white/90 hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            Copy SVG
          </button>

          <div ref={exportMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setExportMenuOpen((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-white/15 text-white/85 hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
            >
              {exportBusy ? exportBusy : 'Formats'}
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            {exportMenuOpen && (
              <div className="absolute right-0 mt-2 w-52 rounded-xl bg-white text-[#0B0F14] border border-[#DCE4FA] shadow-xl py-1.5 z-50">
                <button
                  type="button"
                  onClick={() => handleExportPng(2)}
                  className="w-full px-3.5 py-2 text-left text-xs font-semibold hover:bg-[#EEF2FF] flex items-center gap-2.5 cursor-pointer"
                >
                  <FileImage className="w-4 h-4 text-[#2F5BFF]" />
                  Export Retina PNG 2×
                </button>
                <button
                  type="button"
                  onClick={() => handleExportPng(3)}
                  className="w-full px-3.5 py-2 text-left text-xs font-semibold hover:bg-[#EEF2FF] flex items-center gap-2.5 cursor-pointer"
                >
                  <FileImage className="w-4 h-4 text-[#0B1A5C]" />
                  Export Ultra PNG 3×
                </button>
                <button
                  type="button"
                  onClick={handleExportPdf}
                  className="w-full px-3.5 py-2 text-left text-xs font-semibold hover:bg-[#EEF2FF] flex items-center gap-2.5 cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-[#2F5BFF]" />
                  Export Vector PDF
                </button>
                {deck.slides.length > 1 && (
                  <button
                    type="button"
                    onClick={handleExportAllSlidesPdf}
                    className="w-full px-3.5 py-2 text-left text-xs font-bold text-[#0B1A5C] hover:bg-[#EEF2FF] flex items-center gap-2.5 cursor-pointer"
                  >
                    <FileText className="w-4 h-4 text-[#0B1A5C]" />
                    Export All Slides (PDF)
                  </button>
                )}
                <div className="my-1 border-t border-[#E6ECFA]" />
                <button
                  type="button"
                  onClick={handleSaveJson}
                  className="w-full px-3.5 py-2 text-left text-xs font-semibold hover:bg-[#EEF2FF] flex items-center gap-2.5 cursor-pointer"
                >
                  <Save className="w-4 h-4 text-[#485673]" />
                  Save Project (.json)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExportMenuOpen(false);
                    jsonInputRef.current?.click();
                  }}
                  className="w-full px-3.5 py-2 text-left text-xs font-semibold hover:bg-[#EEF2FF] flex items-center gap-2.5 cursor-pointer"
                >
                  <FolderOpen className="w-4 h-4 text-[#485673]" />
                  Load Project (.json)
                </button>
              </div>
            )}
          </div>

          <input
            ref={jsonInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleLoadJsonFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={handleExportSvg}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#D4F53C] text-[#0B0F14] text-xs font-extrabold hover:brightness-95 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 stroke-[2.5]" />
            Export SVG
          </button>
        </div>
      </header>

      <div className="flex-1 flex min-h-0 relative">
        <aside className="hidden lg:flex w-[378px] shrink-0 border-r border-[#DCE4FA] bg-white flex-col min-h-0 z-20">
          {sidebarContent}
        </aside>

        {mobileDrawerOpen && (
          <div className="lg:hidden fixed inset-0 z-40 flex">
            <div className="w-[336px] max-w-[88vw] h-full bg-white shadow-2xl flex flex-col">
              <div className="flex items-center justify-between px-4 py-3 border-b border-[#E6ECFA]">
                <span className="text-xs font-bold text-[#0B1A5C]">Studio Inspector</span>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="p-1 rounded-md text-[#485673] hover:text-[#0B0F14] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 min-h-0">{sidebarContent}</div>
            </div>
            <div
              className="flex-1 bg-[#0B0F14]/45"
              onClick={() => setMobileDrawerOpen(false)}
            />
          </div>
        )}

        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          <ArtboardCanvas
            state={state}
            focusTarget={focusTarget}
            onSelectHit={handleSelectHit}
            onChange={updateState}
            onAdjustItemCount={handleAdjustActiveSchemaCount}
            onDeleteItem={handleDeleteItem}
            onNotify={notify}
          />
          <SlideStrip
            slides={deck.slides.map((s) => ({ id: s.id, state: s.stack[s.index] }))}
            activeIndex={activeSlideIndex}
            onSelectSlide={handleSelectSlide}
            onAddSlide={handleAddSlide}
            onDuplicateSlide={handleDuplicateSlide}
            onDeleteSlide={handleDeleteSlide}
          />
        </div>
      </div>

      <AiExtractModal
        open={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        onApply={(updater) => {
          updateState(updater);
          notify('Extracted content applied to canvas');
        }}
      />

      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl text-xs font-semibold shadow-lg border transition-all ${
            toast.isError
              ? 'bg-red-600 text-white border-red-700'
              : 'bg-[#0B0F14] text-white border-white/15'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}
