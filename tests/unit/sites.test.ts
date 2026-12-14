import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SITES,
  filterAndSortSites,
  getDomainCounts,
  getDuplicateSlugs,
  getPopularTags,
  getRelatedSites,
  getUntaggedCount,
  resolveCategoryId,
} from '../../src/lib/sites';

describe('sites directory logic', () => {
  it('loads all 53 seeded sites from the Google Doc', () => {
    expect(DEFAULT_SITES.length).toBe(53);
  });

  it('filters by search query across name, description, domain, and tags', () => {
    const byTag = filterAndSortSites({ sites: DEFAULT_SITES, query: 'mercator' });
    expect(byTag.some((s) => s.slug === 'the-true-size')).toBe(true);

    const byDomain = filterAndSortSites({ sites: DEFAULT_SITES, query: 'ifixit.com' });
    expect(byDomain.map((s) => s.slug)).toEqual(['ifixit']);
  });

  it('filters by category and collection', () => {
    const osint = filterAndSortSites({
      sites: DEFAULT_SITES,
      category: 'security-osint',
    });
    expect(osint.length).toBe(5);

    const col = filterAndSortSites({
      sites: DEFAULT_SITES,
      collection: 'osint-security',
    });
    expect(col.length).toBeGreaterThanOrEqual(5);
  });

  it('filters by tag, priceModel, and savedOnly', () => {
    const byTag = filterAndSortSites({ sites: DEFAULT_SITES, tag: 'open-source' });
    expect(byTag.length).toBeGreaterThan(0);
    expect(byTag.every((s) => s.tags.includes('open-source'))).toBe(true);

    const byPrice = filterAndSortSites({ sites: DEFAULT_SITES, priceModel: 'open-source' });
    expect(byPrice.length).toBeGreaterThan(0);
    expect(byPrice.every((s) => s.priceModel === 'open-source')).toBe(true);

    const savedSet = new Set(['ifixit', 'common-tools']);
    const saved = filterAndSortSites({ sites: DEFAULT_SITES, savedOnly: true, savedSet });
    expect(saved.map((s) => s.slug)).toEqual(['common-tools', 'ifixit']);
  });

  it('supports deterministic seeded shuffle and category aliases', () => {
    expect(resolveCategoryId('design')).toBe('dev-design');
    expect(resolveCategoryId('security-osint')).toBe('security-osint');
    expect(resolveCategoryId('unknown-cat')).toBe('');

    const runA = filterAndSortSites({ sites: DEFAULT_SITES, sort: 'shuffle', shuffleSeed: 42 });
    const runB = filterAndSortSites({ sites: DEFAULT_SITES, sort: 'shuffle', shuffleSeed: 42 });
    expect(runA.map((s) => s.slug)).toEqual(runB.map((s) => s.slug));
  });

  it('computes popular tags sorted by frequency', () => {
    const popular = getPopularTags(DEFAULT_SITES, 5);
    expect(popular.length).toBe(5);
    expect(popular[0].count).toBeGreaterThanOrEqual(popular[1].count);
  });

  it('finds related sites excluding the target site', () => {
    const target = DEFAULT_SITES.find((s) => s.slug === 'osint-framework')!;
    const related = getRelatedSites(target, DEFAULT_SITES, 3);
    expect(related.length).toBe(3);
    expect(related.every((r) => r.slug !== target.slug)).toBe(true);
  });

  it('indexes domains, untagged items, and duplicate URLs', () => {
    const sample = [
      {
        ...DEFAULT_SITES[0],
        slug: 'a-1',
        name: 'Alpha',
        url: 'https://www.example.com/',
        tags: [],
      },
      {
        ...DEFAULT_SITES[0],
        slug: 'a-2',
        name: 'Alpha Copy',
        url: 'https://example.com',
        tags: ['tool'],
      },
    ];

    const domains = getDomainCounts(sample, 5);
    expect(domains.length).toBeGreaterThan(0);
    expect(getUntaggedCount(sample)).toBe(1);

    const dupSlugs = getDuplicateSlugs(sample);
    expect(dupSlugs.has('a-1')).toBe(true);
    expect(dupSlugs.has('a-2')).toBe(true);

    const onlyUntagged = filterAndSortSites({ sites: sample, untaggedOnly: true });
    expect(onlyUntagged.map((s) => s.slug)).toEqual(['a-1']);

    const onlyDups = filterAndSortSites({ sites: sample, duplicatesOnly: true });
    expect(onlyDups).toHaveLength(2);
  });
});
