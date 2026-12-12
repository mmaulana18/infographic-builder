import { TemplateId } from '../types/infographic';

interface Props {
  id: TemplateId;
  active: boolean;
}

/**
 * Crisp geometric vector thumbnails for each of the 12 parametric templates.
 */
export function TemplateThumb({ id, active }: Props) {
  const c1 = active ? '#0B1A5C' : '#334155';
  const c2 = active ? '#2F5BFF' : '#64748B';
  const c3 = active ? '#84DF96' : '#94A3B8';
  const c4 = active ? '#D4F53C' : '#CBD5E1';

  switch (id) {
    case 'pinwheel':
      return (
        <svg viewBox="0 0 64 44" className="w-14 h-10 shrink-0">
          {[0, 72, 144, 216, 288].map((deg, idx) => (
            <path
              key={deg}
              d="M32 22 L38 8 A4 4 0 0 1 43 11 L37 22 Z"
              fill={[c1, c2, c2, c3, c4][idx]}
              transform={`rotate(${deg} 32 22)`}
            />
          ))}
          <circle cx="32" cy="22" r="3.5" fill="#FFFFFF" />
        </svg>
      );
    case 'tiered-stack':
      return (
        <svg viewBox="0 0 64 44" className="w-14 h-10 shrink-0">
          <path d="M12 20 A20 20 0 0 0 52 20 Z" fill={c4} fillOpacity="0.85" />
          <path d="M16 20 A16 16 0 0 0 48 20 Z" fill={c2} fillOpacity="0.82" />
          <circle cx="32" cy="20" r="10" fill={c1} fillOpacity="0.92" />
        </svg>
      );
    case 'timeline':
      return (
        <svg viewBox="0 0 64 44" className="w-14 h-10 shrink-0">
          <line x1="8" y1="22" x2="56" y2="22" stroke={c2} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="14" cy="22" r="4" fill={c1} />
          <rect x="8" y="6" width="12" height="9" rx="2" fill={c1} fillOpacity="0.18" />
          <circle cx="32" cy="22" r="4" fill={c2} />
          <rect x="26" y="29" width="12" height="9" rx="2" fill={c2} fillOpacity="0.2" />
          <circle cx="50" cy="22" r="4" fill={c4} />
          <rect x="44" y="6" width="12" height="9" rx="2" fill={c3} fillOpacity="0.35" />
        </svg>
      );
    case 'roadmap':
      return (
        <svg viewBox="0 0 64 44" className="w-14 h-10 shrink-0">
          <path d="M6 8 H21 L24 13 L21 18 H6 Z" fill={c1} />
          <path d="M23 8 H39 L42 13 L39 18 H23 L26 13 Z" fill={c2} />
          <path d="M41 8 H56 L59 13 L56 18 H41 L44 13 Z" fill={c4} />
          <rect x="6" y="21" width="16" height="16" rx="3" fill={c1} fillOpacity="0.14" />
          <rect x="24" y="21" width="16" height="16" rx="3" fill={c2} fillOpacity="0.14" />
          <rect x="42" y="21" width="16" height="16" rx="3" fill={c3} fillOpacity="0.22" />
        </svg>
      );
    case 'funnel':
      return (
        <svg viewBox="0 0 64 44" className="w-14 h-10 shrink-0">
          <path d="M10 6 H54 L49 16 H15 Z" fill={c1} />
          <path d="M16 18 H48 L43 28 H21 Z" fill={c2} />
          <path d="M22 30 H42 L38 39 H26 Z" fill={c4} />
        </svg>
      );
    case 'steps':
      return (
        <svg viewBox="0 0 64 44" className="w-14 h-10 shrink-0">
          <rect x="6" y="10" width="15" height="24" rx="4" fill={c1} fillOpacity="0.16" />
          <rect x="9" y="13" width="6" height="6" rx="2" fill={c1} />
          <rect x="25" y="10" width="15" height="24" rx="4" fill={c2} fillOpacity="0.16" />
          <rect x="28" y="13" width="6" height="6" rx="2" fill={c2} />
          <rect x="44" y="10" width="15" height="24" rx="4" fill={c3} fillOpacity="0.26" />
          <rect x="47" y="13" width="6" height="6" rx="2" fill={c4} />
        </svg>
      );
    case 'bento':
      return (
        <svg viewBox="0 0 64 44" className="w-14 h-10 shrink-0">
          <rect x="6" y="6" width="24" height="32" rx="4" fill={c1} />
          <rect x="33" y="6" width="25" height="14" rx="4" fill={c2} fillOpacity="0.25" />
          <rect x="33" y="23" width="11" height="15" rx="4" fill={c3} fillOpacity="0.4" />
          <rect x="47" y="23" width="11" height="15" rx="4" fill={c4} />
        </svg>
      );
    case 'quadrant':
      return (
        <svg viewBox="0 0 64 44" className="w-14 h-10 shrink-0">
          <rect x="10" y="6" width="20" height="14" rx="3" fill={c1} fillOpacity="0.85" />
          <rect x="34" y="6" width="20" height="14" rx="3" fill={c2} fillOpacity="0.85" />
          <rect x="10" y="24" width="20" height="14" rx="3" fill={c3} fillOpacity="0.85" />
          <rect x="34" y="24" width="20" height="14" rx="3" fill={c4} />
        </svg>
      );
    case 'bar-chart':
      return (
        <svg viewBox="0 0 64 44" className="w-14 h-10 shrink-0">
          <rect x="9" y="22" width="10" height="16" rx="3" fill={c1} />
          <rect x="22" y="14" width="10" height="24" rx="3" fill={c2} />
          <rect x="35" y="18" width="10" height="20" rx="3" fill={c3} />
          <rect x="48" y="8" width="10" height="30" rx="3" fill={c4} />
        </svg>
      );
    case 'line-chart':
      return (
        <svg viewBox="0 0 64 44" className="w-14 h-10 shrink-0">
          <path d="M8 32 C18 28, 22 14, 32 18 C42 22, 46 8, 56 10 L56 38 L8 38 Z" fill={c2} fillOpacity="0.2" />
          <path d="M8 32 C18 28, 22 14, 32 18 C42 22, 46 8, 56 10" fill="none" stroke={c2} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="32" cy="18" r="3" fill={c1} />
          <circle cx="56" cy="10" r="3" fill={c4} stroke={c1} strokeWidth="1.2" />
        </svg>
      );
    case 'proportion-chart':
      return (
        <svg viewBox="0 0 64 44" className="w-14 h-10 shrink-0">
          <circle cx="22" cy="22" r="12" fill="none" stroke={c1} strokeWidth="6" strokeDasharray="34 45" />
          <circle cx="22" cy="22" r="12" fill="none" stroke={c2} strokeWidth="6" strokeDasharray="24 55" strokeDashoffset="-36" />
          <circle cx="22" cy="22" r="12" fill="none" stroke={c4} strokeWidth="6" strokeDasharray="16 65" strokeDashoffset="-61" />
          <rect x="40" y="12" width="16" height="4" rx="2" fill={c1} />
          <rect x="40" y="20" width="12" height="4" rx="2" fill={c2} />
          <rect x="40" y="28" width="14" height="4" rx="2" fill={c3} />
        </svg>
      );
    case 'versus':
      return (
        <svg viewBox="0 0 64 44" className="w-14 h-10 shrink-0">
          <rect x="6" y="7" width="23" height="10" rx="3" fill={c1} />
          <rect x="35" y="7" width="23" height="10" rx="3" fill={c4} />
          <rect x="6" y="21" width="23" height="7" rx="2" fill={c1} fillOpacity="0.16" />
          <rect x="35" y="21" width="23" height="7" rx="2" fill={c2} fillOpacity="0.16" />
          <rect x="6" y="31" width="23" height="7" rx="2" fill={c1} fillOpacity="0.16" />
          <rect x="35" y="31" width="23" height="7" rx="2" fill={c2} fillOpacity="0.16" />
          <circle cx="32" cy="12" r="5" fill="#0B0F14" />
        </svg>
      );
  }
}
