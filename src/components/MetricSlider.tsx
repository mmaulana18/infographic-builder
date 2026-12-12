import React, { useEffect, useState } from 'react';

interface MetricSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
  /** Optional scale multiplier for display (e.g. 100 to show 0.6..1.4 as 60..140%) */
  displayScale?: number;
  decimals?: number;
  compact?: boolean;
}

/**
 * Reusable metric control pairing a range slider with a direct numeric <input type="number">
 * so users can either scrub smoothly or type exact metric values (angle, font size, spacing, stroke, etc.).
 */
export const MetricSlider: React.FC<MetricSliderProps> = ({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange,
  displayScale = 1,
  decimals = 0,
  compact = false,
}) => {
  const formatDisplay = (v: number) => {
    const scaled = v * displayScale;
    return decimals > 0 ? scaled.toFixed(decimals) : String(Math.round(scaled));
  };

  const [draft, setDraft] = useState<string>(formatDisplay(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft(formatDisplay(value));
    }
  }, [value, focused, displayScale, decimals]);

  const commitValue = (raw: string) => {
    const parsed = parseFloat(raw);
    if (!Number.isFinite(parsed)) {
      setDraft(formatDisplay(value));
      return;
    }
    const unscaled = parsed / displayScale;
    const clamped = Math.max(min, Math.min(max, unscaled));
    const rounded = step < 1 ? Math.round(clamped / step) * step : Math.round(clamped);
    const clean = Number(rounded.toFixed(4));
    onChange(clean);
    setDraft(formatDisplay(clean));
  };

  return (
    <div className={compact ? 'space-y-1' : 'space-y-1.5'}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-[#485673] truncate">{label}</span>
        <div className="flex items-center gap-0.5 shrink-0">
          <input
            type="number"
            value={draft}
            min={min * displayScale}
            max={max * displayScale}
            step={step * displayScale}
            onFocus={(e) => {
              setFocused(true);
              e.target.select();
            }}
            onChange={(e) => {
              const v = e.target.value;
              setDraft(v);
              const parsed = parseFloat(v);
              if (Number.isFinite(parsed)) {
                const unscaled = parsed / displayScale;
                if (unscaled >= min && unscaled <= max) {
                  onChange(Number(unscaled.toFixed(4)));
                }
              }
            }}
            onBlur={() => {
              setFocused(false);
              commitValue(draft);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                commitValue(draft);
                (e.target as HTMLInputElement).blur();
              }
            }}
            aria-label={label}
            className="w-[54px] rounded-md border border-[#DCE4FA] bg-white px-1.5 py-0.5 text-right font-mono text-[11px] font-semibold text-[#0B0F14] tabular-nums focus:border-[#2F5BFF] focus:outline-none"
          />
          {unit && (
            <span className="text-[10px] font-mono text-[#6E7C99] min-w-[14px]">{unit}</span>
          )}
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full accent-[#2F5BFF] h-1.5 cursor-pointer"
      />
    </div>
  );
};
