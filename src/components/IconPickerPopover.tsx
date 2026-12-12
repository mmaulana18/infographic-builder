import React, { useMemo, useRef, useState } from 'react';
import { Search, Upload, X, Check, AlertTriangle, Sparkles } from 'lucide-react';
import { CustomIconData, IconId } from '../types/infographic';
import { ICON_CATEGORIES, IconCategory, VECTOR_ICONS } from '../engine/icons';
import {
  applySvgColorMap,
  MAX_RECOLORABLE_SVG_COLORS,
  parseCustomIconSvg,
  validateStrictSvgFile,
} from '../engine/customSvgParser';

interface IconPickerPopoverProps {
  selectedIcon: IconId;
  customIcon?: CustomIconData | null;
  uploadedIcons?: CustomIconData[];
  strokeWidth: number;
  onSelectIcon: (icon: IconId) => void;
  onUploadCustomIcon: (customIcon: CustomIconData) => void;
  onSelectUploadedIcon?: (customIcon: CustomIconData) => void;
  onUpdateCustomIconColor?: (sourceHex: string, nextHex: string) => void;
  onClearCustomIcon: () => void;
  onError: (msg: string) => void;
  onWarn?: (msg: string) => void;
}

/**
 * Compact visual icon trigger + rich searchable popover gallery featuring 87+ categorized
 * vector icons, reusable uploaded SVG icon shelf, strict .svg-only upload, and automatic
 * 5-color detection with lock warnings or per-swatch recoloring.
 */
