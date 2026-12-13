import React from 'react';
import { Plus, Copy, Trash2, ChevronLeft, ChevronRight, Layers } from 'lucide-react';
import { InfographicState } from '../types/infographic';
import { getTemplateMeta } from '../data/presets';

export interface SlideSummary {
  id: string;
  state: InfographicState;
}

interface Props {
  slides: SlideSummary[];
  activeIndex: number;
  onSelectSlide: (index: number) => void;
  onAddSlide: () => void;
  onDuplicateSlide: (index: number) => void;
  onDeleteSlide: (index: number) => void;
}

export function SlideStrip({
  slides,
  activeIndex,
  onSelectSlide,
  onAddSlide,
  onDuplicateSlide,
  onDeleteSlide,
}: Props) {
  const canGoPrev = activeIndex > 0;
  const canGoNext = activeIndex < slides.length - 1;

  return (
    <div className="h-[80px] shrink-0 bg-white border-t border-[#DCE4FA] px-3 py-2 flex items-center gap-2.5 z-20 select-none">
      {/* Slide Counter & Prev/Next Controls */}
      <div className="flex flex-col items-center justify-center gap-1 pr-2.5 border-r border-[#E6ECFA] shrink-0">
        <div className="flex items-center gap-1 text-[10.5px] font-mono font-bold text-[#0B1A5C]">
          <Layers className="w-3 h-3 text-[#2F5BFF]" />
          <span>
            {activeIndex + 1} / {slides.length}
          </span>
        </div>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => canGoPrev && onSelectSlide(activeIndex - 1)}
            disabled={!canGoPrev}
            className="p-1 rounded-md text-[#485673] hover:text-[#0B1A5C] hover:bg-[#EEF2FF] disabled:opacity-30 transition-colors cursor-pointer"
            title="Previous slide"
            aria-label="Previous slide"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => canGoNext && onSelectSlide(activeIndex + 1)}
            disabled={!canGoNext}
            className="p-1 rounded-md text-[#485673] hover:text-[#0B1A5C] hover:bg-[#EEF2FF] disabled:opacity-30 transition-colors cursor-pointer"
            title="Next slide"
            aria-label="Next slide"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Horizontal Slide Cards */}
      <div className="flex-1 flex items-center gap-2 overflow-x-auto studio-scroll py-0.5 min-w-0">
        {slides.map((slide, idx) => {
          const active = idx === activeIndex;
          const meta = getTemplateMeta(slide.state.template);
          const cfg = slide.state.colors;
          let c1 = cfg.gradientStart || '#0B1A5C';
          let c2 = cfg.singleHex || '#2F5BFF';
          let c3 = cfg.gradientEnd || '#D4F53C';
          if (cfg.mode === 'single') {
            c1 = cfg.singleHex || '#2F5BFF';
            c2 = cfg.singleHex || '#2F5BFF';
            c3 = cfg.singleHex || '#2F5BFF';
          } else if (cfg.mode === 'per-item' && cfg.perItemHex.length >= 1) {
            c1 = cfg.perItemHex[0] || '#0B1A5C';
            c2 = cfg.perItemHex[Math.min(1, cfg.perItemHex.length - 1)] || '#2F5BFF';
            c3 = cfg.perItemHex[cfg.perItemHex.length - 1] || '#D4F53C';
          }
          const bg =
            cfg.canvasBg === 'ink'
              ? '#0B0F14'
              : cfg.canvasBg === 'ice'
              ? '#EEF2FF'
              : cfg.canvasBg === 'custom'
              ? cfg.customBgHex || '#FFFFFF'
              : cfg.canvasBg === 'transparent'
              ? '#F8FAFF'
              : '#FFFFFF';

          return (
            <div
              key={slide.id}
              onClick={() => onSelectSlide(idx)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectSlide(idx);
                }
              }}
              className={`group relative w-[144px] h-[58px] shrink-0 rounded-lg border px-2 py-1.5 flex flex-col justify-between text-left transition-all cursor-pointer overflow-hidden ${
                active
                  ? 'border-[#2F5BFF] ring-2 ring-[#2F5BFF]/20 bg-[#F8FAFF]'
                  : 'border-[#DCE4FA] bg-white hover:border-[#94A8DB] hover:bg-[#F8FAFF]/60'
              }`}
              title={`Slide ${idx + 1}: ${slide.state.title || meta.name}`}
            >
              {/* Color palette ribbon preview */}
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1 min-w-0">
                  <span
                    className={`inline-flex items-center justify-center h-4 min-w-[18px] px-1 rounded text-[9.5px] font-mono font-extrabold shrink-0 ${
                      active ? 'bg-[#2F5BFF] text-white' : 'bg-[#EEF2FF] text-[#0B1A5C]'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span className="text-[9.5px] font-bold uppercase tracking-wide text-[#6E7C99] truncate">
                    {meta.name}
                  </span>
                </div>

                {/* Mini palette dots */}
                <div
                  className="flex items-center gap-0.5 px-1 py-0.5 rounded border border-black/8 shrink-0 group-hover:opacity-0 transition-opacity"
                  style={{ background: bg }}
                >
                  <span className="w-1.5 h-1.5 rounded-full" style={{ background: c1 }} />
                  <span className="w-1.5 h-1.5 rounded-full" style={{ background: c2 }} />
                  <span className="w-1.5 h-1.5 rounded-full" style={{ background: c3 }} />
                </div>
              </div>

              {/* Slide title preview */}
              <p className="text-[10.5px] font-bold text-[#0B0F14] truncate leading-tight">
                {slide.state.title?.trim() || `Untitled Slide ${idx + 1}`}
              </p>

              {/* Hover quick actions: Duplicate / Delete */}
              <div className="absolute top-1 right-1 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity bg-white/95 rounded-md p-0.5 shadow-xs border border-[#E6ECFA]">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDuplicateSlide(idx);
                  }}
                  className="p-0.5 rounded text-[#485673] hover:text-[#2F5BFF] hover:bg-[#EEF2FF] transition-colors cursor-pointer"
                  title="Duplicate slide"
                  aria-label={`Duplicate slide ${idx + 1}`}
                >
                  <Copy className="w-3 h-3" />
                </button>
                {slides.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteSlide(idx);
                    }}
                    className="p-0.5 rounded text-[#485673] hover:text-[#DC2626] hover:bg-red-50 transition-colors cursor-pointer"
                    title="Delete slide"
                    aria-label={`Delete slide ${idx + 1}`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {/* Inline Trailing Add Slide Card */}
        <button
          type="button"
          onClick={onAddSlide}
          className="h-[58px] px-3 shrink-0 rounded-lg border border-dashed border-[#B8C6E8] bg-[#F8FAFF] hover:bg-[#EEF2FF] hover:border-[#2F5BFF] text-[#0B1A5C] flex items-center gap-1.5 text-[11px] font-bold transition-colors cursor-pointer"
          title="Add a new slide to this deck"
        >
          <Plus className="w-3.5 h-3.5 text-[#2F5BFF]" />
          <span>Add Slide</span>
        </button>
      </div>

      {/* Right Pinned Primary Action */}
      <div className="flex items-center gap-1.5 pl-2 border-l border-[#E6ECFA] shrink-0">
        <button
          type="button"
          onClick={() => onDuplicateSlide(activeIndex)}
          className="hidden sm:inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-[#DCE4FA] bg-[#F8FAFF] hover:border-[#2F5BFF] hover:text-[#2F5BFF] text-[#0B1A5C] text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap"
          title="Duplicate current slide"
        >
          <Copy className="w-3.5 h-3.5" />
          Duplicate
        </button>
        <button
          type="button"
          onClick={onAddSlide}
          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#0B1A5C] hover:bg-[#2F5BFF] text-white text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap"
          title="Create a new slide"
        >
          <Plus className="w-3.5 h-3.5" />
          New Slide
        </button>
      </div>
    </div>
  );
}
