const ALLOWED_PRICE_MODELS = new Set([
  'free',
  'freemium',
  'paid',
  'donation',
  'open-source',
]);

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export interface SiteEntry {
  slug: string;
  name: string;
  url: string;
  description: string;
  category: string;
  priceModel: string;
  tags?: string[];
  collections?: string[];
  screenshot?: string;
  addedAt: string;
}

export interface CategoriesFile {
  categories: Array<{ id: string; label: string; description?: string }>;
  collections?: Array<{ id: string; title: string; description?: string }>;
}

export interface SitesFile {
  version: number;
  generatedAt: string;
  source?: string;
  sites: SiteEntry[];
}

export function validateSitesData(sitesData: SitesFile, categoriesData: CategoriesFile): string[] {
  const errors: string[] = [];
  const categoryIds = new Set(categoriesData.categories.map((c) => c.id));
  const collectionIds = new Set((categoriesData.collections ?? []).map((c) => c.id));
  const seenSlugs = new Set<string>();

  if (!Array.isArray(sitesData.sites) || sitesData.sites.length === 0) {
    errors.push('default-sites.json must contain at least one site.');
    return errors;
  }

  sitesData.sites.forEach((site, idx) => {
    const label = `sites[${idx}] (${site.slug || site.name || 'unknown'})`;

    if (!site.slug || typeof site.slug !== 'string') {
      errors.push(`${label}: missing slug.`);
    } else {
      if (site.slug.length > 60 || !SLUG_REGEX.test(site.slug)) {
        errors.push(
          `${label}: slug "${site.slug}" must be lowercase alphanumeric with hyphens, max 60 chars.`,
        );
      }
      if (seenSlugs.has(site.slug)) {
        errors.push(`${label}: duplicate slug "${site.slug}".`);
      }
      seenSlugs.add(site.slug);
    }

    if (!site.name || site.name.trim().length === 0 || site.name.length > 80) {
      errors.push(`${label}: name must be 1 to 80 characters.`);
    }

    if (!site.url || !site.url.startsWith('https://')) {
      errors.push(`${label}: url "${site.url}" must start with https://.`);
    } else {
      try {
        new URL(site.url);
      } catch {
        errors.push(`${label}: url "${site.url}" is not a valid URL.`);
      }
    }

    if (!site.description || site.description.trim().length === 0 || site.description.length > 160) {
      errors.push(
        `${label}: description must be 1 to 160 characters (got ${site.description?.length ?? 0}).`,
      );
    }

    if (!categoryIds.has(site.category)) {
      errors.push(`${label}: category "${site.category}" does not exist in categories.json.`);
    }

    if (!ALLOWED_PRICE_MODELS.has(site.priceModel)) {
      errors.push(`${label}: invalid priceModel "${site.priceModel}".`);
    }

    if (site.tags !== undefined) {
      if (!Array.isArray(site.tags) || site.tags.length > 3) {
        errors.push(`${label}: tags must be an array of at most 3 items.`);
      } else {
        for (const tag of site.tags) {
          if (tag !== tag.toLowerCase() || tag.length === 0 || tag.length > 24) {
            errors.push(`${label}: tag "${tag}" must be lowercase and 1 to 24 characters.`);
          }
        }
      }
    }

    if (site.collections !== undefined) {
      if (!Array.isArray(site.collections)) {
        errors.push(`${label}: collections must be an array.`);
      } else {
        for (const col of site.collections) {
          if (!collectionIds.has(col)) {
            errors.push(`${label}: collection "${col}" does not exist in categories.json.`);
          }
        }
      }
    }

    if (!site.addedAt || !ISO_DATE_REGEX.test(site.addedAt)) {
      errors.push(`${label}: addedAt "${site.addedAt}" must be YYYY-MM-DD.`);
    }
  });

  return errors;
}
