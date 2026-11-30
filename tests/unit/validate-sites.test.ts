import { describe, expect, it } from 'vitest';
import categoriesData from '../../data/categories.json';
import defaultSitesData from '../../data/default-sites.json';
import { validateSitesData } from '../../src/lib/validateSites';

describe('validate-sites', () => {
  it('passes validation for the repository default-sites.json', () => {
    const errors = validateSitesData(defaultSitesData, categoriesData);
    expect(errors).toEqual([]);
  });

  it('catches duplicate slugs, non-https URLs, and invalid categories', () => {
    const errors = validateSitesData(
      {
        version: 1,
        generatedAt: '2026-11-30',
        sites: [
          {
            slug: 'dup-slug',
            name: 'Valid',
            url: 'http://insecure.example.com',
            description: 'Test',
            category: 'missing-category',
            priceModel: 'free',
            tags: ['a', 'b', 'c', 'd'],
            addedAt: '2026-11-30',
          },
          {
            slug: 'dup-slug',
            name: 'Dup',
            url: 'https://valid.example.com',
            description: 'Test 2',
            category: 'utilities',
            priceModel: 'free',
            addedAt: '2026-11-30',
          },
        ],
      },
      categoriesData,
    );

    expect(errors.length).toBeGreaterThanOrEqual(4);
  });
});
