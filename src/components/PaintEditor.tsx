import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ObjectFillStyle, PaintSpec } from '../types/infographic';
import {
  createSolidPaint,
  normalizeHex,
  normalizePaintSpec,
  paintSpecToCss,
} from '../engine/colorEngine';
import { FigmaColorPicker } from './FigmaColorPicker';
import { MetricSlider } from './MetricSlider';

interface PaintEditorProps {
  value: PaintSpec | null | undefined;
  fallbackHex?: string;
  onChange: (next: PaintSpec) => void;
  onReset?: () => void;
  savedSwatches?: string[];
  onSaveSwatch?: (hex: string) => void;
  onRemoveSwatch?: (hex: string) => void;
  label?: string;
  compact?: boolean;
}

const PAINT_STYLE_OPTIONS: Array<{ id: ObjectFillStyle; label: string }> = [
  { id: 'solid', label: 'Solid' },
  { id: 'linear', label: 'Linear Gradient' },
  { id: 'radial', label: 'Radial Gradient' },
];

/**
 * Reusable professional paint editor supporting Solid, Linear Gradient (with angle),
 * and Radial Gradient — powered by the full Figma-style HEX/RGB/HSL/HSB color picker.
 */
export const PaintEditor: React.FC<PaintEditorProps> = ({
  value,
  fallbackHex = '#2F5BFF',
  onChange,
  onReset,
  savedSwatches,
  onSaveSwatch,
  onRemoveSwatch,
  label,
  compact = true,
}) => {
  const [activeStop, setActiveStop] = useState<'start' | 'end'>('start');

  const safeFallback = normalizeHex(fallbackHex, '#2F5BFF');
  const current: PaintSpec = normalizePaintSpec(value) ?? createSolidPaint(safeFallback);

  const handleStyleChange = (style: ObjectFillStyle) => {
    if (style === 'solid') setActiveStop('start');
    onChange({ ...current, style });
  };

  const activeHex =
    current.style !== 'solid' && activeStop === 'end' ? current.endColor : current.color;

  return (
    <div className="space-y-2.5">
      {/* Mode Dropdown + Optional Auto Reset */}
      <div className="flex items-center justify-between gap-2">
        {label ? (
          <span className="text-[11px] font-bold text-[#0B1A5C] truncate">{label}</span>
        ) : (
          <span className="text-[10.5px] font-semibold text-[#5B6987]">Paint Type</span>
        )}
        <div className="flex items-center gap-1.5 shrink-0">
          <select
            value={current.style}
            onChange={(e) => handleStyleChange(e.target.value as ObjectFillStyle)}
            aria-label={label ? `${label} paint style` : 'Paint style'}
            className="px-2 py-1 text-[11px] font-semibold rounded-lg border border-[#DCE4FA] bg-white text-[#0B0F14] focus:border-[#2F5BFF] focus:outline-none cursor-pointer"
          >
            {PAINT_STYLE_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
          {value && onReset && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-0.5 px-1.5 py-1 rounded-lg border border-[#DCE4FA] bg-white text-[10px] font-semibold text-[#5B6987] hover:border-[#2F5BFF] hover:text-[#0B1A5C] cursor-pointer"
              title="Reset to Auto"
            >
              <RotateCcw className="w-3 h-3" />
              Auto
            </button>
          )}
        </div>
      </div>

      {/* Gradient Preview Bar + Start/End Stop Buttons + Angle Slider */}
      {current.style !== 'solid' && (
        <div className="space-y-2 rounded-lg border border-[#DCE4FA] bg-[#F7F9FF] p-2">
          <div
            className="h-5 w-full rounded-md border border-black/10"
            style={{ background: paintSpecToCss(current, safeFallback) }}
          />
          <div className="grid grid-cols-2 gap-1.5">
            {(['start', 'end'] as const).map((stop) => {
              const hexVal = stop === 'start' ? current.color : current.endColor;
              const isSelected = activeStop === stop;
              return (
                <button
                  key={stop}
                  type="button"
                  onClick={() => setActiveStop(stop)}
                  className={`flex items-center gap-1.5 p-1.5 rounded-lg border text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#2F5BFF] bg-white ring-1 ring-[#2F5BFF]/30'
                      : 'border-[#DCE4FA] bg-white/75 hover:bg-white'
                  }`}
                >
                  <span
                    className="h-4 w-4 rounded border border-black/15 shrink-0"
                    style={{ backgroundColor: normalizeHex(hexVal) }}
                  />
                  <div className="min-w-0">
                    <span className="block text-[9.5px] font-semibold text-[#5B6987]">
                      {stop === 'start' ? 'Start' : 'End'}
                    </span>
                    <span className="block text-[10.5px] font-mono font-bold text-[#0B0F14] truncate">
                      {normalizeHex(hexVal)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {current.style === 'linear' && (
            <MetricSlider
              label="Gradient Angle"
              value={current.angle}
              min={0}
              max={360}
              step={1}
              unit="°"
              compact
              onChange={(angle) => onChange({ ...current, angle })}
            />
          )}
        </div>
      )}

      {/* Full Figma Color Picker for Active Stop */}
      <FigmaColorPicker
        hex={activeHex}
        showAlpha={false}
        compact={compact}
        onChange={(nextHex) => {
          if (current.style !== 'solid' && activeStop === 'end') {
            onChange({ ...current, endColor: nextHex });
          } else {
            onChange({ ...current, color: nextHex });
          }
        }}
        savedSwatches={savedSwatches}
        onSaveSwatch={onSaveSwatch}
        onRemoveSwatch={onRemoveSwatch}
      />
    </div>
  );
};
