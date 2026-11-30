import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  authenticateLocalProfile,
  createCustomSite,
  exportSitesAsDefaultJson,
  loadCustomSites,
  loadSavedSlugs,
  persistCustomSites,
  persistSavedSlugs,
  registerLocalProfile,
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

describe('custom site creation, profiles & JSON export', () => {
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

  it('gives newly signed-up private profiles a clean empty shelf isolated from guest saves while sharing added directory sites', () => {
    // Guest saves a curated site and adds 1 custom site (53 -> 54)
    persistSavedSlugs(['common-tools'], null);
    const { site } = createCustomSite(
      { name: 'Cool Tool', url: 'https://cooltool.example.com', category: 'utilities' },
      new Set(),
    );
    persistCustomSites([site!]);

    // Sign up for a private profile
    const reg = registerLocalProfile({
      username: 'sam_private',
      displayName: 'Sam',
      passcode: '1234',
    });
    expect(reg.error).toBeUndefined();
    expect(reg.profile).toBeDefined();

    // Private profile starts completely clean (0 saved tabs from guest)
    expect(loadSavedSlugs(reg.profile!.id)).toEqual([]);
    expect(loadSavedSlugs(null)).toEqual(['common-tools']);

    // Shared custom directory additions remain live across both pages
    expect(loadCustomSites()).toHaveLength(1);

    // Authenticating works and rejecting wrong passcode fails
    expect(authenticateLocalProfile({ username: 'sam_private', passcode: 'wrong' }).error).toBeDefined();
    expect(authenticateLocalProfile({ username: 'sam_private', passcode: '1234' }).profile?.id).toBe(
      reg.profile!.id,
    );
  });
});
