import categoriesJson from '../../data/categories.json';
import defaultSitesJson from '../../data/default-sites.json';
import type {
  Category,
  Collection,
  DuplicateGroup,
  PriceModel,
  Site,
  SortOption,
} from '../types/site';
import { extractDomain } from './url';

export const CATEGORIES: Category[] = categoriesJson.categories;
export const COLLECTIONS: Collection[] = categoriesJson.collections ?? [];

export const DEFAULT_SITES: Site[] = defaultSitesJson.sites.map((raw) => ({
  slug: raw.slug,
  name: raw.name,
  url: raw.url,
  description: raw.description,
  category: raw.category,
  priceModel: raw.priceModel as PriceModel,
  tags: raw.tags ?? [],
  collections: raw.collections ?? [],
  addedAt: raw.addedAt,
  isCustom: false,
}));

export const PRICE_LABELS: Record<PriceModel, string> = {
  free: 'Free',
  freemium: 'Freemium',
  paid: 'Paid',
  donation: 'Donation',
  'open-source': 'Open source',
};

export const PRICE_ORDER: PriceModel[] = ['free', 'open-source', 'freemium', 'donation', 'paid'];

export const CATEGORY_SWATCH_VARS: Record<string, string> = {
  utilities: 'var(--cat-utilities)',
  'tech-hardware': 'var(--cat-tech-hardware)',
  'dev-design': 'var(--cat-dev-design)',
  'maps-geography': 'var(--cat-maps-geography)',
  'security-osint': 'var(--cat-security-osint)',
  'science-data': 'var(--cat-science-data)',
  'education-learning': 'var(--cat-education-learning)',
  'entertainment-arts': 'var(--cat-entertainment-arts)',
};

const CATEGORY_ALIASES: Record<string, string> = {
  design: 'dev-design',
  dev: 'dev-design',
  hardware: 'tech-hardware',
  tech: 'tech-hardware',
  maps: 'maps-geography',
  osint: 'security-osint',
  security: 'security-osint',
  science: 'science-data',
  education: 'education-learning',
  learn: 'education-learning',
  entertainment: 'entertainment-arts',
};

export function getCategorySwatch(categoryId: string): string {
  return CATEGORY_SWATCH_VARS[categoryId] ?? 'var(--bt-accent)';
}

export function resolveCategoryId(raw: string): string {
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned) return '';
  if (CATEGORIES.some((c) => c.id === cleaned)) return cleaned;
  return CATEGORY_ALIASES[cleaned] ?? '';
}

export function getCategoryById(id: string): Category | undefined {
  return CATEGORIES.find((c) => c.id === id);
}

export function getCollectionById(id: string): Collection | undefined {
  return COLLECTIONS.find((c) => c.id === id);
}

interface SearchIndexEntry {
  domain: string;
  haystack: string;
}

const searchIndexCache = new WeakMap<Site, SearchIndexEntry>();

function getSearchEntry(site: Site): SearchIndexEntry {
  let entry = searchIndexCache.get(site);
  if (!entry) {
    const domain = extractDomain(site.url).toLowerCase();
    const haystack = [
      site.name,
      site.description,
      domain,
      ...site.tags,
    ]
      .join('\n')
      .toLowerCase();
    entry = { domain, haystack };
    searchIndexCache.set(site, entry);
  }
  return entry;
}

export function getSiteDomain(site: Site): string {
  return getSearchEntry(site).domain;
}

