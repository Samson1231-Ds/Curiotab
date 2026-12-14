export type PriceModel = 'free' | 'freemium' | 'paid' | 'donation' | 'open-source';

export interface Category {
  id: string;
  label: string;
  description?: string;
}

export interface Collection {
  id: string;
  title: string;
  description?: string;
}

export interface Site {
  slug: string;
  name: string;
  url: string;
  description: string;
  category: string;
  priceModel: PriceModel;
  tags: string[];
  collections: string[];
  screenshot?: string;
  addedAt: string;
  isCustom?: boolean;
  note?: string;
}

export interface CustomSiteInput {
  name: string;
  url: string;
  description?: string;
  category?: string;
  priceModel?: PriceModel;
  tags?: string[];
  note?: string;
  screenshot?: string;
}

export interface DuplicateGroup {
  normalizedUrl: string;
  sites: Site[];
}

export interface SiteOverride {
  category?: string;
  tags?: string[];
}

export type SortOption = 'az' | 'newest' | 'shuffle';
export type ViewMode = 'gallery' | 'grid' | 'list';
export type ThemePreference = 'system' | 'light' | 'dark';
export type ThemePalette = 'sunlit-paper' | 'sage-linen' | 'warm-honey' | 'amber-clay';
