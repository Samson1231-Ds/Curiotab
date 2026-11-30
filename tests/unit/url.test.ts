import { describe, expect, it } from 'vitest';
import { extractDomain, isValidHttpsUrl, normalizeHttpsUrl, slugify } from '../../src/lib/url';

describe('url helpers', () => {
  it('normalizes bare domains to https://', () => {
    expect(normalizeHttpsUrl('example.com')).toBe('https://example.com');
    expect(normalizeHttpsUrl('HTTPS://Example.com/path')).toBe('https://Example.com/path');
  });

  it('validates strict https URLs', () => {
    expect(isValidHttpsUrl('https://keepa.com')).toBe(true);
    expect(isValidHttpsUrl('http://keepa.com')).toBe(false);
    expect(isValidHttpsUrl('not a url')).toBe(false);
  });

  it('extracts clean domain names', () => {
    expect(extractDomain('https://www.gsmarena.com/news')).toBe('gsmarena.com');
    expect(extractDomain('https://satellitemap.space/')).toBe('satellitemap.space');
  });

  it('slugifies titles safely', () => {
    expect(slugify('TBOK-Win11Optimizer')).toBe('tbok-win11optimizer');
    expect(slugify('Free 3D Head Model!')).toBe('free-3d-head-model');
  });
});