export const IconPickerPopover: React.FC<IconPickerPopoverProps> = ({
  selectedIcon,
  customIcon,
  uploadedIcons = [],
  strokeWidth,
  onSelectIcon,
  onUploadCustomIcon,
  onSelectUploadedIcon,
  onUpdateCustomIconColor,
  onClearCustomIcon,
  onError,
  onWarn,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | IconCategory>('All');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const activeDef = useMemo(
    () => VECTOR_ICONS.find((ic) => ic.id === selectedIcon) ?? VECTOR_ICONS[0],
    [selectedIcon]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return VECTOR_ICONS.filter((ic) => {
      if (category !== 'All' && ic.category !== category) return false;
      if (!q) return true;
      return (
        ic.label.toLowerCase().includes(q) ||
        ic.id.toLowerCase().includes(q) ||
        ic.category.toLowerCase().includes(q) ||
        ic.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    });
  }, [query, category]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      validateStrictSvgFile(file);
      const text = await file.text();
      const parsed = parseCustomIconSvg(text, file.name);
      onUploadCustomIcon(parsed);
      if (!parsed.isRecolorable) {
        onWarn?.(
          `Complex SVG detected (${parsed.colorCount} colors, max ${MAX_RECOLORABLE_SVG_COLORS}). Original colors are locked and cannot be recolored.`
        );
      }
      // Keep popover open if multi-color/locked so user sees status & swatch controls immediately
      if (parsed.isRecolorable && parsed.colorCount <= 1) {
        setOpen(false);
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Only valid .svg icon files are supported.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const renderCustomPreviewSvg = (iconData: CustomIconData, className = 'h-3.5 w-3.5') => {
    const isLocked = iconData.isRecolorable === false;
    const isMulti = iconData.isRecolorable !== false && (iconData.colorCount ?? 0) > 1;
    let markup = iconData.innerSvg;
    if (isMulti && iconData.colorOverrides && Object.keys(iconData.colorOverrides).length > 0) {
      markup = applySvgColorMap(markup, iconData.detectedColors ?? [], iconData.colorOverrides);
    }
    if (!isLocked && !isMulti) {
      markup = markup.replace(/__DYNAMIC_SW__/g, String(strokeWidth));
    }

    return (
      <svg
        viewBox={`0 0 ${iconData.viewBoxWidth} ${iconData.viewBoxHeight}`}
        className={className}
        fill={isLocked || isMulti ? undefined : iconData.hasStroke ? 'none' : 'currentColor'}
        stroke={isLocked || isMulti ? undefined : iconData.hasStroke ? 'currentColor' : undefined}
        strokeWidth={
          isLocked || isMulti ? undefined : iconData.hasStroke ? strokeWidth : undefined
        }
        dangerouslySetInnerHTML={{ __html: markup }}
      />
    );
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-medium transition cursor-pointer ${
          open
            ? 'border-[#2F5BFF] bg-[#EEF2FF] text-[#0B1A5C]'
            : 'border-[#DCE4FA] bg-white text-[#2E3A52] hover:border-[#2F5BFF]/50'
        }`}
        title="Search icon library or upload custom SVG"
      >
        <span className="flex h-4 w-4 items-center justify-center text-[#0B1A5C]">
          {customIcon ? (
            renderCustomPreviewSvg(customIcon)
          ) : (
            <svg
              viewBox="0 0 24 24"
              className="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {activeDef.paths.map((d, i) => (
                <path key={i} d={d} />
              ))}
            </svg>
          )}
        </span>
        <span className="max-w-[72px] truncate">
          {customIcon ? `${customIcon.name}.svg` : activeDef.label}
        </span>
      </button>

      <input
        ref={fileRef}
        type="file"
        accept=".svg,image/svg+xml"
        onChange={handleFileChange}
        className="hidden"
      />

      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full z-40 mt-1.5 w-[296px] rounded-xl border border-[#DCE4FA] bg-white p-2.5 shadow-xl space-y-2">
            {/* Search & Category Filter Row */}
            <div className="flex items-center gap-1.5">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-[#6E7C99]" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search 87+ icons..."
                  className="w-full rounded-lg border border-[#DCE4FA] bg-[#F8FAFF] pl-6 pr-2 py-1 text-[11px] text-[#0B0F14] focus:border-[#2F5BFF] focus:bg-white focus:outline-none"
                />
              </div>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as 'All' | IconCategory)}
                aria-label="Filter icon category"
                className="rounded-lg border border-[#DCE4FA] bg-[#F8FAFF] px-1.5 py-1 text-[10.5px] font-semibold text-[#0B1A5C] focus:border-[#2F5BFF] focus:outline-none cursor-pointer"
              >
                <option value="All">All ({VECTOR_ICONS.length})</option>
                {ICON_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-md p-1 text-[#6E7C99] hover:bg-[#EEF2FF] hover:text-[#0B0F14] cursor-pointer"
                aria-label="Close icon picker"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Built-in Vector Icon Grid */}
            <div className="grid grid-cols-6 gap-1 max-h-[168px] overflow-y-auto studio-scroll pr-0.5">
              {filtered.map((ic) => {
                const isSelected = !customIcon && ic.id === selectedIcon;
                return (
                  <button
                    key={ic.id}
                    type="button"
                    onClick={() => {
                      onSelectIcon(ic.id);
                      setOpen(false);
                    }}
                    title={`${ic.label} (${ic.category})`}
                    className={`flex flex-col items-center justify-center rounded-lg border p-1.5 transition cursor-pointer ${
                      isSelected
                        ? 'border-[#2F5BFF] bg-[#EEF2FF] text-[#0B1A5C]'
                        : 'border-transparent bg-[#F8FAFF] text-[#2E3A52] hover:border-[#DCE4FA] hover:bg-white'
                    }`}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={strokeWidth}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      {ic.paths.map((d, idx) => (
                        <path key={idx} d={d} />
                      ))}
                    </svg>
                  </button>
                );
              })}
              {filtered.length === 0 && (
                <div className="col-span-6 py-4 text-center text-[11px] text-[#6E7C99]">
                  No icons match "{query}". Upload any custom .svg below.
                </div>
              )}
            </div>

            {/* Project's Reusable Uploaded SVG Icons Shelf */}
            {uploadedIcons.length > 0 && (
              <div className="border-t border-[#EEF2FF] pt-2 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#5B6987]">
                    My Uploaded SVGs ({uploadedIcons.length})
                  </span>
                </div>
                <div className="flex flex-wrap gap-1 max-h-16 overflow-y-auto studio-scroll">
                  {uploadedIcons.map((uIcon) => {
                    const isActive =
                      customIcon &&
                      (customIcon.id ? customIcon.id === uIcon.id : customIcon.name === uIcon.name);
                    return (
                      <button
                        key={uIcon.id ?? uIcon.name}
                        type="button"
                        onClick={() => {
                          if (onSelectUploadedIcon) {
                            onSelectUploadedIcon({ ...uIcon });
                          } else {
                            onUploadCustomIcon({ ...uIcon });
                          }
                          if (uIcon.isRecolorable && uIcon.colorCount <= 1) {
                            setOpen(false);
                          }
                        }}
                        title={`${uIcon.name}.svg (${uIcon.colorCount} ${
                          uIcon.colorCount === 1 ? 'color' : 'colors'
                        }${uIcon.isRecolorable ? '' : ' · Locked'})`}
                        className={`flex items-center gap-1 rounded-md border px-1.5 py-1 text-[10px] font-medium transition cursor-pointer ${
                          isActive
                            ? 'border-[#2F5BFF] bg-[#EEF2FF] text-[#0B1A5C]'
                            : 'border-[#E6ECFA] bg-[#F8FAFF] text-[#2E3A52] hover:border-[#2F5BFF]/50'
                        }`}
                      >
                        <span className="flex h-3.5 w-3.5 items-center justify-center shrink-0">
                          {renderCustomPreviewSvg(uIcon, 'h-3.5 w-3.5')}
                        </span>
                        <span className="max-w-[56px] truncate">{uIcon.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Active Custom SVG Status, 5-Color Warning, & Per-Swatch Recoloring */}
            <div className="border-t border-[#EEF2FF] pt-2 space-y-2">
              {customIcon && (
                <div className="rounded-lg border border-[#DCE4FA] bg-[#F7F9FF] p-2 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[10.5px] text-[#0B1A5C]">
                    <span className="flex items-center gap-1 truncate font-semibold">
                      <Check className="h-3 w-3 shrink-0 text-[#2F5BFF]" />
                      {customIcon.name}.svg
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onClearCustomIcon();
                        setOpen(false);
                      }}
                      className="text-[10px] font-semibold text-rose-600 hover:underline shrink-0 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>

                  {/* Case 1: >5 colors -> Locked Warning */}
                  {customIcon.isRecolorable === false && (
                    <div className="flex items-start gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-2 py-1.5 text-[10px] leading-snug text-amber-900">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600 mt-0.5" />
                      <span>
                        <strong>Color editing locked:</strong> {customIcon.colorCount} colors
                        detected (max {MAX_RECOLORABLE_SVG_COLORS}). Original SVG colors preserved.
                      </span>
                    </div>
                  )}

                  {/* Case 2: 2..5 colors -> Individual Swatch Recoloring */}
                  {customIcon.isRecolorable !== false &&
                    customIcon.detectedColors &&
                    customIcon.detectedColors.length >= 2 && (
                      <div className="space-y-1">
                        <span className="block text-[9.5px] font-semibold text-[#485673]">
                          Multi-color SVG ({customIcon.colorCount}/{MAX_RECOLORABLE_SVG_COLORS}{' '}
                          colors) — Click swatch to recolor:
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {customIcon.detectedColors.map((srcHex) => {
                            const activeHex = customIcon.colorOverrides?.[srcHex] ?? srcHex;
                            return (
                              <label
                                key={srcHex}
                                className="flex items-center gap-1 rounded border border-[#DCE4FA] bg-white px-1 py-0.5 cursor-pointer"
                                title={`Replace ${srcHex}`}
                              >
                                <input
                                  type="color"
                                  value={activeHex}
                                  onChange={(e) =>
                                    onUpdateCustomIconColor?.(srcHex, e.target.value.toUpperCase())
                                  }
                                  className="h-4 w-4 rounded border-0 p-0 cursor-pointer bg-transparent"
                                />
                                <span className="font-mono text-[9px] text-[#485673]">
                                  {activeHex}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}

                  {/* Case 3: 0..1 color -> Monochrome Recolorable */}
                  {customIcon.isRecolorable !== false &&
                    (!customIcon.detectedColors || customIcon.detectedColors.length <= 1) && (
                      <div className="flex items-center gap-1 text-[9.5px] font-semibold text-emerald-700">
                        <Sparkles className="h-3 w-3" />
                        Monochrome SVG · Recolorable + Stroke Editable
                      </div>
                    )}
                </div>
              )}

              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#2F5BFF]/50 bg-[#F2F5FF] px-2.5 py-1.5 text-[11px] font-semibold text-[#0B1A5C] hover:border-[#2F5BFF] hover:bg-[#EEF2FF] transition cursor-pointer"
              >
                <Upload className="h-3 w-3 text-[#2F5BFF]" />
                Upload Custom SVG Icon (.svg only)
              </button>
              <p className="text-[9.5px] leading-tight text-[#6E7C99] text-center">
                SVGs with up to {MAX_RECOLORABLE_SVG_COLORS} colors stay recolorable. Complex SVGs
                keep original colors.
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