function hashSlugWithSeed(slug: string, seed: number): number {
  let hash = seed ^ 2166136261;
  for (let i = 0; i < slug.length; i += 1) {
    hash ^= slug.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export interface FilterSitesParams {
  sites: Site[];
  query?: string;
  category?: string;
  collection?: string;
  priceModel?: string;
  tag?: string;
  domain?: string;
  untaggedOnly?: boolean;
  duplicatesOnly?: boolean;
  savedOnly?: boolean;
  savedSet?: Set<string>;
  sort?: SortOption;
  shuffleSeed?: number;
}

export function normalizeUrlForDuplicate(url: string): string {
  return url
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/+$/, '');
}

export function getDuplicateGroups(sites: Site[]): DuplicateGroup[] {
  const byUrl = new Map<string, Site[]>();
  for (const site of sites) {
    const key = normalizeUrlForDuplicate(site.url);
    if (!key) continue;
    const list = byUrl.get(key);
    if (list) {
      list.push(site);
    } else {
      byUrl.set(key, [site]);
    }
  }
  const groups: DuplicateGroup[] = [];
  for (const [normalizedUrl, list] of byUrl.entries()) {
    if (list.length > 1) {
      groups.push({ normalizedUrl, sites: list });
    }
  }
  return groups;
}

export function getDuplicateSlugs(sites: Site[]): Set<string> {
  const slugs = new Set<string>();
  for (const group of getDuplicateGroups(sites)) {
    for (const s of group.sites) {
      slugs.add(s.slug);
    }
  }
  return slugs;
}

export function getDomainCounts(
  sites: Site[],
  limit = 16,
): Array<{ domain: string; count: number }> {
  const counts = new Map<string, number>();
  for (const site of sites) {
    const domain = getSiteDomain(site);
    if (!domain) continue;
    counts.set(domain, (counts.get(domain) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([domain, count]) => ({ domain, count }))
    .sort((a, b) => b.count - a.count || a.domain.localeCompare(b.domain))
    .slice(0, limit);
}

export function getUntaggedCount(sites: Site[]): number {
  let count = 0;
  for (const site of sites) {
    if (site.tags.length === 0) count += 1;
  }
  return count;
}

export function filterAndSortSites({
  sites,
  query = '',
  category = '',
  collection = '',
  priceModel = '',
  tag = '',
  domain = '',
  untaggedOnly = false,
  duplicatesOnly = false,
  savedOnly = false,
  savedSet,
  sort = 'az',
  shuffleSeed = 1,
}: FilterSitesParams): Site[] {
  const normalizedQuery = query.trim().toLowerCase();
  const normalizedTag = tag.trim().toLowerCase();
  const normalizedDomain = domain.trim().toLowerCase();
  const duplicateSlugs = duplicatesOnly ? getDuplicateSlugs(sites) : null;

  const filtered = sites.filter((site) => {
    if (savedOnly && savedSet && !savedSet.has(site.slug)) {
      return false;
    }
    if (untaggedOnly && site.tags.length > 0) {
      return false;
    }
    if (duplicateSlugs && !duplicateSlugs.has(site.slug)) {
      return false;
    }
    if (category && site.category !== category) {
      return false;
    }
    if (collection && !site.collections.includes(collection)) {
      return false;
    }
    if (priceModel && site.priceModel !== priceModel) {
      return false;
    }
    if (normalizedTag && !site.tags.some((t) => t.toLowerCase() === normalizedTag)) {
      return false;
    }
    if (normalizedDomain && getSiteDomain(site) !== normalizedDomain) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    return getSearchEntry(site).haystack.includes(normalizedQuery);
  });

  if (sort === 'shuffle') {
    return [...filtered].sort(
      (a, b) => hashSlugWithSeed(a.slug, shuffleSeed) - hashSlugWithSeed(b.slug, shuffleSeed),
    );
  }

  return [...filtered].sort((a, b) => {
    if (sort === 'newest') {
      const dateCmp = b.addedAt.localeCompare(a.addedAt);
      if (dateCmp !== 0) return dateCmp;
    }
    return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
  });
}

export function getPopularTags(
  sites: Site[],
  limit = 10,
): Array<{ tag: string; count: number }> {
  const counts = new Map<string, number>();
  for (const site of sites) {
    for (const tag of site.tags) {
      const normalized = tag.toLowerCase();
      counts.set(normalized, (counts.get(normalized) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
    .slice(0, limit);
}

export function getRelatedSites(target: Site, allSites: Site[], limit = 4): Site[] {
  const targetTags = new Set(target.tags);
  const targetCollections = new Set(target.collections);

  return allSites
    .filter((s) => s.slug !== target.slug)
    .map((candidate) => {
      let score = 0;
      if (candidate.category === target.category) score += 3;
      for (const tag of candidate.tags) {
        if (targetTags.has(tag)) score += 2;
      }
      for (const col of candidate.collections) {
        if (targetCollections.has(col)) score += 1;
      }
      return { site: candidate, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.site.name.localeCompare(b.site.name))
    .slice(0, limit)
    .map((item) => item.site);
}
