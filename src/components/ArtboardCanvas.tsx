import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  FlipHorizontal2,
  FlipVertical2,
  RotateCcw,
  RotateCw,
  Plus,
  Minus,
  Trash2,
} from 'lucide-react';
import {
  ActiveFocusTarget,
  FocusPart,
  InfographicState,
  ObjectTransform,
} from '../types/infographic';
import { getTemplateMeta } from '../data/presets';
import { ASPECT_RATIOS } from '../engine/layoutMath';
import { DEFAULT_TRANSFORM } from '../engine/shapeEngine';
import { renderInfographicSvg } from '../engine/svgRenderer';

interface Props {
  state: InfographicState;
  focusTarget: ActiveFocusTarget;
  onSelectHit: (target: ActiveFocusTarget) => void;
  onChange: (updater: (prev: InfographicState) => InfographicState) => void;
  onAdjustItemCount: (delta: number) => void;
  onDeleteItem: (target: ActiveFocusTarget) => void;
  onNotify?: (msg: string, isError?: boolean) => void;
}

function focusTargetToHitId(target: ActiveFocusTarget): string | null {
  if (!target) return null;
  if (target.type === 'header') return 'header';
  if (target.type === 'badge') return 'badge';
  if (target.type === 'footer') return 'footer';
  if (target.type === 'point') return `point-${target.index}`;
  if (target.type === 'series') return `series-${target.index}`;
  if (target.type === 'versus-header') return `versus-header-${target.side}`;
  if (target.type === 'versus-row') return `versus-row-${target.index}`;
  return null;
}

function parseHitId(hitId: string, part?: FocusPart): ActiveFocusTarget {
  if (hitId === 'header') return { type: 'header' };
  if (hitId === 'badge') return { type: 'badge' };
  if (hitId === 'footer') return { type: 'footer' };
  if (hitId.startsWith('point-')) {
    const idx = Number(hitId.slice(6));
    if (Number.isInteger(idx)) return { type: 'point', index: idx, part };
  }
  if (hitId.startsWith('series-')) {
    const idx = Number(hitId.slice(7));
    if (Number.isInteger(idx)) return { type: 'series', index: idx, part };
  }
  if (hitId === 'versus-header-left') return { type: 'versus-header', side: 'left' };
  if (hitId === 'versus-header-right') return { type: 'versus-header', side: 'right' };
  if (hitId.startsWith('versus-row-')) {
    const idx = Number(hitId.slice(11));
    if (Number.isInteger(idx)) return { type: 'versus-row', index: idx };
  }
  return null;
}

