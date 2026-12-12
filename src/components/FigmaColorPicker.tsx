import React, { useEffect, useRef, useState } from 'react';
import { Pipette, Copy, Check, Plus, X } from 'lucide-react';
import {
  hexToHsl,
  hexToHsv,
  hexToRgb,
  hslToHex,
  hsvToHex,
  isValidHex,
  normalizeHex,
  rgbToHex,
} from '../engine/colorEngine';

type ColorFormat = 'HEX' | 'RGB' | 'HSL' | 'HSB';

interface EyeDropperCtor {
  new (): { open: () => Promise<{ sRGBHex: string }> };
}

interface Props {
  hex: string;
  alpha?: number; // 0..100
  showAlpha?: boolean;
  onChange: (nextHex: string, nextAlpha?: number) => void;
  savedSwatches?: string[];
  onSaveSwatch?: (hex: string) => void;
  onRemoveSwatch?: (hex: string) => void;
  compact?: boolean;
  label?: string;
}

export function FigmaColorPicker({
  hex,
  alpha = 100,
  showAlpha = true,
  onChange,
  savedSwatches = [],
  onSaveSwatch,
  onRemoveSwatch,
  compact = false,
  label,
}: Props) {
  const safeHex = normalizeHex(hex, '#2F5BFF');
  const safeAlpha = Math.max(0, Math.min(100, Math.round(alpha)));

  const [expanded, setExpanded] = useState(!compact);
  const [format, setFormat] = useState<ColorFormat>('HEX');
  const [hexDraft, setHexDraft] = useState(safeHex.replace('#', ''));
  const [hsv, setHsv] = useState(() => hexToHsv(safeHex));
  const [copied, setCopied] = useState(false);

  const svRef = useRef<HTMLDivElement | null>(null);
  const hueRef = useRef<HTMLDivElement | null>(null);
  const alphaRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const norm = normalizeHex(hex, '#2F5BFF');
    setHexDraft(norm.replace('#', ''));
    const nextHsv = hexToHsv(norm);
    setHsv((prev) => ({
      h: nextHsv.s === 0 || nextHsv.v === 0 ? prev.h : nextHsv.h,
      s: nextHsv.s,
      v: nextHsv.v,
    }));
  }, [hex]);

  const rgb = hexToRgb(safeHex);
  const hsl = hexToHsl(safeHex);
  const huePureHex = hsvToHex(hsv.h, 100, 100);

  const commitHsv = (h: number, s: number, v: number) => {
    const ch = Math.max(0, Math.min(360, Math.round(h)));
    const cs = Math.max(0, Math.min(100, Math.round(s)));
    const cv = Math.max(0, Math.min(100, Math.round(v)));
    setHsv({ h: ch, s: cs, v: cv });
    const nextHex = hsvToHex(ch, cs, cv);
    setHexDraft(nextHex.replace('#', ''));
    onChange(nextHex, safeAlpha);
  };

  const updateSvFromClient = (clientX: number, clientY: number) => {
    const el = svRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    commitHsv(hsv.h, x * 100, (1 - y) * 100);
  };

  const handleSvPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    updateSvFromClient(e.clientX, e.clientY);
  };

  const handleSvPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.buttons !== 1) return;
    updateSvFromClient(e.clientX, e.clientY);
  };

  const updateHueFromClient = (clientX: number) => {
    const el = hueRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    commitHsv(x * 359, hsv.s, hsv.v);
  };

  const handleHuePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    updateHueFromClient(e.clientX);
  };

  const handleHuePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.buttons !== 1) return;
    updateHueFromClient(e.clientX);
  };

  const updateAlphaFromClient = (clientX: number) => {
    const el = alphaRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    onChange(safeHex, Math.round(x * 100));
  };

  const handleAlphaPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    updateAlphaFromClient(e.clientX);
  };

  const handleAlphaPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.buttons !== 1) return;
    updateAlphaFromClient(e.clientX);
  };

  const eyeDropperCtor =
    typeof window !== 'undefined'
      ? (window as unknown as { EyeDropper?: EyeDropperCtor }).EyeDropper
      : undefined;

  const handleEyeDropper = async () => {
    if (!eyeDropperCtor) return;
    try {
      const picker = new eyeDropperCtor();
      const res = await picker.open();
      if (res?.sRGBHex) {
        onChange(normalizeHex(res.sRGBHex), safeAlpha);
      }
    } catch {
      // user cancelled eyedropper
    }
  };

  const handleCopyHex = async () => {
    try {
      await navigator.clipboard.writeText(safeHex);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="space-y-2.5">
      {/* Fill Row: [Swatch] [HEX] [Alpha %] */}
      <div className="flex items-center gap-1.5">
        {label && (
          <span className="text-[11px] font-semibold text-[#485673] mr-auto truncate">
            {label}
          </span>
        )}
        <div className="flex items-center flex-1 min-w-0 rounded-lg border border-[#DCE4FA] bg-white overflow-hidden focus-within:border-[#2F5BFF] focus-within:ring-2 focus-within:ring-[#2F5BFF]/15">
          <button
            type="button"
            onClick={() => compact && setExpanded((v) => !v)}
            className="relative h-8 w-8 shrink-0 border-r border-[#E6ECFA] canvas-checkerboard cursor-pointer"
            title={compact ? 'Toggle color picker' : safeHex}
          >
            <span
              className="absolute inset-0"
              style={{ backgroundColor: safeHex, opacity: safeAlpha / 100 }}
            />
          </button>

          <span className="pl-2 text-[11px] font-mono text-[#94A3B8] select-none">#</span>
          <input
            type="text"
            value={hexDraft}
            maxLength={6}
            onChange={(e) => {
              const raw = e.target.value.replace(/[^0-9a-fA-F]/g, '').toUpperCase();
              setHexDraft(raw);
              if (isValidHex(raw)) {
                onChange(normalizeHex(raw), safeAlpha);
              }
            }}
            onBlur={() => setHexDraft(safeHex.replace('#', ''))}
            aria-label="HEX color code"
            className="w-full min-w-0 px-1 py-1.5 text-xs font-mono font-semibold uppercase text-[#0B0F14] focus:outline-none"
          />

          {showAlpha && (
            <div className="flex items-center border-l border-[#E6ECFA] px-1.5 bg-[#FAFBFD] shrink-0">
              <input
                type="number"
                min={5}
                max={100}
                value={safeAlpha}
                onChange={(e) => {
                  const v = Math.max(5, Math.min(100, Number(e.target.value) || 100));
                  onChange(safeHex, v);
                }}
                aria-label="Opacity percentage"
                className="w-9 py-1 text-right text-[11px] font-mono font-semibold tabular-nums text-[#0B1A5C] bg-transparent focus:outline-none"
              />
              <span className="text-[10.5px] font-mono text-[#6E7C99] pl-0.5">%</span>
            </div>
          )}
        </div>
      </div>

      {/* Expandable 2D Saturation-Brightness + Hue + Alpha + Format Selector */}
      {expanded && (
        <div className="rounded-xl border border-[#DCE4FA] bg-white p-3 space-y-3 shadow-xs">
          {/* 2D Saturation x Value Square */}
          <div
            ref={svRef}
            onPointerDown={handleSvPointerDown}
            onPointerMove={handleSvPointerMove}
            className="relative h-36 w-full rounded-lg overflow-hidden cursor-crosshair select-none touch-none border border-black/10"
            style={{ backgroundColor: huePureHex }}
          >
            <div
              className="absolute inset-0"
              style={{ background: 'linear-gradient(to right, #FFFFFF, transparent)' }}
            />
            <div
              className="absolute inset-0"
              style={{ background: 'linear-gradient(to top, #000000, transparent)' }}
            />
            <div
              className="pointer-events-none absolute h-4 w-4 -ml-2 -mt-2 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgba(11,15,20,0.55)]"
              style={{
                left: `${hsv.s}%`,
                top: `${100 - hsv.v}%`,
                backgroundColor: safeHex,
              }}
            />
          </div>

          {/* Eyedropper + Hue & Opacity Sliders */}
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1 shrink-0">
              {eyeDropperCtor && (
                <button
                  type="button"
                  onClick={handleEyeDropper}
                  className="h-7 w-7 flex items-center justify-center rounded-md border border-[#DCE4FA] text-[#485673] hover:text-[#0B0F14] hover:border-[#2F5BFF] transition-colors cursor-pointer"
                  title="Pick color from screen (Eyedropper)"
                >
                  <Pipette className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={handleCopyHex}
                className="h-7 w-7 flex items-center justify-center rounded-md border border-[#DCE4FA] text-[#485673] hover:text-[#0B0F14] hover:border-[#2F5BFF] transition-colors cursor-pointer"
                title="Copy HEX code"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>

            <div className="flex-1 space-y-2">
              {/* Hue Spectrum Bar */}
              <div
                ref={hueRef}
                onPointerDown={handleHuePointerDown}
                onPointerMove={handleHuePointerMove}
                className="relative h-3 w-full rounded-full cursor-pointer select-none touch-none border border-black/10"
                style={{
                  background:
                    'linear-gradient(to right, #FF0000 0%, #FFFF00 17%, #00FF00 33%, #00FFFF 50%, #0000FF 67%, #FF00FF 83%, #FF0000 100%)',
                }}
              >
                <div
                  className="pointer-events-none absolute top-1/2 -translate-y-1/2 -ml-2 h-4 w-4 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgba(11,15,20,0.4)]"
                  style={{
                    left: `${(hsv.h / 360) * 100}%`,
                    backgroundColor: huePureHex,
                  }}
                />
              </div>

              {/* Opacity / Alpha Bar */}
              {showAlpha && (
                <div
                  ref={alphaRef}
                  onPointerDown={handleAlphaPointerDown}
                  onPointerMove={handleAlphaPointerMove}
                  className="relative h-3 w-full rounded-full cursor-pointer select-none touch-none border border-black/10 canvas-checkerboard overflow-visible"
                >
                  <div
                    className="absolute inset-0 rounded-full"
                    style={{
                      background: `linear-gradient(to right, transparent 0%, ${safeHex} 100%)`,
                    }}
                  />
                  <div
                    className="pointer-events-none absolute top-1/2 -translate-y-1/2 -ml-2 h-4 w-4 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgba(11,15,20,0.4)]"
                    style={{
                      left: `${safeAlpha}%`,
                      backgroundColor: safeHex,
                    }}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Color Format Switcher: HEX | RGB | HSL | HSB */}
          <div className="flex items-center gap-1.5">
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as ColorFormat)}
              aria-label="Color format"
              className="h-7 px-1.5 text-[11px] font-mono font-bold rounded-md border border-[#DCE4FA] bg-[#F7F9FF] text-[#0B1A5C] focus:outline-none focus:border-[#2F5BFF] cursor-pointer"
            >
              <option value="HEX">HEX</option>
              <option value="RGB">RGB</option>
              <option value="HSL">HSL</option>
              <option value="HSB">HSB</option>
            </select>

            {format === 'HEX' && (
              <input
                type="text"
                value={hexDraft}
                maxLength={6}
                onChange={(e) => {
                  const raw = e.target.value.replace(/[^0-9a-fA-F]/g, '').toUpperCase();
                  setHexDraft(raw);
                  if (isValidHex(raw)) onChange(normalizeHex(raw), safeAlpha);
                }}
                className="flex-1 h-7 px-2 text-xs font-mono font-semibold uppercase rounded-md border border-[#DCE4FA] text-[#0B0F14] focus:outline-none focus:border-[#2F5BFF]"
              />
            )}

            {format === 'RGB' && (
              <div className="flex-1 grid grid-cols-3 gap-1">
                {(['r', 'g', 'b'] as const).map((ch) => (
                  <input
                    key={ch}
                    type="number"
                    min={0}
                    max={255}
                    value={rgb[ch]}
                    onChange={(e) => {
                      const val = Math.max(0, Math.min(255, Number(e.target.value) || 0));
                      const next = { ...rgb, [ch]: val };
                      onChange(rgbToHex(next.r, next.g, next.b), safeAlpha);
                    }}
                    title={ch.toUpperCase()}
                    className="w-full h-7 px-1 text-center text-[11px] font-mono font-semibold tabular-nums rounded-md border border-[#DCE4FA] focus:outline-none focus:border-[#2F5BFF]"
                  />
                ))}
              </div>
            )}

            {format === 'HSL' && (
              <div className="flex-1 grid grid-cols-3 gap-1">
                <input
                  type="number"
                  min={0}
                  max={360}
                  value={Math.round(hsl.h)}
                  onChange={(e) =>
                    onChange(hslToHex(Number(e.target.value) || 0, hsl.s, hsl.l), safeAlpha)
                  }
                  title="Hue (0-360)"
                  className="w-full h-7 px-1 text-center text-[11px] font-mono font-semibold tabular-nums rounded-md border border-[#DCE4FA]"
                />
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={Math.round(hsl.s)}
                  onChange={(e) =>
                    onChange(hslToHex(hsl.h, Number(e.target.value) || 0, hsl.l), safeAlpha)
                  }
                  title="Saturation %"
                  className="w-full h-7 px-1 text-center text-[11px] font-mono font-semibold tabular-nums rounded-md border border-[#DCE4FA]"
                />
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={Math.round(hsl.l)}
                  onChange={(e) =>
                    onChange(hslToHex(hsl.h, hsl.s, Number(e.target.value) || 0), safeAlpha)
                  }
                  title="Lightness %"
                  className="w-full h-7 px-1 text-center text-[11px] font-mono font-semibold tabular-nums rounded-md border border-[#DCE4FA]"
                />
              </div>
            )}

            {format === 'HSB' && (
              <div className="flex-1 grid grid-cols-3 gap-1">
                <input
                  type="number"
                  min={0}
                  max={360}
                  value={hsv.h}
                  onChange={(e) => commitHsv(Number(e.target.value) || 0, hsv.s, hsv.v)}
                  title="Hue (0-360)"
                  className="w-full h-7 px-1 text-center text-[11px] font-mono font-semibold tabular-nums rounded-md border border-[#DCE4FA]"
                />
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={hsv.s}
                  onChange={(e) => commitHsv(hsv.h, Number(e.target.value) || 0, hsv.v)}
                  title="Saturation %"
                  className="w-full h-7 px-1 text-center text-[11px] font-mono font-semibold tabular-nums rounded-md border border-[#DCE4FA]"
                />
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={hsv.v}
                  onChange={(e) => commitHsv(hsv.h, hsv.s, Number(e.target.value) || 0)}
                  title="Brightness %"
                  className="w-full h-7 px-1 text-center text-[11px] font-mono font-semibold tabular-nums rounded-md border border-[#DCE4FA]"
                />
              </div>
            )}
          </div>

          {/* Document Swatches */}
          {onSaveSwatch && (
            <div className="pt-2 border-t border-[#EEF2FF] space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-semibold text-[#5B6987]">
                  Saved Document Colors
                </span>
                <button
                  type="button"
                  onClick={() => onSaveSwatch(safeHex)}
                  className="inline-flex items-center gap-0.5 text-[10.5px] font-semibold text-[#2F5BFF] hover:text-[#0B1A5C] cursor-pointer"
                  title="Save active color to document palette"
                >
                  <Plus className="w-3 h-3" />
                  Save
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {savedSwatches.map((sw) => (
                  <div key={sw} className="group relative">
                    <button
                      type="button"
                      onClick={() => onChange(sw, safeAlpha)}
                      className={`h-6 w-6 rounded-md border transition-transform hover:scale-110 cursor-pointer ${
                        normalizeHex(sw) === safeHex
                          ? 'border-[#2F5BFF] ring-2 ring-[#2F5BFF]/30'
                          : 'border-black/15'
                      }`}
                      style={{ backgroundColor: sw }}
                      title={sw}
                    />
                    {onRemoveSwatch && savedSwatches.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onRemoveSwatch(sw)}
                        className="hidden group-hover:flex absolute -top-1.5 -right-1.5 h-3.5 w-3.5 items-center justify-center rounded-full bg-[#0B0F14] text-white cursor-pointer"
                        title="Remove swatch"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
