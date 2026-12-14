import type { Category, CustomSiteInput, PriceModel, Site, SiteOverride } from '../types/site';
import { CATEGORIES } from './sites';
import { isValidHttpsUrl, normalizeHttpsUrl, slugify } from './url';

export const SAVED_SLUGS_KEY = 'booktab_saved_slugs';
export const CUSTOM_SITES_KEY = 'booktab_custom_sites';
export const NOTES_KEY = 'booktab_site_notes';
export const CUSTOM_CATEGORIES_KEY = 'curiotab_custom_categories';
export const CUSTOM_TAGS_KEY = 'curiotab_custom_tags';
export const SITE_OVERRIDES_KEY = 'curiotab_site_overrides';
export const DEFAULTS_CLEARED_KEY = 'curiotab_defaults_cleared';
export const HIDDEN_SLUGS_KEY = 'curiotab_hidden_slugs';

export function loadSavedSlugs(): string[] {
  try {
    const raw = localStorage.getItem(SAVED_SLUGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function persistSavedSlugs(slugs: string[]): void {
  try {
    localStorage.setItem(SAVED_SLUGS_KEY, JSON.stringify(Array.from(new Set(slugs))));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSiteNotes(): Record<string, string> {
  try {
    const raw = localStorage.getItem(NOTES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function persistSiteNotes(notes: Record<string, string>): void {
  try {
    localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCustomSites(): Site[] {
  try {
    const raw = localStorage.getItem(CUSTOM_SITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is Site =>
        Boolean(item && typeof item.slug === 'string' && typeof item.url === 'string'),
    );
  } catch {
    return [];
  }
}

export function persistCustomSites(sites: Site[]): void {
  try {
    localStorage.setItem(CUSTOM_SITES_KEY, JSON.stringify(sites));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCustomCategories(): Category[] {
  try {
    const raw = localStorage.getItem(CUSTOM_CATEGORIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is Category =>
        Boolean(item && typeof item.id === 'string' && typeof item.label === 'string'),
    );
  } catch {
    return [];
  }
}

export function persistCustomCategories(categories: Category[]): void {
  try {
    localStorage.setItem(CUSTOM_CATEGORIES_KEY, JSON.stringify(categories));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCustomTags(): string[] {
  try {
    const raw = localStorage.getItem(CUSTOM_TAGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function persistCustomTags(tags: string[]): void {
  try {
    localStorage.setItem(CUSTOM_TAGS_KEY, JSON.stringify(Array.from(new Set(tags))));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSiteOverrides(): Record<string, SiteOverride> {
  try {
    const raw = localStorage.getItem(SITE_OVERRIDES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function persistSiteOverrides(overrides: Record<string, SiteOverride>): void {
  try {
    localStorage.setItem(SITE_OVERRIDES_KEY, JSON.stringify(overrides));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadDefaultsCleared(): boolean {
  try {
    return localStorage.getItem(DEFAULTS_CLEARED_KEY) === '1';
  } catch {
    return false;
  }
}

export function persistDefaultsCleared(cleared: boolean): void {
  try {
    if (cleared) {
      localStorage.setItem(DEFAULTS_CLEARED_KEY, '1');
    } else {
      localStorage.removeItem(DEFAULTS_CLEARED_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function loadHiddenSlugs(): string[] {
  try {
    const raw = localStorage.getItem(HIDDEN_SLUGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function persistHiddenSlugs(slugs: string[]): void {
  try {
    localStorage.setItem(HIDDEN_SLUGS_KEY, JSON.stringify(Array.from(new Set(slugs))));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearAllAddedData(clearDefaults = false): void {
  try {
    localStorage.removeItem(CUSTOM_SITES_KEY);
    localStorage.removeItem(SAVED_SLUGS_KEY);
    localStorage.removeItem(NOTES_KEY);
    localStorage.removeItem(CUSTOM_CATEGORIES_KEY);
    localStorage.removeItem(CUSTOM_TAGS_KEY);
    localStorage.removeItem(SITE_OVERRIDES_KEY);
    localStorage.removeItem(HIDDEN_SLUGS_KEY);
    if (clearDefaults) {
      localStorage.setItem(DEFAULTS_CLEARED_KEY, '1');
    }
  } catch {
    // Ignore storage quota errors
  }
}

const VALID_CATEGORIES = new Set(CATEGORIES.map((c) => c.id));
const VALID_PRICE_MODELS = new Set<PriceModel>([
  'free',
  'freemium',
  'paid',
  'donation',
  'open-source',
]);

export function createCustomSite(
  input: CustomSiteInput,
  existingSlugs: Set<string>,
  validCategoryIds?: Set<string>,
): { site?: Site; error?: string } {
  const name = input.name.trim();
  if (!name) {
    return { error: 'Add a title so you can find this site later.' };
  }
  if (name.length > 80) {
    return { error: 'Title must be 80 characters or fewer.' };
  }

  const normalizedUrl = normalizeHttpsUrl(input.url);
  if (!isValidHttpsUrl(normalizedUrl)) {
    return { error: 'Enter a valid web address starting with https://.' };
  }

  const baseSlug = slugify(name) || 'custom-site';
  let slug = baseSlug;
  let counter = 2;
  while (existingSlugs.has(slug)) {
    slug = `${baseSlug.slice(0, 52)}-${counter}`;
    counter += 1;
  }

  const allowedCats = validCategoryIds ?? VALID_CATEGORIES;
  const category =
    input.category && allowedCats.has(input.category) ? input.category : 'utilities';
  const priceModel: PriceModel =
    input.priceModel && VALID_PRICE_MODELS.has(input.priceModel) ? input.priceModel : 'free';

  const rawDescription = (input.description ?? '').trim();
  const description = rawDescription
    ? rawDescription.slice(0, 160)
    : 'Saved custom resource added to CurioTab.';

  const tags = (input.tags ?? [])
    .map((t) => t.trim().toLowerCase().slice(0, 24))
    .filter(Boolean)
    .slice(0, 3);

  const note = (input.note ?? '').trim().slice(0, 280);
  const screenshot = (input.screenshot ?? '').trim();
  const today = new Date().toISOString().slice(0, 10);

  return {
    site: {
      slug,
      name,
      url: normalizedUrl,
      description,
      category,
      priceModel,
      tags,
      collections: [],
      screenshot: screenshot && isValidHttpsUrl(screenshot) ? screenshot : undefined,
      addedAt: today,
      isCustom: true,
      note: note || undefined,
    },
  };
}

export function exportSitesAsDefaultJson(sites: Site[]): string {
  const cleanSites = sites.map((s) => ({
    slug: s.slug,
    name: s.name,
    url: s.url,
    description: s.description.slice(0, 160),
    category: s.category,
    priceModel: s.priceModel,
    tags: s.tags.slice(0, 3),
    collections: s.collections ?? [],
    ...(s.screenshot ? { screenshot: s.screenshot } : {}),
    addedAt: s.addedAt,
    ...(s.note ? { note: s.note } : {}),
  }));

  return JSON.stringify(
    {
      version: 1,
      generatedAt: new Date().toISOString().slice(0, 10),
      source: 'CurioTab Export',
      sites: cleanSites,
    },
    null,
    2,
  );
}
