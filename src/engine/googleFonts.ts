/**
 * Dynamic Google Fonts loader & curated catalog (60+ families + custom Google Font loading).
 * Loads font stylesheets directly from Google Fonts CSS2 API without requiring an API key,
 * and embeds matching @import rules inside exported SVG definitions.
 */

export type GoogleFontCategory = 'Sans Serif' | 'Serif' | 'Display' | 'Slab' | 'Monospace' | 'Editorial';

export interface GoogleFontEntry {
  name: string;
  category: GoogleFontCategory;
  fallback: string;
  /** CSS2 axis spec for Google Fonts URL (omitted for single-weight display faces so CSS2 never 400s). */
  axis?: string;
}

const SANS_ITAL_WGHT = 'ital,wght@0,400;0,500;0,600;0,700;0,800;1,400;1,700';
const SANS_WGHT = 'wght@400;500;600;700;800';
const SERIF_ITAL_WGHT = 'ital,wght@0,400;0,600;0,700;0,800;1,400;1,700';
const MONO_ITAL_WGHT = 'ital,wght@0,400;0,500;0,600;0,700;1,400;1,700';

export const GOOGLE_FONTS_CATALOG: GoogleFontEntry[] = [
  // Sans Serif (Geometric, Neo-Grotesque, Humanist)
  { name: 'Plus Jakarta Sans', category: 'Sans Serif', fallback: 'Inter, system-ui, sans-serif', axis: SANS_ITAL_WGHT },
  { name: 'Inter', category: 'Sans Serif', fallback: 'system-ui, -apple-system, sans-serif', axis: SANS_ITAL_WGHT },
  { name: 'DM Sans', category: 'Sans Serif', fallback: 'Inter, system-ui, sans-serif', axis: SANS_ITAL_WGHT },
  { name: 'Space Grotesk', category: 'Sans Serif', fallback: 'Inter, system-ui, sans-serif', axis: 'wght@400;500;600;700' },
  { name: 'Outfit', category: 'Sans Serif', fallback: 'Inter, system-ui, sans-serif', axis: SANS_WGHT },
  { name: 'Manrope', category: 'Sans Serif', fallback: 'Inter, system-ui, sans-serif', axis: SANS_WGHT },
  { name: 'Poppins', category: 'Sans Serif', fallback: 'Inter, system-ui, sans-serif', axis: SANS_ITAL_WGHT },
  { name: 'Montserrat', category: 'Sans Serif', fallback: 'Inter, system-ui, sans-serif', axis: SANS_ITAL_WGHT },
  { name: 'Sora', category: 'Sans Serif', fallback: 'Inter, system-ui, sans-serif', axis: SANS_WGHT },
  { name: 'Urbanist', category: 'Sans Serif', fallback: 'Inter, system-ui, sans-serif', axis: SANS_ITAL_WGHT },
  { name: 'Work Sans', category: 'Sans Serif', fallback: 'Inter, system-ui, sans-serif', axis: SANS_ITAL_WGHT },
  { name: 'Figtree', category: 'Sans Serif', fallback: 'Inter, system-ui, sans-serif', axis: SANS_ITAL_WGHT },
  { name: 'Be Vietnam Pro', category: 'Sans Serif', fallback: 'Inter, system-ui, sans-serif', axis: SANS_ITAL_WGHT },
  { name: 'Bricolage Grotesque', category: 'Sans Serif', fallback: 'Inter, system-ui, sans-serif', axis: SANS_WGHT },
  { name: 'Onest', category: 'Sans Serif', fallback: 'Inter, system-ui, sans-serif', axis: SANS_WGHT },
  { name: 'Rubik', category: 'Sans Serif', fallback: 'Inter, system-ui, sans-serif', axis: SANS_ITAL_WGHT },
  { name: 'Raleway', category: 'Sans Serif', fallback: 'Inter, system-ui, sans-serif', axis: SANS_ITAL_WGHT },
  { name: 'Nunito', category: 'Sans Serif', fallback: 'Inter, system-ui, sans-serif', axis: SANS_ITAL_WGHT },
  { name: 'Lato', category: 'Sans Serif', fallback: 'Inter, system-ui, sans-serif', axis: 'ital,wght@0,400;0,700;0,900;1,400;1,700' },
  { name: 'Open Sans', category: 'Sans Serif', fallback: 'Inter, system-ui, sans-serif', axis: SANS_ITAL_WGHT },
  { name: 'Roboto', category: 'Sans Serif', fallback: 'Inter, system-ui, sans-serif', axis: 'ital,wght@0,400;0,500;0,700;0,900;1,400;1,700' },
  { name: 'IBM Plex Sans', category: 'Sans Serif', fallback: 'Inter, system-ui, sans-serif', axis: 'ital,wght@0,400;0,500;0,600;0,700;1,400;1,700' },
  { name: 'Lexend', category: 'Sans Serif', fallback: 'Inter, system-ui, sans-serif', axis: SANS_WGHT },
  { name: 'Jost', category: 'Sans Serif', fallback: 'Inter, system-ui, sans-serif', axis: SANS_ITAL_WGHT },
  { name: 'Barlow', category: 'Sans Serif', fallback: 'Inter, system-ui, sans-serif', axis: SANS_ITAL_WGHT },
  { name: 'Archivo', category: 'Sans Serif', fallback: 'Inter, system-ui, sans-serif', axis: SANS_ITAL_WGHT },
  { name: 'Albert Sans', category: 'Sans Serif', fallback: 'Inter, system-ui, sans-serif', axis: SANS_ITAL_WGHT },
  { name: 'Red Hat Display', category: 'Sans Serif', fallback: 'Inter, system-ui, sans-serif', axis: SANS_ITAL_WGHT },
  { name: 'Instrument Sans', category: 'Sans Serif', fallback: 'Inter, system-ui, sans-serif', axis: 'ital,wght@0,400;0,500;0,600;0,700;1,400;1,700' },
  { name: 'Public Sans', category: 'Sans Serif', fallback: 'Inter, system-ui, sans-serif', axis: SANS_ITAL_WGHT },
  { name: 'Geist', category: 'Sans Serif', fallback: 'Inter, system-ui, sans-serif', axis: SANS_WGHT },

  // Editorial & Serif
  { name: 'Playfair Display', category: 'Serif', fallback: 'Georgia, serif', axis: SERIF_ITAL_WGHT },
  { name: 'Merriweather', category: 'Serif', fallback: 'Georgia, serif', axis: 'ital,wght@0,400;0,700;0,900;1,400;1,700' },
  { name: 'Lora', category: 'Serif', fallback: 'Georgia, serif', axis: 'ital,wght@0,400;0,500;0,600;0,700;1,400;1,700' },
  { name: 'DM Serif Display', category: 'Editorial', fallback: 'Georgia, serif', axis: 'ital@0;1' },
  { name: 'Fraunces', category: 'Editorial', fallback: 'Georgia, serif', axis: SERIF_ITAL_WGHT },
  { name: 'Instrument Serif', category: 'Editorial', fallback: 'Georgia, serif', axis: 'ital@0;1' },
  { name: 'Cormorant Garamond', category: 'Editorial', fallback: 'Georgia, serif', axis: 'ital,wght@0,400;0,600;0,700;1,400;1,700' },
  { name: 'Libre Baskerville', category: 'Serif', fallback: 'Georgia, serif', axis: 'ital,wght@0,400;0,700;1,400' },
  { name: 'Source Serif 4', category: 'Serif', fallback: 'Georgia, serif', axis: SERIF_ITAL_WGHT },
  { name: 'Newsreader', category: 'Editorial', fallback: 'Georgia, serif', axis: SERIF_ITAL_WGHT },
  { name: 'Spectral', category: 'Serif', fallback: 'Georgia, serif', axis: SERIF_ITAL_WGHT },
  { name: 'Crimson Pro', category: 'Serif', fallback: 'Georgia, serif', axis: SERIF_ITAL_WGHT },
  { name: 'EB Garamond', category: 'Serif', fallback: 'Georgia, serif', axis: SERIF_ITAL_WGHT },
  { name: 'Bodoni Moda', category: 'Editorial', fallback: 'Georgia, serif', axis: SERIF_ITAL_WGHT },

  // Slab Serif
  { name: 'Roboto Slab', category: 'Slab', fallback: 'Georgia, serif', axis: SANS_WGHT },
  { name: 'Arvo', category: 'Slab', fallback: 'Georgia, serif', axis: 'ital,wght@0,400;0,700;1,400;1,700' },
  { name: 'Bitter', category: 'Slab', fallback: 'Georgia, serif', axis: SERIF_ITAL_WGHT },
  { name: 'Zilla Slab', category: 'Slab', fallback: 'Georgia, serif', axis: 'ital,wght@0,400;0,600;0,700;1,400;1,700' },
  { name: 'Josefin Slab', category: 'Slab', fallback: 'Georgia, serif', axis: 'ital,wght@0,400;0,600;0,700;1,400;1,700' },

  // Display & Condensed
  { name: 'Syne', category: 'Display', fallback: 'Inter, system-ui, sans-serif', axis: SANS_WGHT },
  { name: 'Oswald', category: 'Display', fallback: 'Impact, sans-serif', axis: 'wght@400;500;600;700' },
  { name: 'Bebas Neue', category: 'Display', fallback: 'Impact, sans-serif' },
  { name: 'Anton', category: 'Display', fallback: 'Impact, sans-serif' },
  { name: 'Unbounded', category: 'Display', fallback: 'Inter, system-ui, sans-serif', axis: SANS_WGHT },
  { name: 'Righteous', category: 'Display', fallback: 'Inter, system-ui, sans-serif' },
  { name: 'Barlow Condensed', category: 'Display', fallback: 'Inter, system-ui, sans-serif', axis: 'ital,wght@0,500;0,600;0,700;0,800;1,600' },
  { name: 'Teko', category: 'Display', fallback: 'Impact, sans-serif', axis: 'wght@400;500;600;700' },
  { name: 'Cinzel', category: 'Display', fallback: 'Georgia, serif', axis: 'wght@400;600;700;800' },
  { name: 'Abril Fatface', category: 'Display', fallback: 'Georgia, serif' },

  // Monospace
  { name: 'JetBrains Mono', category: 'Monospace', fallback: 'ui-monospace, monospace', axis: MONO_ITAL_WGHT },
  { name: 'Fira Code', category: 'Monospace', fallback: 'ui-monospace, monospace', axis: 'wght@400;500;600;700' },
  { name: 'IBM Plex Mono', category: 'Monospace', fallback: 'ui-monospace, monospace', axis: MONO_ITAL_WGHT },
  { name: 'Space Mono', category: 'Monospace', fallback: 'ui-monospace, monospace', axis: 'ital,wght@0,400;0,700;1,400;1,700' },
  { name: 'Source Code Pro', category: 'Monospace', fallback: 'ui-monospace, monospace', axis: MONO_ITAL_WGHT },
];

