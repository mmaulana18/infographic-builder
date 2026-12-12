import { useState } from 'react';
import { X, Loader2, ArrowRight, Check } from 'lucide-react';
import {
  InfographicState,
  PointItem,
  SeriesRow,
  TemplateId,
  VersusData,
} from '../types/infographic';
import { getTemplateMeta } from '../data/presets';

interface AiResult {
  title: string;
  subtitle: string;
  contextBadge: string;
  sourceNote: string;
  takeaway: string;
  recommendedTemplates: Array<{ templateId: TemplateId; reason: string }>;
  points: PointItem[];
  seriesUnit: string;
  series: SeriesRow[];
  versus: VersusData | null;
}

interface Props {
  open: boolean;
  onClose: () => void;
  onApply: (updater: (prev: InfographicState) => InfographicState) => void;
}

const SAMPLE_PROMPTS = [
  {
    label: '5-Phase Strategy Sample',
    text: '2026 Operational Transformation spans 5 core stages: 1. Workflow Audit (map daily bottlenecks and duplicate handoffs), 2. Unified Data Layer (consolidate finance and inventory reporting into a single source of truth), 3. Approval Automation (cut document review wait times by 65%), 4. Field Enablement (3-week hands-on team onboarding), 5. Monthly KPI Review (track unit cost efficiency and customer satisfaction). Source: Internal Operations Review 2026. Takeaway: Phased automation saves 14 hours per team every week.',
  },
  {
    label: 'Growth Metrics Sample',
    text: 'Digital channel revenue over the past six quarters (in $M): Q1 reached 12.4, Q2 rose to 16.8, Q3 hit 21.5, Q4 surged to 28.9, Q5 held strong at 31.2, and Q6 climbed to 38.6. Mobile checkout drove the sharpest lift after launching one-click payments. Source: Commercial Performance Report 2026.',
  },
];

export function AiExtractModal({ open, onClose, onApply }: Props) {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiResult | null>(null);
  const [selectedTpl, setSelectedTpl] = useState<TemplateId>('pinwheel');

  if (!open) return null;

  const handleExtract = async () => {
    setError(null);
    setLoading(true);
    try {
      const apiBase = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
      const res = await fetch(`${apiBase}/api/ai/extract`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: input }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error(
          'AI Text Extraction requires a Node.js backend with GEMINI_API_KEY (static GitHub Pages hosts the full client-side studio only).'
        );
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Extraction request failed.');
      }
      setResult(data as AiResult);
      if (data.recommendedTemplates?.[0]?.templateId) {
        setSelectedTpl(data.recommendedTemplates[0].templateId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach the extraction service.');
    } finally {
      setLoading(false);
    }
  };

  const handleApplyToCanvas = () => {
    if (!result) return;
    onApply((prev) => ({
      ...prev,
      template: selectedTpl,
      title: result.title || prev.title,
      subtitle: result.subtitle || prev.subtitle,
      contextBadge: result.contextBadge || prev.contextBadge,
      sourceNote: result.sourceNote || prev.sourceNote,
      takeaway: result.takeaway || prev.takeaway,
      points: result.points?.length ? result.points : prev.points,
      seriesUnit: result.seriesUnit || prev.seriesUnit,
      series: result.series?.length ? result.series : prev.series,
      versus: result.versus ? result.versus : prev.versus,
    }));
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0F14]/60 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-white border border-[#DCE4FA] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 bg-[#0B0F14] text-white">
          <div>
            <h2 className="text-base font-bold">AI Text to Infographic</h2>
            <p className="text-xs text-[#9AA8C7]">
              Paste notes, article summaries, or metrics to generate structured content and 3 layout recommendations
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#9AA8C7] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto studio-scroll">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#485673]">Try a quick sample:</span>
            {SAMPLE_PROMPTS.map((sp) => (
              <button
                key={sp.label}
                type="button"
                onClick={() => {
                  setInput(sp.text);
                  setResult(null);
                  setError(null);
                }}
                className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-[#DCE4FA] bg-[#F7F9FF] text-[#0B1A5C] hover:border-[#2F5BFF] transition-colors cursor-pointer"
              >
                {sp.label}
              </button>
            ))}
          </div>

          <textarea
            rows={5}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Paste meeting notes, process steps, comparisons, or metric lists here..."
            className="w-full px-3.5 py-3 text-sm rounded-xl border border-[#DCE4FA] bg-[#FAFBFD] text-[#0B0F14] focus:bg-white focus:outline-none focus:border-[#2F5BFF] focus:ring-2 focus:ring-[#2F5BFF]/15 resize-none"
          />

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleExtract}
              disabled={loading || input.trim().length < 10}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2F5BFF] text-white text-xs font-bold hover:bg-[#1E47E6] disabled:opacity-45 transition-colors cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analyzing structure...
                </>
              ) : (
                <>
                  Extract & Recommend
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>

          {result && (
            <div className="pt-4 border-t border-[#E6ECFA] space-y-4">
              <div className="rounded-xl bg-[#F7F9FF] border border-[#DCE4FA] p-4 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-[#0B0F14]">{result.title}</h3>
                  <span className="font-mono text-[11px] font-semibold text-[#2F5BFF]">
                    {result.points.length} points · {result.series.length} metrics
                  </span>
                </div>
                <p className="text-xs text-[#485673]">{result.subtitle}</p>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-bold text-[#0B1A5C]">
                  Choose 1 of 3 Recommended Templates:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {result.recommendedTemplates.map((rec) => {
                    const tpl = getTemplateMeta(rec.templateId);
                    const active = selectedTpl === rec.templateId;
                    return (
                      <button
                        key={rec.templateId}
                        type="button"
                        onClick={() => setSelectedTpl(rec.templateId)}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          active
                            ? 'border-[#2F5BFF] bg-[#EEF2FF] ring-1 ring-[#2F5BFF]/30'
                            : 'border-[#E6ECFA] bg-white hover:border-[#B8C6E8]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold text-[#0B0F14]">{tpl.name}</span>
                          {active && <Check className="w-3.5 h-3.5 text-[#2F5BFF] shrink-0" />}
                        </div>
                        <p className="text-[11px] text-[#5B6987] mt-1 leading-snug">{rec.reason}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-semibold rounded-xl border border-[#DCE4FA] text-[#485673] hover:text-[#0B0F14] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleApplyToCanvas}
                  className="px-5 py-2.5 text-xs font-extrabold rounded-xl bg-[#D4F53C] text-[#0B0F14] hover:brightness-95 transition-all cursor-pointer"
                >
                  Apply to Canvas
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
