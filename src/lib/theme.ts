import type { ThemePalette, ThemePreference } from '../types/site';

const THEME_STORAGE_KEY = 'curiotab_theme';
const LEGACY_THEME_STORAGE_KEY = 'booktab_theme';
const PALETTE_STORAGE_KEY = 'curiotab_palette';

export const THEME_PALETTES: Array<{
  id: ThemePalette;
  label: string;
  description: string;
  swatchLight: string;
  swatchPaper: string;
}> = [
  {
    id: 'sunlit-paper',
    label: 'Sunlit Paper',
    description: 'Warm archival paper & terracotta',
    swatchLight: '#c4532b',
    swatchPaper: '#f6f1e7',
  },
  {
    id: 'sage-linen',
    label: 'Sage Linen',
    description: 'Soft cream linen & botanical sage',
    swatchLight: '#387255',
    swatchPaper: '#f3f4ee',
  },
  {
    id: 'warm-honey',
    label: 'Warm Honey',
    description: 'Sunlit wheat & golden ochre',
    swatchLight: '#b87119',
    swatchPaper: '#f7f1e1',
  },
  {
    id: 'amber-clay',
    label: 'Amber Clay',
    description: 'Rose parchment & spiced clay',
    swatchLight: '#b54942',
    swatchPaper: '#f6efea',
  },
];

export function getStoredTheme(): ThemePreference {
  try {
    const value =
      localStorage.getItem(THEME_STORAGE_KEY) ?? localStorage.getItem(LEGACY_THEME_STORAGE_KEY);
    if (value === 'light' || value === 'dark' || value === 'system') {
      return value;
    }
  } catch {
    // Ignore storage access issues
  }
  return 'system';
}

export function resolveTheme(preference: ThemePreference): 'light' | 'dark' {
  if (preference === 'light' || preference === 'dark') {
    return preference;
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

export function applyTheme(preference: ThemePreference): 'light' | 'dark' {
  const resolved = resolveTheme(preference);
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', resolved);
  }
  try {
    localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Ignore storage access issues
  }
  return resolved;
}

export function getStoredPalette(): ThemePalette {
  try {
    const value = localStorage.getItem(PALETTE_STORAGE_KEY);
    if (
      value === 'sunlit-paper' ||
      value === 'sage-linen' ||
      value === 'warm-honey' ||
      value === 'amber-clay'
    ) {
      return value;
    }
  } catch {
    // Ignore storage access issues
  }
  return 'sunlit-paper';
}

export function applyPalette(palette: ThemePalette): ThemePalette {
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-palette', palette);
  }
  try {
    localStorage.setItem(PALETTE_STORAGE_KEY, palette);
  } catch {
    // Ignore storage access issues
  }
  return palette;
}
