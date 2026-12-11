// Ajustes de apariencia, guardados en el navegador.
import { IS_TV } from './platform';

export type BackgroundMode = 'fluid' | 'cover' | 'solid';
export type ThemeId = 'apple' | 'minimal' | 'neon' | 'light' | 'custom';

export interface Settings {
  theme: ThemeId;
  background: BackgroundMode;
  solidColor: string;
  /** Desenfoque del fondo en modo "portada", en px */
  bgBlur: number;
  /** Oscurecer el fondo: 0 (nada) a 0.8 */
  bgDim: number;
  textColor: 'light' | 'dark';
  accent: string;
  lyricsFont: string;
  /** Multiplicador del tamaño de la letra */
  lyricsScale: number;
  lyricsAlign: 'left' | 'center';
  lyricsBlur: boolean;
  lyricsSpring: boolean;
  lyricsZoom: boolean;
  lyricsOnly: boolean;
  /** Segundos sin mover el mouse antes de ocultar los controles (0 = nunca) */
  hideAfter: number;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'apple',
  background: 'fluid',
  solidColor: '#0b0b0f',
  bgBlur: 80,
  bgDim: 0.2,
  textColor: 'light',
  accent: '#1ed760',
  lyricsFont: 'system',
  lyricsScale: 1,
  lyricsAlign: 'left',
  lyricsBlur: true,
  lyricsSpring: true,
  lyricsZoom: true,
  lyricsOnly: false,
  hideAfter: 3,
};

export const THEMES: { id: Exclude<ThemeId, 'custom'>; label: string; values: Partial<Settings> }[] = [
  {
    id: 'apple',
    label: 'Apple',
    values: { background: 'fluid', bgDim: 0.2, textColor: 'light', accent: '#1ed760', lyricsFont: 'system', lyricsAlign: 'left' },
  },
  {
    id: 'minimal',
    label: 'Minimal',
    values: { background: 'solid', solidColor: '#0b0b0f', bgDim: 0, textColor: 'light', accent: '#ffffff', lyricsFont: 'inter', lyricsAlign: 'left' },
  },
  {
    id: 'neon',
    label: 'Neón',
    values: { background: 'fluid', bgDim: 0.45, textColor: 'light', accent: '#ff2bd6', lyricsFont: 'space-grotesk', lyricsAlign: 'center' },
  },
  {
    id: 'light',
    label: 'Claro',
    values: { background: 'solid', solidColor: '#f3efe8', bgDim: 0, textColor: 'dark', accent: '#e0245e', lyricsFont: 'playfair', lyricsAlign: 'left' },
  },
];

export interface FontOption {
  id: string;
  label: string;
  /** Nombre en Google Fonts; vacío = fuente del sistema */
  google?: string;
  stack: string;
}

export const FONTS: FontOption[] = [
  { id: 'system', label: 'Sistema', stack: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" },
  { id: 'inter', label: 'Inter', google: 'Inter:wght@500;700;800', stack: "'Inter', sans-serif" },
  { id: 'poppins', label: 'Poppins', google: 'Poppins:wght@500;700;800', stack: "'Poppins', sans-serif" },
  { id: 'montserrat', label: 'Montserrat', google: 'Montserrat:wght@500;700;800', stack: "'Montserrat', sans-serif" },
  { id: 'space-grotesk', label: 'Space Grotesk', google: 'Space+Grotesk:wght@500;700', stack: "'Space Grotesk', sans-serif" },
  { id: 'nunito', label: 'Nunito', google: 'Nunito:wght@600;800', stack: "'Nunito', sans-serif" },
  { id: 'playfair', label: 'Playfair Display', google: 'Playfair+Display:wght@600;800', stack: "'Playfair Display', serif" },
  { id: 'dm-serif', label: 'DM Serif Display', google: 'DM+Serif+Display', stack: "'DM Serif Display', serif" },
  { id: 'bebas', label: 'Bebas Neue', google: 'Bebas+Neue', stack: "'Bebas Neue', sans-serif" },
];

/** En la TV: fondo sin animación, sin desenfoque en la letra y letra más grande (el procesador es más lento). */
const TV_DEFAULTS: Partial<Settings> = {
  background: 'cover',
  lyricsBlur: false,
  lyricsSpring: false,
  lyricsScale: 1.15,
  hideAfter: 6,
};

/** Ajustes iniciales de este dispositivo. */
export function defaultSettings(): Settings {
  return { ...DEFAULT_SETTINGS, ...(IS_TV ? TV_DEFAULTS : {}) };
}

const KEY = 'lyra.settings.v1';

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? sanitize(JSON.parse(raw)) : defaultSettings();
  } catch {
    return defaultSettings();
  }
}

export function saveSettings(s: Settings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* sin almacenamiento */
  }
}

/** Acepta solo campos conocidos con el tipo correcto (útil al importar un archivo). */
export function sanitize(raw: unknown): Settings {
  const out: Settings = { ...DEFAULT_SETTINGS };
  if (!raw || typeof raw !== 'object') return out;
  const r = raw as Record<string, unknown>;
  for (const key of Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[]) {
    if (key in r && typeof r[key] === typeof DEFAULT_SETTINGS[key]) {
      (out as unknown as Record<string, unknown>)[key] = r[key];
    }
  }
  out.lyricsScale = Math.min(1.6, Math.max(0.6, out.lyricsScale));
  out.bgDim = Math.min(0.8, Math.max(0, out.bgDim));
  out.bgBlur = Math.min(200, Math.max(0, out.bgBlur));
  if (!FONTS.some((f) => f.id === out.lyricsFont)) out.lyricsFont = 'system';
  return out;
}

const loaded = new Set<string>();
/** Carga la fuente de Google Fonts la primera vez que se usa. */
export function ensureFont(id: string): string {
  const font = FONTS.find((f) => f.id === id) ?? FONTS[0];
  if (font.google && !loaded.has(font.id)) {
    loaded.add(font.id);
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?family=${font.google}&display=swap`;
    document.head.appendChild(link);
  }
  return font.stack;
}