const loadedFontCache = new Set<string>(['Plus Jakarta Sans', 'Inter', 'JetBrains Mono']);

export function normalizeFontName(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

export function buildGoogleFontCssUrl(familyRaw: string): string {
  const name = normalizeFontName(familyRaw);
  if (!name) return '';
  const entry = GOOGLE_FONTS_CATALOG.find(
    (f) => f.name.toLowerCase() === name.toLowerCase()
  );
  const encoded = encodeURIComponent(entry ? entry.name : name).replace(/%20/g, '+');
  if (entry?.axis) {
    return `https://fonts.googleapis.com/css2?family=${encoded}:${entry.axis}&display=swap`;
  }
  return `https://fonts.googleapis.com/css2?family=${encoded}&display=swap`;
}

/**
 * Dynamically injects a Google Fonts <link> stylesheet into document.head (deduplicated).
 * Works for all curated fonts as well as any custom Google Font family name typed by the user.
 */
export function loadGoogleFont(familyRaw: string): void {
  if (typeof document === 'undefined') return;
  const name = normalizeFontName(familyRaw);
  if (!name) return;
  const key = name.toLowerCase();
  if (loadedFontCache.has(key) || loadedFontCache.has(name)) return;

  const href = buildGoogleFontCssUrl(name);
  if (!href) return;

  const existing = document.querySelector(`link[data-gfont="${key}"]`);
  if (!existing) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.setAttribute('data-gfont', key);
    document.head.appendChild(link);
  }
  loadedFontCache.add(key);
}

export function getSvgFontStack(familyRaw: string): string {
  const name = normalizeFontName(familyRaw) || 'Plus Jakarta Sans';
  const entry = GOOGLE_FONTS_CATALOG.find(
    (f) => f.name.toLowerCase() === name.toLowerCase()
  );
  const fallback = entry?.fallback ?? 'Inter, system-ui, sans-serif';
  const safeName = name.replace(/['"]/g, '');
  return `'${safeName}', ${fallback}`;
}

export function getGoogleFontSvgImport(familyRaw: string): string {
  const url = buildGoogleFontCssUrl(familyRaw);
  if (!url) return '';
  return `@import url('${url}');`;
}
