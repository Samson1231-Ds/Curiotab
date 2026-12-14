import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  exportSitesAsCsv,
  parseCsvSites,
  parseImportDocument,
  parseJsonSites,
} from '../../src/lib/importExport';
import {
  clearAllAddedData,
  createCustomSite,
  exportSitesAsDefaultJson,
  loadCustomSites,
  loadDefaultsCleared,
  loadSavedSlugs,
  loadSiteNotes,
  persistCustomSites,
  persistSavedSlugs,
  persistSiteNotes,
} from '../../src/lib/storage';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

describe('custom site creation, fresh start & CSV/JSON import/export', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createMemoryStorage());
  });

  it('creates a valid custom site and deduplicates slugs', () => {
    const existing = new Set(['excalidraw']);
    const { site, error } = createCustomSite(
      {
        name: 'Excalidraw',
        url: 'excalidraw.com',
        category: 'dev-design',
        tags: ['Canvas', 'Diagram'],
      },
      existing,
    );

    expect(error).toBeUndefined();
    expect(site).toBeDefined();
    expect(site?.slug).toBe('excalidraw-2');
    expect(site?.url).toBe('https://excalidraw.com');
    expect(site?.tags).toEqual(['canvas', 'diagram']);
    expect(site?.isCustom).toBe(true);
  });

  it('rejects non-https URLs and missing titles', () => {
    const existing = new Set<string>();
    expect(createCustomSite({ name: '', url: 'https://a.com' }, existing).error).toBeDefined();
    expect(createCustomSite({ name: 'Test', url: 'http://a.com' }, existing).error).toBeDefined();
  });

  it('exports sites in default-sites.json schema format', () => {
    const { site } = createCustomSite(
      { name: 'Test', url: 'https://example.com', category: 'utilities' },
      new Set(),
    );
    const json = exportSitesAsDefaultJson([site!]);
    const parsed = JSON.parse(json);
    expect(parsed.version).toBe(1);
    expect(parsed.sites).toHaveLength(1);
    expect(parsed.sites[0].slug).toBe('test');
  });

  it('clears all added sites, saved slugs, and notes on fresh start', () => {
    persistSavedSlugs(['common-tools']);
    const { site } = createCustomSite(
      { name: 'Cool Tool', url: 'https://cooltool.example.com', category: 'utilities' },
      new Set(),
    );
    persistCustomSites([site!]);
    persistSiteNotes({ 'common-tools': 'Great utility' });

    expect(loadSavedSlugs()).toEqual(['common-tools']);
    expect(loadCustomSites()).toHaveLength(1);
    expect(loadSiteNotes()).toEqual({ 'common-tools': 'Great utility' });

    clearAllAddedData(true);

    expect(loadSavedSlugs()).toEqual([]);
    expect(loadCustomSites()).toEqual([]);
    expect(loadSiteNotes()).toEqual({});
    expect(loadDefaultsCleared()).toBe(true);
  });

  it('parses CSV and JSON documents and exports CSV', () => {
    const csv = `name,url,description,category,priceModel,tags,note
Excalidraw,https://excalidraw.com,"Sketch, draw & diagram",dev-design,open-source,canvas;diagram,Handy tool`;
    const csvRes = parseCsvSites(csv);
    expect(csvRes.error).toBeUndefined();
    expect(csvRes.inputs).toHaveLength(1);
    expect(csvRes.inputs[0]).toMatchObject({
      name: 'Excalidraw',
      url: 'https://excalidraw.com',
      description: 'Sketch, draw & diagram',
      category: 'dev-design',
      priceModel: 'open-source',
      tags: ['canvas', 'diagram'],
      note: 'Handy tool',
    });

    const jsonRes = parseJsonSites(
      JSON.stringify([{ name: 'Ray.so', url: 'https://ray.so', category: 'utilities' }]),
    );
    expect(jsonRes.error).toBeUndefined();
    expect(jsonRes.inputs).toHaveLength(1);

    const autoCsv = parseImportDocument(csv, 'bookmarks.csv');
    expect(autoCsv.format).toBe('csv');
    expect(autoCsv.inputs).toHaveLength(1);

    const { site } = createCustomSite(csvRes.inputs[0], new Set());
    const exportedCsv = exportSitesAsCsv([site!]);
    expect(exportedCsv).toContain('name,url,description,category,priceModel,tags,note');
    expect(exportedCsv).toContain('"Sketch, draw & diagram"');
  });
});