export function ArtboardCanvas({
  state,
  focusTarget,
  onSelectHit,
  onChange,
  onAdjustItemCount,
  onDeleteItem,
  onNotify,
}: Props) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [fitScale, setFitScale] = useState(0.75);
  const [manualZoom, setManualZoom] = useState<number | null>(null);

  // Live 60fps anchor, badge, node-resize, & independent text-box drag state (committed as a single Undo step on pointer up)
  const [liveDrag, setLiveDrag] = useState<
    | {
        kind: 'anchor-sync';
        pointIndex: number;
        du: number;
        dv: number;
        axisLock: 'x' | 'y' | null;
        guidePos?: number;
      }
    | {
        kind: 'anchor-single';
        pointIndex: number;
        dx: number;
        dy: number;
        axisLock: 'x' | 'y' | null;
        guidePos?: number;
      }
    | {
        kind: 'badge-sync';
        pointIndex: number;
        du: number;
        dv: number;
        axisLock: 'x' | 'y' | null;
        guidePos?: number;
      }
    | {
        kind: 'text';
        pointIndex: number;
        dx: number;
        dy: number;
        axisLock: 'x' | 'y' | null;
        guidePos?: number;
      }
    | {
        kind: 'node-resize';
        pointIndex: number;
        edge: 'left' | 'right' | 'top' | 'bottom';
        wScale: number;
        hScale: number;
        axisLock: 'x' | 'y' | null;
        guidePos?: number;
      }
    | null
  >(null);
  const dragRef = useRef<{
    kind: 'anchor-sync' | 'anchor-single' | 'badge-sync' | 'text' | 'node-resize';
    pointerId: number;
    captured: boolean;
    pointIndex: number;
    edge?: 'left' | 'right' | 'top' | 'bottom';
    baseSize?: number;
    baseX: number;
    baseY: number;
    boxW?: number;
    boxH?: number;
    cardW?: number;
    cardH?: number;
    matrix: [number, number, number, number];
    startClientX: number;
    startClientY: number;
    lastClientX: number;
    lastClientY: number;
    startA: number; // startDu, startDx, or startWScale
    startB: number; // startDv, startDy, or startHScale
    currentA: number;
    currentB: number;
    hasMoved: boolean;
  } | null>(null);
  const suppressNextClickRef = useRef(false);
  const fitScaleRef = useRef(fitScale);
  fitScaleRef.current = fitScale;
  const manualZoomRef = useRef(manualZoom);
  manualZoomRef.current = manualZoom;

  const dims = ASPECT_RATIOS[state.aspectRatio] ?? ASPECT_RATIOS['4:3'];
  const meta = getTemplateMeta(state.template);
  const activeHitId = focusTargetToHitId(focusTarget);
  const t: ObjectTransform = state.transform ?? DEFAULT_TRANSFORM;

  const [rotateDraft, setRotateDraft] = useState(String(t.unitRotate));
  const [spacingDraft, setSpacingDraft] = useState(String(t.spacing));

  useEffect(() => {
    setRotateDraft(String(t.unitRotate));
  }, [t.unitRotate]);

  useEffect(() => {
    setSpacingDraft(String(t.spacing));
  }, [t.spacing]);

  const itemCount =
    meta.schema === 'points'
      ? state.points.length
      : meta.schema === 'series'
        ? state.series.length
        : state.versus.rows.length;
  const minCount = meta.schema === 'versus' ? 2 : 1;
  const maxCount = meta.schema === 'versus' ? 8 : 10;
  const itemUnitSingular = meta.schema === 'points' ? 'Point' : 'Row';
  const itemUnitPlural = meta.schema === 'points' ? 'Points' : 'Rows';

  const updateTransform = (patch: Partial<ObjectTransform>) => {
    onChange((prev) => ({
      ...prev,
      transform: { ...(prev.transform ?? DEFAULT_TRANSFORM), ...patch },
    }));
  };

  const commitRotate = (raw: string) => {
    const num = parseInt(raw, 10);
    if (!Number.isFinite(num)) {
      setRotateDraft(String(t.unitRotate));
      return;
    }
    const clamped = Math.max(-180, Math.min(180, num));
    updateTransform({ unitRotate: clamped });
    setRotateDraft(String(clamped));
  };

  const commitSpacing = (raw: string) => {
    const num = parseInt(raw, 10);
    if (!Number.isFinite(num)) {
      setSpacingDraft(String(t.spacing));
      return;
    }
    const clamped = Math.max(-40, Math.min(100, num));
    updateTransform({ spacing: clamped });
    setSpacingDraft(String(clamped));
  };

  const isTransformed =
    t.unitRotate !== 0 ||
    t.unitFlipH ||
    t.unitFlipV ||
    t.groupRotate !== 0 ||
    t.scale !== 1 ||
    t.offsetX !== 0 ||
    t.offsetY !== 0 ||
    t.spacing !== 0;

  const hasCustomAnchorOffsets =
    Boolean(
      state.connector.syncAnchorOffset &&
        (state.connector.syncAnchorOffset.du !== 0 || state.connector.syncAnchorOffset.dv !== 0)
    ) ||
    state.points.some(
      (p) => p.anchorOffset && (p.anchorOffset.dx !== 0 || p.anchorOffset.dy !== 0)
    );

  const hasCustomTextOffsets = state.points.some(
    (p) => p.textOffset && (p.textOffset.dx !== 0 || p.textOffset.dy !== 0)
  );

  const hasCustomBadgeOffset = Boolean(
    state.markers.badgeSyncOffset &&
      (state.markers.badgeSyncOffset.du !== 0 || state.markers.badgeSyncOffset.dv !== 0)
  );

  const resetAllAnchors = () => {
    onChange((prev) => ({
      ...prev,
      connector: {
        ...prev.connector,
        syncAnchorOffset: { du: 0, dv: 0 },
      },
      points: prev.points.map((pt) => (pt.anchorOffset ? { ...pt, anchorOffset: undefined } : pt)),
    }));
    onNotify?.('All anchors reset to default positions');
  };

  const resetAllBadges = () => {
    onChange((prev) => ({
      ...prev,
      markers: {
        ...prev.markers,
        badgeSyncOffset: { du: 0, dv: 0 },
      },
    }));
    onNotify?.('All number badges reset to default positions');
  };

  const resetAllTextPositions = () => {
    onChange((prev) => ({
      ...prev,
      points: prev.points.map((pt) => (pt.textOffset ? { ...pt, textOffset: undefined } : pt)),
    }));
    onNotify?.('All text box positions reset to default');
  };

  const resetSingleTextPosition = (pointIndex: number) => {
    onChange((prev) => ({
      ...prev,
      points: prev.points.map((pt, idx) =>
        idx === pointIndex ? { ...pt, textOffset: undefined } : pt
      ),
    }));
    onNotify?.(`Text box ${String(pointIndex + 1).padStart(2, '0')} position reset`);
  };

  const renderState = useMemo(() => {
    if (!liveDrag) return state;
    if (liveDrag.kind === 'anchor-sync') {
      return {
        ...state,
        connector: {
          ...state.connector,
          anchorSync: true,
          syncAnchorOffset: { du: liveDrag.du, dv: liveDrag.dv },
        },
      };
    }
    if (liveDrag.kind === 'anchor-single') {
      return {
        ...state,
        connector: {
          ...state.connector,
          anchorSync: false,
        },
        points: state.points.map((pt, idx) =>
          idx === liveDrag.pointIndex
            ? { ...pt, anchorOffset: { dx: liveDrag.dx, dy: liveDrag.dy } }
            : pt
        ),
      };
    }
    if (liveDrag.kind === 'badge-sync') {
      return {
        ...state,
        markers: {
          ...state.markers,
          badgeSyncOffset: { du: liveDrag.du, dv: liveDrag.dv },
        },
      };
    }
    if (liveDrag.kind === 'node-resize') {
      return {
        ...state,
        markers: {
          ...state.markers,
          nodeWidthScale: liveDrag.wScale,
          nodeHeightScale: liveDrag.hScale,
        },
      };
    }
    return {
      ...state,
      points: state.points.map((pt, idx) =>
        idx === liveDrag.pointIndex
          ? { ...pt, textOffset: { dx: liveDrag.dx, dy: liveDrag.dy } }
          : pt
      ),
    };
  }, [state, liveDrag]);

  const svgMarkup = useMemo(
    () =>
      renderInfographicSvg(renderState, {
        interactive: true,
        activeHitId,
      }),
    [renderState, activeHitId]
  );

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const recalc = () => {
      const padX = 56;
      const padY = 108;
      const availW = Math.max(240, el.clientWidth - padX);
      const availH = Math.max(240, el.clientHeight - padY);
      const s = Math.min(availW / dims.width, availH / dims.height, 1.0);
      setFitScale(Math.max(0.25, s));
    };
    recalc();
    const ro = new ResizeObserver(recalc);
    ro.observe(el);
    return () => ro.disconnect();
  }, [dims.width, dims.height]);

  // Pro Canvas Zoom Gestures: trackpad pinch (Ctrl/Meta + Wheel), touch two-finger pinch, and Cmd/Ctrl + =/-/0/1
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const clampZoom = (z: number) => Math.max(0.25, Math.min(3.0, Number(z.toFixed(3))));

    const onWheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      const base = manualZoomRef.current ?? fitScaleRef.current;
      // Smooth exponential zoom feels identical to Figma/Canva across trackpads & mouse wheels
      const factor = Math.exp(-e.deltaY * 0.0085);
      setManualZoom(clampZoom(base * factor));
    };

    let pinchStartDist = 0;
    let pinchStartZoom = 1;
    const getTouchDist = (touches: TouchList) => {
      const dx = touches[0].clientX - touches[1].clientX;
      const dy = touches[0].clientY - touches[1].clientY;
      return Math.hypot(dx, dy);
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        pinchStartDist = getTouchDist(e.touches);
        pinchStartZoom = manualZoomRef.current ?? fitScaleRef.current;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && pinchStartDist > 0) {
        e.preventDefault();
        const dist = getTouchDist(e.touches);
        setManualZoom(clampZoom(pinchStartZoom * (dist / pinchStartDist)));
      }
    };

    const onTouchEnd = () => {
      pinchStartDist = 0;
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd, { passive: true });

    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      const target = e.target as HTMLElement | null;
      const inField =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (inField) return;

      if (e.key === '=' || e.key === '+') {
        e.preventDefault();
        setManualZoom((z) => clampZoom((z ?? fitScaleRef.current) + 0.15));
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        setManualZoom((z) => clampZoom((z ?? fitScaleRef.current) - 0.15));
      } else if (e.key === '0') {
        e.preventDefault();
        setManualZoom(null);
      } else if (e.key === '1') {
        e.preventDefault();
        setManualZoom(1);
      }
    };

    window.addEventListener('keydown', onKeyDown);

    return () => {
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const effectiveScale = manualZoom ?? fitScale;
  const scaledW = Math.round(dims.width * effectiveScale);
  const scaledH = Math.round(dims.height * effectiveScale);

  const handleSvgPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const target = e.target as Element | null;
    if (target?.closest?.('[data-delete-hit]')) return;

    // 0. Check direct on-canvas shape stretch/resize handle (Left/Right/Top/Bottom)
    const resizeEl = target?.closest?.('[data-node-resize]') as Element | null;
    if (resizeEl) {
      const edge = resizeEl.getAttribute('data-node-resize') as 'left' | 'right' | 'top' | 'bottom' | null;
      const baseSize = Number(resizeEl.getAttribute('data-node-base-size'));
      const hitStr = resizeEl.getAttribute('data-hit') || 'point-0';
      const pointIndex = hitStr.startsWith('point-') ? Number(hitStr.slice(6)) : 0;
      if (edge && Number.isFinite(baseSize) && baseSize > 0) {
        e.preventDefault();
        e.stopPropagation();
        e.currentTarget.setPointerCapture(e.pointerId);
        const startW = state.markers.nodeWidthScale ?? 1;
        const startH = state.markers.nodeHeightScale ?? 1;
        dragRef.current = {
          kind: 'node-resize',
          pointerId: e.pointerId,
          captured: true,
          pointIndex: Number.isInteger(pointIndex) ? pointIndex : 0,
          edge,
          baseSize,
          baseX: 0,
          baseY: 0,
          matrix: [1, 0, 0, 1],
          startClientX: e.clientX,
          startClientY: e.clientY,
          lastClientX: e.clientX,
          lastClientY: e.clientY,
          startA: startW,
          startB: startH,
          currentA: startW,
          currentB: startH,
          hasMoved: false,
        };
        setLiveDrag({
          kind: 'node-resize',
          pointIndex: Number.isInteger(pointIndex) ? pointIndex : 0,
          edge,
          wScale: startW,
          hScale: startH,
          axisLock: null,
        });
        return;
      }
    }

    // 1. Check draggable connector anchor dot first
    const anchorEl = target?.closest?.('[data-anchor-drag]') as Element | null;
    if (anchorEl) {
      const pointIndex = Number(anchorEl.getAttribute('data-anchor-drag'));
      const baseX = Number(anchorEl.getAttribute('data-anchor-base-x'));
      const baseY = Number(anchorEl.getAttribute('data-anchor-base-y'));
      if (!Number.isInteger(pointIndex) || !Number.isFinite(baseX) || !Number.isFinite(baseY)) {
        return;
      }

      const rawMat = (anchorEl.getAttribute('data-anchor-matrix') || '1,0,0,1')
        .split(',')
        .map(Number);
      const matrix: [number, number, number, number] =
        rawMat.length === 4 && rawMat.every(Number.isFinite)
          ? [rawMat[0], rawMat[1], rawMat[2], rawMat[3]]
          : [1, 0, 0, 1];

      e.preventDefault();
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);

      // Synced mode by default (hold Alt or switch Anchor Mode to Independent for single-anchor drag)
      const isSync = (state.connector.anchorSync ?? true) && !e.altKey;

      if (isSync) {
        const existingSync = state.connector.syncAnchorOffset;
        const startDu = existingSync?.du ?? 0;
        const startDv = existingSync?.dv ?? 0;
        dragRef.current = {
          kind: 'anchor-sync',
          pointerId: e.pointerId,
          captured: true,
          pointIndex,
          baseX,
          baseY,
          matrix,
          startClientX: e.clientX,
          startClientY: e.clientY,
          lastClientX: e.clientX,
          lastClientY: e.clientY,
          startA: startDu,
          startB: startDv,
          currentA: startDu,
          currentB: startDv,
          hasMoved: false,
        };
        setLiveDrag({ kind: 'anchor-sync', pointIndex, du: startDu, dv: startDv, axisLock: null });
      } else {
        const existing = state.points[pointIndex]?.anchorOffset;
        const startDx = existing?.dx ?? 0;
        const startDy = existing?.dy ?? 0;
        dragRef.current = {
          kind: 'anchor-single',
          pointerId: e.pointerId,
          captured: true,
          pointIndex,
          baseX,
          baseY,
          matrix,
          startClientX: e.clientX,
          startClientY: e.clientY,
          lastClientX: e.clientX,
          lastClientY: e.clientY,
          startA: startDx,
          startB: startDy,
          currentA: startDx,
          currentB: startDy,
          hasMoved: false,
        };
        setLiveDrag({
          kind: 'anchor-single',
          pointIndex,
          dx: startDx,
          dy: startDy,
          axisLock: null,
        });
      }
      return;
    }

    // 2. Check synced draggable number badge inside text box (checked BEFORE text box drag)
    const badgeEl = target?.closest?.('[data-badge-drag]') as Element | null;
    if (badgeEl) {
      const pointIndex = Number(badgeEl.getAttribute('data-badge-drag'));
      const baseX = Number(badgeEl.getAttribute('data-badge-base-x'));
      const baseY = Number(badgeEl.getAttribute('data-badge-base-y'));
      const badgeW = Number(badgeEl.getAttribute('data-badge-w'));
      const badgeH = Number(badgeEl.getAttribute('data-badge-h'));
      const cardW = Number(badgeEl.getAttribute('data-badge-card-w'));
      const cardH = Number(badgeEl.getAttribute('data-badge-card-h'));
      if (Number.isInteger(pointIndex) && Number.isFinite(baseX) && Number.isFinite(baseY)) {
        e.preventDefault();
        e.stopPropagation();
        e.currentTarget.setPointerCapture(e.pointerId);

        const existingBadge = state.markers.badgeSyncOffset;
        const startDu = existingBadge?.du ?? 0;
        const startDv = existingBadge?.dv ?? 0;
        dragRef.current = {
          kind: 'badge-sync',
          pointerId: e.pointerId,
          captured: true,
          pointIndex,
          baseX,
          baseY,
          boxW: Number.isFinite(badgeW) ? badgeW : 36,
          boxH: Number.isFinite(badgeH) ? badgeH : 20,
          cardW: Number.isFinite(cardW) ? cardW : 200,
          cardH: Number.isFinite(cardH) ? cardH : 120,
          matrix: [1, 0, 0, 1],
          startClientX: e.clientX,
          startClientY: e.clientY,
          lastClientX: e.clientX,
          lastClientY: e.clientY,
          startA: startDu,
          startB: startDv,
          currentA: startDu,
          currentB: startDv,
          hasMoved: false,
        };
        setLiveDrag({ kind: 'badge-sync', pointIndex, du: startDu, dv: startDv, axisLock: null });
        return;
      }
    }

    // 3. Check independently draggable callout text box
    const textEl = target?.closest?.('[data-text-drag]') as Element | null;
    if (!textEl) return;

    const pointIndex = Number(textEl.getAttribute('data-text-drag'));
    const baseBoxX = Number(textEl.getAttribute('data-text-base-box-x'));
    const baseBoxY = Number(textEl.getAttribute('data-text-base-box-y'));
    const boxW = Number(textEl.getAttribute('data-text-box-w'));
    const boxH = Number(textEl.getAttribute('data-text-box-h'));
    if (
      !Number.isInteger(pointIndex) ||
      !Number.isFinite(baseBoxX) ||
      !Number.isFinite(baseBoxY)
    ) {
      return;
    }

    const existing = state.points[pointIndex]?.textOffset;
    const startDx = existing?.dx ?? 0;
    const startDy = existing?.dy ?? 0;
    dragRef.current = {
      kind: 'text',
      pointerId: e.pointerId,
      captured: false,
      pointIndex,
      baseX: baseBoxX,
      baseY: baseBoxY,
      boxW: Number.isFinite(boxW) ? boxW : 200,
      boxH: Number.isFinite(boxH) ? boxH : 80,
      matrix: [1, 0, 0, 1],
      startClientX: e.clientX,
      startClientY: e.clientY,
      lastClientX: e.clientX,
      lastClientY: e.clientY,
      startA: startDx,
      startB: startDy,
      currentA: startDx,
      currentB: startDy,
      hasMoved: false,
    };
  };

  const applyDragPosition = (clientX: number, clientY: number, shiftKey: boolean) => {
    const drag = dragRef.current;
    if (!drag || !drag.hasMoved) return;

    drag.lastClientX = clientX;
    drag.lastClientY = clientY;

    let deltaWorldX = (clientX - drag.startClientX) / effectiveScale;
    let deltaWorldY = (clientY - drag.startClientY) / effectiveScale;
    let axisLock: 'x' | 'y' | null = null;

    // Hold Shift to constrain drag strictly along horizontal (X) or vertical (Y) straight axis
    if (shiftKey) {
      if (Math.abs(deltaWorldX) >= Math.abs(deltaWorldY)) {
        axisLock = 'x';
        deltaWorldY = 0;
      } else {
        axisLock = 'y';
        deltaWorldX = 0;
      }
    }

    if (drag.kind === 'anchor-sync') {
      const [a, b, c, d] = drag.matrix;
      const det = a * d - b * c;
      if (Math.abs(det) < 1e-6) return;

      const deltaDu = (d * deltaWorldX - c * deltaWorldY) / det;
      const deltaDv = (-b * deltaWorldX + a * deltaWorldY) / det;

      const nextDu = Math.max(-700, Math.min(700, Math.round((drag.startA + deltaDu) * 2) / 2));
      const nextDv = Math.max(-700, Math.min(700, Math.round((drag.startB + deltaDv) * 2) / 2));

      drag.currentA = nextDu;
      drag.currentB = nextDv;
      const guidePos =
        axisLock === 'x'
          ? drag.baseY + (b * nextDu + d * nextDv)
          : axisLock === 'y'
            ? drag.baseX + (a * nextDu + c * nextDv)
            : undefined;
      setLiveDrag({
        kind: 'anchor-sync',
        pointIndex: drag.pointIndex,
        du: nextDu,
        dv: nextDv,
        axisLock,
        guidePos,
      });
    } else if (drag.kind === 'anchor-single') {
      const rawDx = drag.startA + deltaWorldX;
      const rawDy = drag.startB + deltaWorldY;
      const clampedWorldX = Math.max(16, Math.min(dims.width - 16, drag.baseX + rawDx));
      const clampedWorldY = Math.max(16, Math.min(dims.height - 16, drag.baseY + rawDy));
      const nextDx = Math.round((clampedWorldX - drag.baseX) * 2) / 2;
      const nextDy = Math.round((clampedWorldY - drag.baseY) * 2) / 2;

      drag.currentA = nextDx;
      drag.currentB = nextDy;
      const guidePos =
        axisLock === 'x'
          ? drag.baseY + nextDy
          : axisLock === 'y'
            ? drag.baseX + nextDx
            : undefined;
      setLiveDrag({
        kind: 'anchor-single',
        pointIndex: drag.pointIndex,
        dx: nextDx,
        dy: nextDy,
        axisLock,
        guidePos,
      });
    } else if (drag.kind === 'badge-sync') {
      const limitX = Math.max(240, (drag.cardW ?? 200) * 1.4);
      const limitY = Math.max(200, (drag.cardH ?? 120) * 1.4);
      const nextDu = Math.max(
        -limitX,
        Math.min(limitX, Math.round((drag.startA + deltaWorldX) * 2) / 2)
      );
      const nextDv = Math.max(
        -limitY,
        Math.min(limitY, Math.round((drag.startB + deltaWorldY) * 2) / 2)
      );

      drag.currentA = nextDu;
      drag.currentB = nextDv;
      const bW = drag.boxW ?? 36;
      const bH = drag.boxH ?? 20;
      const guidePos =
        axisLock === 'x'
          ? drag.baseY + nextDv + bH / 2
          : axisLock === 'y'
            ? drag.baseX + nextDu + bW / 2
            : undefined;
      setLiveDrag({
        kind: 'badge-sync',
        pointIndex: drag.pointIndex,
        du: nextDu,
        dv: nextDv,
        axisLock,
        guidePos,
      });
    } else if (drag.kind === 'node-resize') {
      const baseSize = Math.max(20, drag.baseSize ?? 56);
      const edge = drag.edge ?? 'right';
      let nextW = drag.startA;
      let nextH = drag.startB;

      // Symmetrical stretch from center: dragging handle outward by dx widens total width by 2*dx
      if (edge === 'right' || edge === 'left') {
        const signedDx = edge === 'right' ? deltaWorldX : -deltaWorldX;
        const deltaScale = (signedDx * 2) / baseSize;
        nextW = Math.max(0.55, Math.min(2.4, Math.round((drag.startA + deltaScale) * 20) / 20));
        // Hold Shift to lock 1:1 uniform scaling!
        if (shiftKey) {
          nextH = nextW;
        }
      } else {
        const signedDy = edge === 'bottom' ? deltaWorldY : -deltaWorldY;
        const deltaScale = (signedDy * 2) / baseSize;
        nextH = Math.max(0.55, Math.min(2.4, Math.round((drag.startB + deltaScale) * 20) / 20));
        if (shiftKey) {
          nextW = nextH;
        }
      }

      drag.currentA = nextW;
      drag.currentB = nextH;
      setLiveDrag({
        kind: 'node-resize',
        pointIndex: drag.pointIndex,
        edge,
        wScale: nextW,
        hScale: nextH,
        axisLock: null,
      });
    } else {
      const rawDx = drag.startA + deltaWorldX;
      const rawDy = drag.startB + deltaWorldY;
      const boxW = drag.boxW ?? 200;
      const boxH = drag.boxH ?? 80;
      const minBoxX = 12;
      const maxBoxX = Math.max(minBoxX, dims.width - boxW - 12);
      const minBoxY = 12;
      const maxBoxY = Math.max(minBoxY, dims.height - boxH - 12);
      const clampedBoxX = Math.max(minBoxX, Math.min(maxBoxX, drag.baseX + rawDx));
      const clampedBoxY = Math.max(minBoxY, Math.min(maxBoxY, drag.baseY + rawDy));
      const nextDx = Math.round((clampedBoxX - drag.baseX) * 2) / 2;
      const nextDy = Math.round((clampedBoxY - drag.baseY) * 2) / 2;

      drag.currentA = nextDx;
      drag.currentB = nextDy;
      const guidePos =
        axisLock === 'x'
          ? drag.baseY + nextDy + boxH / 2
          : axisLock === 'y'
            ? drag.baseX + nextDx + boxW / 2
            : undefined;
      setLiveDrag({
        kind: 'text',
        pointIndex: drag.pointIndex,
        dx: nextDx,
        dy: nextDy,
        axisLock,
        guidePos,
      });
    }
  };

  useEffect(() => {
    const onShiftToggle = (e: KeyboardEvent) => {
      if (e.key !== 'Shift') return;
      const drag = dragRef.current;
      if (!drag || !drag.hasMoved) return;
      applyDragPosition(drag.lastClientX, drag.lastClientY, e.shiftKey);
    };
    window.addEventListener('keydown', onShiftToggle);
    window.addEventListener('keyup', onShiftToggle);
    return () => {
      window.removeEventListener('keydown', onShiftToggle);
      window.removeEventListener('keyup', onShiftToggle);
    };
  });

  const handleSvgPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;

    const deltaClientX = e.clientX - drag.startClientX;
    const deltaClientY = e.clientY - drag.startClientY;
    const moveThreshold = drag.kind === 'text' ? 3 : 2;
    if (!drag.hasMoved) {
      if (Math.hypot(deltaClientX, deltaClientY) <= moveThreshold) return;
      drag.hasMoved = true;
      if (!drag.captured) {
        try {
          e.currentTarget.setPointerCapture(drag.pointerId);
          drag.captured = true;
        } catch {
          // ignore capture errors
        }
      }
    }

    applyDragPosition(e.clientX, e.clientY, e.shiftKey);
  };

  const finishCanvasDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore release errors
    }

    dragRef.current = null;
    setLiveDrag(null);

    if (drag.hasMoved) {
      suppressNextClickRef.current = true;
      if (drag.kind === 'anchor-sync') {
        const du = drag.currentA;
        const dv = drag.currentB;
        onChange((prev) => ({
          ...prev,
          connector: { ...prev.connector, anchorSync: true, syncAnchorOffset: { du, dv } },
          points: prev.points.map((pt) =>
            pt.anchorOffset ? { ...pt, anchorOffset: undefined } : pt
          ),
        }));
      } else if (drag.kind === 'anchor-single') {
        const { pointIndex, currentA: dx, currentB: dy } = drag;
        onChange((prev) => ({
          ...prev,
          connector: { ...prev.connector, anchorSync: false },
          points: prev.points.map((pt, idx) =>
            idx === pointIndex ? { ...pt, anchorOffset: { dx, dy } } : pt
          ),
        }));
      } else if (drag.kind === 'badge-sync') {
        const du = drag.currentA;
        const dv = drag.currentB;
        onChange((prev) => ({
          ...prev,
          markers: {
            ...prev.markers,
            badgeSyncOffset: { du, dv },
          },
        }));
      } else if (drag.kind === 'node-resize') {
        const wScale = drag.currentA;
        const hScale = drag.currentB;
        onChange((prev) => ({
          ...prev,
          markers: {
            ...prev.markers,
            nodeWidthScale: wScale,
            nodeHeightScale: hScale,
          },
        }));
      } else {
        const { pointIndex, currentA: dx, currentB: dy } = drag;
        onChange((prev) => ({
          ...prev,
          points: prev.points.map((pt, idx) =>
            idx === pointIndex ? { ...pt, textOffset: { dx, dy } } : pt
          ),
        }));
      }
    }
  };

  const handleSvgDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as Element | null;
    const anchorEl = target?.closest?.('[data-anchor-drag]') as Element | null;
    if (anchorEl) {
      const pointIndex = Number(anchorEl.getAttribute('data-anchor-drag'));
      if (!Number.isInteger(pointIndex)) return;

      e.preventDefault();
      e.stopPropagation();

      const isSync = state.connector.anchorSync ?? true;
      if (isSync) {
        const syncOff = state.connector.syncAnchorOffset;
        const hasAnyPointOff = state.points.some(
          (p) => p.anchorOffset && (p.anchorOffset.dx !== 0 || p.anchorOffset.dy !== 0)
        );
        if ((!syncOff || (syncOff.du === 0 && syncOff.dv === 0)) && !hasAnyPointOff) return;
        onChange((prev) => ({
          ...prev,
          connector: { ...prev.connector, syncAnchorOffset: { du: 0, dv: 0 } },
          points: prev.points.map((pt) =>
            pt.anchorOffset ? { ...pt, anchorOffset: undefined } : pt
          ),
        }));
        onNotify?.('All synced anchors reset to default shape position');
      } else {
        const existing = state.points[pointIndex]?.anchorOffset;
        if (!existing || (existing.dx === 0 && existing.dy === 0)) return;
        onChange((prev) => ({
          ...prev,
          points: prev.points.map((pt, idx) =>
            idx === pointIndex ? { ...pt, anchorOffset: undefined } : pt
          ),
        }));
        onNotify?.(`Anchor ${String(pointIndex + 1).padStart(2, '0')} reset to automatic position`);
      }
      return;
    }

    const resizeEl = target?.closest?.('[data-node-resize]') as Element | null;
    if (resizeEl) {
      e.preventDefault();
      e.stopPropagation();
      onChange((prev) => ({
        ...prev,
        markers: {
          ...prev.markers,
          nodeWidthScale: 1,
          nodeHeightScale: 1,
        },
      }));
      onNotify?.('Icon shape proportions reset to 1:1');
      return;
    }

    const badgeEl = target?.closest?.('[data-badge-drag]') as Element | null;
    if (badgeEl) {
      const existingBadge = state.markers.badgeSyncOffset;
      if (!existingBadge || (existingBadge.du === 0 && existingBadge.dv === 0)) return;
      e.preventDefault();
      e.stopPropagation();
      resetAllBadges();
      return;
    }

    const textEl = target?.closest?.('[data-text-drag]') as Element | null;
    if (!textEl) return;
    const pointIndex = Number(textEl.getAttribute('data-text-drag'));
    if (!Number.isInteger(pointIndex)) return;
    const existingTextOff = state.points[pointIndex]?.textOffset;
    if (!existingTextOff || (existingTextOff.dx === 0 && existingTextOff.dy === 0)) return;

    e.preventDefault();
    e.stopPropagation();
    resetSingleTextPosition(pointIndex);
  };

  const handleSvgClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return;
    }

    // 1. Check if user clicked the on-canvas "x" delete badge
    const deleteEl = (e.target as HTMLElement | null)?.closest?.('[data-delete-hit]') as HTMLElement | null;
    if (deleteEl) {
      e.stopPropagation();
      const delHitId = deleteEl.getAttribute('data-delete-hit');
      if (delHitId) {
        const parsed = parseHitId(delHitId);
        if (parsed) onDeleteItem(parsed);
      }
      return;
    }

    // 2. Otherwise select clicked element & detect exact sub-part for contextual sidebar inspector
    const rawTarget = e.target as HTMLElement | null;
    const targetEl = rawTarget?.closest?.('[data-hit]') as HTMLElement | null;
    if (!targetEl) {
      onSelectHit(null);
      return;
    }
    const partEl = rawTarget?.closest?.('[data-hit-part]') as HTMLElement | null;
    const rawPart = partEl?.getAttribute('data-hit-part') as FocusPart | null;
    const hitId = targetEl.getAttribute('data-hit');
    if (hitId) {
      const parsed = parseHitId(hitId, rawPart ?? undefined);
      if (parsed) onSelectHit(parsed);
    }
  };

  // Selected deletable item metadata for floating context bar
  let selectedDeletableLabel: string | null = null;
  let canDeleteSelected = false;
  if (focusTarget?.type === 'point' && state.points[focusTarget.index]) {
    selectedDeletableLabel = `Point ${String(focusTarget.index + 1).padStart(2, '0')} · ${state.points[focusTarget.index].title}`;
    canDeleteSelected = state.points.length > 1;
  } else if (focusTarget?.type === 'series' && state.series[focusTarget.index]) {
    selectedDeletableLabel = `Series ${focusTarget.index + 1} · ${state.series[focusTarget.index].label}`;
    canDeleteSelected = state.series.length > 1;
  } else if (focusTarget?.type === 'versus-row' && state.versus.rows[focusTarget.index]) {
    selectedDeletableLabel = `Row ${focusTarget.index + 1} · ${state.versus.rows[focusTarget.index].aspect}`;
    canDeleteSelected = state.versus.rows.length > 2;
  }

  return (
    <div className="relative flex-1 flex flex-col min-w-0 studio-backdrop overflow-hidden">
      {/* Top Quick Bar: Add/Remove Point + Unit Main Shape Flip/Rotate + Direct Metric Inputs */}
      <div className="shrink-0 flex items-center justify-center px-3 pt-2.5 pb-1 z-10">
        <div className="inline-flex flex-wrap items-center justify-center gap-1 px-2 py-1.5 rounded-xl bg-white/95 backdrop-blur border border-[#DCE4FA] shadow-xs">
          {/* Add / Remove Point directly in Top Bar */}
          <div className="inline-flex items-center gap-0.5 pr-1">
            <button
              type="button"
              onClick={() => onAdjustItemCount(-1)}
              disabled={itemCount <= minCount}
              className="h-7 w-7 flex items-center justify-center rounded-lg text-[#0B1A5C] hover:bg-[#EEF2FF] disabled:opacity-35 transition-colors cursor-pointer"
              title={`Remove ${itemUnitSingular.toLowerCase()}`}
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="px-1.5 font-mono text-[11.5px] font-bold tabular-nums text-[#0B1A5C] whitespace-nowrap">
              {itemCount} {itemCount === 1 ? itemUnitSingular : itemUnitPlural}
            </span>
            <button
              type="button"
              onClick={() => onAdjustItemCount(1)}
              disabled={itemCount >= maxCount}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#0B1A5C] text-white text-[11px] font-bold hover:bg-[#2F5BFF] disabled:opacity-35 transition-colors whitespace-nowrap cursor-pointer"
              title={`Add new ${itemUnitSingular.toLowerCase()}`}
            >
              <Plus className="w-3 h-3" />
              {itemUnitSingular}
            </button>
          </div>

          <div className="h-4 w-px bg-[#DCE4FA] mx-0.5" />

          {/* Unit Main Shape Flip H / Flip V / Rotate (morphs Pinwheel & array pattern) */}
          <button
            type="button"
            onClick={() => updateTransform({ unitFlipH: !t.unitFlipH })}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              t.unitFlipH
                ? 'bg-[#2F5BFF] text-white'
                : 'text-[#0B1A5C] hover:bg-[#EEF2FF]'
            }`}
            title="Flip single main shape horizontally (morphs pattern)"
          >
            <FlipHorizontal2 className="w-3.5 h-3.5" />
            Flip H
          </button>
          <button
            type="button"
            onClick={() => updateTransform({ unitFlipV: !t.unitFlipV })}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              t.unitFlipV
                ? 'bg-[#2F5BFF] text-white'
                : 'text-[#0B1A5C] hover:bg-[#EEF2FF]'
            }`}
            title="Flip single main shape vertically (morphs pattern)"
          >
            <FlipVertical2 className="w-3.5 h-3.5" />
            Flip V
          </button>

          <div className="h-4 w-px bg-[#DCE4FA] mx-0.5" />

          <button
            type="button"
            onClick={() => {
              const next = ((t.unitRotate - 45 + 540) % 360) - 180;
              updateTransform({ unitRotate: next });
            }}
            className="inline-flex items-center gap-0.5 px-1.5 py-1 rounded-lg text-xs font-mono font-semibold text-[#0B1A5C] hover:bg-[#EEF2FF] transition-colors whitespace-nowrap cursor-pointer"
            title="Rotate main shape -45°"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            -45°
          </button>

          {/* Direct numeric angle input */}
          <div className="inline-flex items-center rounded-lg border border-[#DCE4FA] bg-[#F8FAFF] px-1 py-0.5 focus-within:border-[#2F5BFF] focus-within:bg-white">
            <input
              type="number"
              min={-180}
              max={180}
              step={1}
              value={rotateDraft}
              onFocus={(e) => e.target.select()}
              onChange={(e) => {
                setRotateDraft(e.target.value);
                const parsed = parseInt(e.target.value, 10);
                if (Number.isFinite(parsed) && parsed >= -180 && parsed <= 180) {
                  updateTransform({ unitRotate: parsed });
                }
              }}
              onBlur={() => commitRotate(rotateDraft)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  commitRotate(rotateDraft);
                  (e.target as HTMLInputElement).blur();
                }
              }}
              aria-label="Main shape rotation degrees"
              title="Type exact rotation angle (-180° to 180°)"
              className="w-10 bg-transparent text-right font-mono text-xs font-bold tabular-nums text-[#2F5BFF] focus:outline-none"
            />
            <span className="font-mono text-[11px] font-semibold text-[#6E7C99] pr-0.5">°</span>
          </div>

          <button
            type="button"
            onClick={() => {
              const next = ((t.unitRotate + 45 + 540) % 360) - 180;
              updateTransform({ unitRotate: next });
            }}
            className="inline-flex items-center gap-0.5 px-1.5 py-1 rounded-lg text-xs font-mono font-semibold text-[#0B1A5C] hover:bg-[#EEF2FF] transition-colors whitespace-nowrap cursor-pointer"
            title="Rotate main shape +45°"
          >
            +45°
            <RotateCw className="w-3.5 h-3.5" />
          </button>

          <div className="hidden md:block h-4 w-px bg-[#DCE4FA] mx-0.5" />

          {/* Custom Spacing with Slider + Direct Numeric Input */}
          <div className="hidden md:flex items-center gap-1.5 px-1.5">
            <span className="text-[11px] font-semibold text-[#5B6987]">Spacing</span>
            <input
              type="range"
              min={-40}
              max={100}
              step={1}
              value={t.spacing}
              onChange={(e) => updateTransform({ spacing: Number(e.target.value) })}
              className="w-16 accent-[#2F5BFF] cursor-pointer"
              aria-label="Object spacing"
            />
            <input
              type="number"
              min={-40}
              max={100}
              step={1}
              value={spacingDraft}
              onFocus={(e) => e.target.select()}
              onChange={(e) => {
                setSpacingDraft(e.target.value);
                const parsed = parseInt(e.target.value, 10);
                if (Number.isFinite(parsed) && parsed >= -40 && parsed <= 100) {
                  updateTransform({ spacing: parsed });
                }
              }}
              onBlur={() => commitSpacing(spacingDraft)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  commitSpacing(spacingDraft);
                  (e.target as HTMLInputElement).blur();
                }
              }}
              aria-label="Object spacing value"
              className="w-11 rounded-md border border-[#DCE4FA] bg-[#F8FAFF] px-1 py-0.5 text-right font-mono text-[11px] font-bold tabular-nums text-[#0B1A5C] focus:border-[#2F5BFF] focus:bg-white focus:outline-none"
            />
          </div>

          {hasCustomAnchorOffsets && (
            <>
              <div className="h-4 w-px bg-[#DCE4FA] mx-0.5" />
              <button
                type="button"
                onClick={resetAllAnchors}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold text-[#2F5BFF] hover:bg-[#EEF2FF] transition-colors whitespace-nowrap cursor-pointer"
                title="Reset all connector anchor dots to default positions"
              >
                <RotateCcw className="w-3 h-3" />
                Reset Anchors
              </button>
            </>
          )}

          {hasCustomBadgeOffset && (
            <>
              <div className="h-4 w-px bg-[#DCE4FA] mx-0.5" />
              <button
                type="button"
                onClick={resetAllBadges}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold text-[#2F5BFF] hover:bg-[#EEF2FF] transition-colors whitespace-nowrap cursor-pointer"
                title="Reset all synced number badges to default positions"
              >
                <RotateCcw className="w-3 h-3" />
                Reset Badges
              </button>
            </>
          )}

          {hasCustomTextOffsets && (
            <>
              <div className="h-4 w-px bg-[#DCE4FA] mx-0.5" />
              <button
                type="button"
                onClick={resetAllTextPositions}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold text-[#0B1A5C] hover:bg-[#EEF2FF] transition-colors whitespace-nowrap cursor-pointer"
                title="Reset all callout text boxes to automatic positions"
              >
                <RotateCcw className="w-3 h-3" />
                Reset Text
              </button>
            </>
          )}

          {isTransformed && (
            <>
              <div className="h-4 w-px bg-[#DCE4FA] mx-0.5" />
              <button
                type="button"
                onClick={() => updateTransform(DEFAULT_TRANSFORM)}
                className="px-2 py-1 rounded-lg text-xs font-semibold text-[#DC2626] hover:bg-red-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                Reset
              </button>
            </>
          )}
        </div>
      </div>

      {/* Scrollable centered artboard container */}
      <div
        ref={viewportRef}
        className="flex-1 overflow-auto flex items-center justify-center px-6 pb-16 pt-2"
      >
        <div
          style={{ width: scaledW, height: scaledH }}
          className={`relative shrink-0 rounded-xl shadow-[0_20px_50px_-15px_rgba(11,26,92,0.18)] ring-1 ring-[#0B1A5C]/10 overflow-hidden transition-shadow ${
            state.colors.canvasBg === 'transparent' ? 'canvas-checkerboard' : 'bg-white'
          }`}
        >
          <div
            onClick={handleSvgClick}
            onDoubleClick={handleSvgDoubleClick}
            onPointerDown={handleSvgPointerDown}
            onPointerMove={handleSvgPointerMove}
            onPointerUp={finishCanvasDrag}
            onPointerCancel={finishCanvasDrag}
            className={liveDrag ? 'cursor-grabbing select-none' : undefined}
            style={{
              width: dims.width,
              height: dims.height,
              transform: `scale(${effectiveScale})`,
              transformOrigin: 'top left',
            }}
            dangerouslySetInnerHTML={{ __html: svgMarkup }}
          />
          {/* Live Shift-Axis Straight Alignment Guide Overlay (editor only, never exported) */}
          {liveDrag?.axisLock && liveDrag.guidePos !== undefined && (
            <div
              className="pointer-events-none absolute inset-0"
              aria-hidden="true"
            >
              {liveDrag.axisLock === 'x' ? (
                <div
                  className="absolute inset-x-0 border-t border-dashed border-[#2F5BFF]/80"
                  style={{ top: liveDrag.guidePos * effectiveScale }}
                />
              ) : (
                <div
                  className="absolute inset-y-0 border-l border-dashed border-[#2F5BFF]/80"
                  style={{ left: liveDrag.guidePos * effectiveScale }}
                />
              )}
            </div>
          )}
        </div>
      </div>

      {/* Floating Bottom Controls: Drag Readout / Selection Context + Canvas Info + Zoom */}
      <div className="pointer-events-none absolute bottom-3.5 inset-x-4 flex items-center justify-between gap-3">
        {liveDrag ? (
          <div className="pointer-events-auto flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-[#0B1A5C] text-white shadow-lg border border-[#2F5BFF]/40">
            <span className="h-2 w-2 rounded-full bg-[#D4F53C]" />
            <span className="text-xs font-bold">
              {liveDrag.kind === 'anchor-sync'
                ? 'Synced Anchors (All Shapes)'
                : liveDrag.kind === 'anchor-single'
                  ? `Anchor ${String(liveDrag.pointIndex + 1).padStart(2, '0')} (Single)`
                  : liveDrag.kind === 'badge-sync'
                    ? 'Synced Number Badges (All Boxes)'
                    : liveDrag.kind === 'node-resize'
                      ? 'Stretch Icon Shape (Hold Shift for 1:1)'
                      : `Text Box ${String(liveDrag.pointIndex + 1).padStart(2, '0')} (Independent)`}
            </span>
            <span className="font-mono text-[11px] text-white/85 tabular-nums">
              {liveDrag.kind === 'node-resize'
                ? `W: ${liveDrag.wScale.toFixed(2)}× · H: ${liveDrag.hScale.toFixed(2)}×`
                : liveDrag.kind === 'anchor-sync' || liveDrag.kind === 'badge-sync'
                  ? `X: ${liveDrag.du >= 0 ? `+${liveDrag.du}` : liveDrag.du}px · Y: ${
                      liveDrag.dv >= 0 ? `+${liveDrag.dv}` : liveDrag.dv
                    }px`
                  : `X: ${liveDrag.dx >= 0 ? `+${liveDrag.dx}` : liveDrag.dx}px · Y: ${
                      liveDrag.dy >= 0 ? `+${liveDrag.dy}` : liveDrag.dy
                    }px`}
            </span>
            {liveDrag.axisLock && (
              <span className="px-1.5 py-0.5 rounded bg-[#D4F53C] text-[#0B0F14] font-mono text-[10px] font-bold">
                Shift · {liveDrag.axisLock === 'x' ? 'Horizontal' : 'Vertical'}
              </span>
            )}
          </div>
        ) : selectedDeletableLabel ? (
          <div className="pointer-events-auto flex items-center gap-2 pl-3 pr-2 py-1.5 rounded-xl bg-[#0B0F14] text-white shadow-lg border border-white/15">
            <span className="text-xs font-semibold max-w-[200px] truncate">
              {selectedDeletableLabel}
            </span>
            {focusTarget?.type === 'point' &&
              state.points[focusTarget.index]?.textOffset &&
              (state.points[focusTarget.index].textOffset?.dx !== 0 ||
                state.points[focusTarget.index].textOffset?.dy !== 0) && (
                <button
                  type="button"
                  onClick={() => resetSingleTextPosition(focusTarget.index)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/12 text-white text-[11px] font-semibold hover:bg-white/22 transition-colors whitespace-nowrap cursor-pointer"
                  title="Reset this text box position to automatic"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset Pos
                </button>
              )}
            <button
              type="button"
              onClick={() => onDeleteItem(focusTarget)}
              disabled={!canDeleteSelected}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E11D48] text-white text-[11px] font-bold hover:bg-[#BE123C] disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer"
              title="Delete selected item from canvas (Delete key)"
            >
              <Trash2 className="w-3 h-3" />
              Delete {itemUnitSingular}
            </button>
          </div>
        ) : (
          <div className="pointer-events-auto hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/92 backdrop-blur border border-[#DCE4FA] text-[11.5px] text-[#485673] shadow-xs">
            <span className="font-mono font-semibold text-[#0B1A5C] tabular-nums">
              {dims.width} × {dims.height}px
            </span>
            <span aria-hidden="true">·</span>
            <span>Drag text, anchors, or badges (hold Shift for straight line)</span>
          </div>
        )}

        <div className="pointer-events-auto ml-auto flex items-center gap-1 p-1 rounded-lg bg-white/95 backdrop-blur border border-[#DCE4FA] shadow-xs">
          <button
            type="button"
            onClick={() =>
              setManualZoom((z) => Math.max(0.25, Number(((z ?? fitScale) - 0.15).toFixed(2))))
            }
            className="p-1.5 rounded-md text-[#485673] hover:text-[#0B0F14] hover:bg-[#EEF2FF] transition-colors cursor-pointer"
            title="Zoom out (Ctrl/Cmd -)"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setManualZoom(null)}
            className="px-2 py-1 rounded-md font-mono text-[11.5px] font-semibold tabular-nums text-[#0B1A5C] hover:bg-[#EEF2FF] transition-colors whitespace-nowrap cursor-pointer"
            title="Fit to screen (Ctrl/Cmd 0 · Pinch or Ctrl+Scroll to zoom)"
          >
            {Math.round(effectiveScale * 100)}%
          </button>
          <button
            type="button"
            onClick={() =>
              setManualZoom((z) => Math.min(3.0, Number(((z ?? fitScale) + 0.15).toFixed(2))))
            }
            className="p-1.5 rounded-md text-[#485673] hover:text-[#0B0F14] hover:bg-[#EEF2FF] transition-colors cursor-pointer"
            title="Zoom in (Ctrl/Cmd +)"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setManualZoom(null)}
            className="p-1.5 rounded-md text-[#485673] hover:text-[#0B0F14] hover:bg-[#EEF2FF] transition-colors cursor-pointer"
            title="Fit canvas (Ctrl/Cmd 0 · Ctrl/Cmd 1 for 100%)"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
