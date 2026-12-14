import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { CATEGORIES, DEFAULT_SITES } from '../lib/sites';
import {
  clearAllAddedData,
  createCustomSite,
  CUSTOM_SITES_KEY,
  loadCustomCategories,
  loadCustomSites,
  loadCustomTags,
  loadDefaultsCleared,
  loadHiddenSlugs,
  loadSavedSlugs,
  loadSiteNotes,
  loadSiteOverrides,
  NOTES_KEY,
  persistCustomCategories,
  persistCustomSites,
  persistCustomTags,
  persistHiddenSlugs,
  persistSavedSlugs,
  persistSiteNotes,
  persistSiteOverrides,
  SAVED_SLUGS_KEY,
} from '../lib/storage';
import { deleteSitePreview } from '../lib/previewStore';
import { slugify } from '../lib/url';
import {
  applyPalette,
  applyTheme,
  getStoredPalette,
  getStoredTheme,
  resolveTheme,
} from '../lib/theme';
import { loadDesktopPreferences, saveDesktopPreferences } from '../lib/tauri';
import type {
  Category,
  CustomSiteInput,
  PriceModel,
  Site,
  SiteOverride,
  SortOption,
  ThemePalette,
  ThemePreference,
  ViewMode,
} from '../types/site';

export interface ToastItem {
  id: string;
  message: string;
  tone: 'success' | 'error' | 'info';
}

interface ToastContextValue {
  toasts: ToastItem[];
  pushToast: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
}

interface BookTabContextValue {
  allSites: Site[];
  defaultSites: Site[];
  customSites: Site[];
  allCategories: Category[];
  customCategories: Category[];
  customTags: string[];
  addCustomCategory: (label: string) => { ok: boolean; error?: string; category?: Category };
  addCustomTag: (tag: string) => { ok: boolean; error?: string; tag?: string };
  bulkAssignCategory: (slugs: string[], categoryId: string) => void;
  bulkAddTags: (slugs: string[], tags: string[]) => void;
  savedSlugs: string[];
  savedSet: Set<string>;
  savedSites: Site[];
  isSaved: (slug: string) => boolean;
  toggleSave: (slug: string) => void;
  bulkToggleSave: (slugs: string[], save: boolean) => void;
  addCustomSite: (input: CustomSiteInput) => { ok: boolean; error?: string; site?: Site };
  bulkImportSites: (
    inputs: CustomSiteInput[],
  ) => { added: number; skipped: number; errors: string[] };
  removeCustomSite: (slug: string) => void;
  deleteSite: (slug: string) => void;
  bulkRemoveCustomSites: (slugs: string[]) => void;
  updateSiteNote: (slug: string, note: string) => void;
  freshStart: () => void;
  freshStartModalOpen: boolean;
  openFreshStartModal: () => void;
  closeFreshStartModal: () => void;
  theme: ThemePreference;
  resolvedTheme: 'light' | 'dark';
  setTheme: (theme: ThemePreference) => void;
  toggleLightDark: () => void;
  palette: ThemePalette;
  setPalette: (palette: ThemePalette) => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  preferredViewMode: ViewMode;
  setPreferredViewMode: (view: ViewMode) => void;
  preferredSort: SortOption;
  setPreferredSort: (sort: SortOption) => void;
  pushToast: (message: string, tone?: ToastItem['tone']) => void;
  addModalOpen: boolean;
  addModalDefaultCategory: string;
  openAddModal: (defaultCategory?: string) => void;
  closeAddModal: () => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);
const BookTabContext = createContext<BookTabContextValue | null>(null);

function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());

  const dismissToast = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((message: string, tone: ToastItem['tone'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    const timer = window.setTimeout(() => {
      timersRef.current.delete(id);
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
    timersRef.current.set(id, timer);
  }, []);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timer of timers.values()) {
        window.clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  const value = useMemo(
    () => ({ toasts, pushToast, dismissToast }),
    [toasts, pushToast, dismissToast],
  );

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

function BookTabStateProvider({ children }: { children: ReactNode }) {
  const toastCtx = useContext(ToastContext)!;
  const { pushToast } = toastCtx;

  const [savedSlugs, setSavedSlugs] = useState<string[]>(() => loadSavedSlugs());
  const [customSites, setCustomSites] = useState<Site[]>(() => loadCustomSites());
  const [hiddenSlugs, setHiddenSlugs] = useState<string[]>(() => loadHiddenSlugs());
  const [defaultsCleared, setDefaultsCleared] = useState<boolean>(() => loadDefaultsCleared());
  const [customCategories, setCustomCategories] = useState<Category[]>(() => loadCustomCategories());
  const [customTags, setCustomTags] = useState<string[]>(() => loadCustomTags());
  const [siteOverrides, setSiteOverrides] = useState<Record<string, SiteOverride>>(() =>
    loadSiteOverrides(),
  );
  const [notes, setNotes] = useState<Record<string, string>>(() => loadSiteNotes());

  const [theme, setThemeState] = useState<ThemePreference>(() => getStoredTheme());
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>(() =>
    resolveTheme(getStoredTheme()),
  );
  const [palette, setPaletteState] = useState<ThemePalette>(() => getStoredPalette());
  const [sidebarOpen, setSidebarOpenState] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem('curiotab_sidebar_open');
      return raw === null ? true : raw === 'true';
    } catch {
      return true;
    }
  });
  const [preferredViewMode, setPreferredViewModeState] = useState<ViewMode>(() => {
    try {
      const raw = localStorage.getItem('curiotab_view_mode');
      return raw === 'grid' || raw === 'list' ? raw : 'gallery';
    } catch {
      return 'gallery';
    }
  });
  const [preferredSort, setPreferredSortState] = useState<SortOption>(() => {
    try {
      const raw = localStorage.getItem('curiotab_sort');
      return raw === 'newest' || raw === 'shuffle' ? raw : 'az';
    } catch {
      return 'az';
    }
  });

  // Hydrate persisted desktop preferences on startup
  useEffect(() => {
    let active = true;
    loadDesktopPreferences().then((prefs) => {
      if (!active || !prefs) return;
      if (prefs.theme === 'light' || prefs.theme === 'dark' || prefs.theme === 'system') {
        setThemeState(prefs.theme);
        setResolvedTheme(applyTheme(prefs.theme));
      }
      if (
        prefs.palette === 'sunlit-paper' ||
        prefs.palette === 'sage-linen' ||
        prefs.palette === 'warm-honey' ||
        prefs.palette === 'amber-clay'
      ) {
        setPaletteState(prefs.palette);
        applyPalette(prefs.palette);
      }
      if (typeof prefs.sidebarOpen === 'boolean') {
        setSidebarOpenState(prefs.sidebarOpen);
        try {
          localStorage.setItem('curiotab_sidebar_open', String(prefs.sidebarOpen));
        } catch {
          // ignore
        }
      }
      if (prefs.viewMode === 'gallery' || prefs.viewMode === 'grid' || prefs.viewMode === 'list') {
        setPreferredViewModeState(prefs.viewMode);
        try {
          localStorage.setItem('curiotab_view_mode', prefs.viewMode);
        } catch {
          // ignore
        }
      }
      if (prefs.sort === 'az' || prefs.sort === 'newest' || prefs.sort === 'shuffle') {
        setPreferredSortState(prefs.sort);
        try {
          localStorage.setItem('curiotab_sort', prefs.sort);
        } catch {
          // ignore
        }
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addModalDefaultCategory, setAddModalDefaultCategory] = useState('utilities');
  const [freshStartModalOpen, setFreshStartModalOpen] = useState(false);

  // Live sync across tabs when custom sites or saved shelves change
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === CUSTOM_SITES_KEY) {
        setCustomSites(loadCustomSites());
      } else if (e.key === SAVED_SLUGS_KEY) {
        setSavedSlugs(loadSavedSlugs());
      } else if (e.key === NOTES_KEY) {
        setNotes(loadSiteNotes());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    setResolvedTheme(applyTheme(theme));
    if (theme !== 'system' || typeof window === 'undefined' || !window.matchMedia) {
      return;
    }
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => setResolvedTheme(applyTheme('system'));
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [theme]);

  useEffect(() => {
    applyPalette(palette);
  }, [palette]);

  const setTheme = useCallback((next: ThemePreference) => {
    setThemeState(next);
    setResolvedTheme(applyTheme(next));
    void saveDesktopPreferences({ theme: next });
  }, []);

  const toggleLightDark = useCallback(() => {
    setThemeState((prev) => {
      const currentResolved = resolveTheme(prev);
      const next: ThemePreference = currentResolved === 'dark' ? 'light' : 'dark';
      setResolvedTheme(applyTheme(next));
      void saveDesktopPreferences({ theme: next });
      return next;
    });
  }, []);

  const setPalette = useCallback((next: ThemePalette) => {
    setPaletteState(next);
    applyPalette(next);
    void saveDesktopPreferences({ palette: next });
  }, []);

  const setSidebarOpen = useCallback((open: boolean) => {
    setSidebarOpenState(open);
    try {
      localStorage.setItem('curiotab_sidebar_open', String(open));
    } catch {
      // ignore
    }
    void saveDesktopPreferences({ sidebarOpen: open });
  }, []);

  const setPreferredViewMode = useCallback((view: ViewMode) => {
    setPreferredViewModeState(view);
    try {
      localStorage.setItem('curiotab_view_mode', view);
    } catch {
      // ignore
    }
    void saveDesktopPreferences({ viewMode: view });
  }, []);

  const setPreferredSort = useCallback((sortOpt: SortOption) => {
    setPreferredSortState(sortOpt);
    try {
      localStorage.setItem('curiotab_sort', sortOpt);
    } catch {
      // ignore
    }
    void saveDesktopPreferences({ sort: sortOpt });
  }, []);

  const allCategories = useMemo(
    () => [...CATEGORIES, ...customCategories],
    [customCategories],
  );

  const validCategoryIds = useMemo(
    () => new Set(allCategories.map((c) => c.id)),
    [allCategories],
  );

  const activeDefaults = useMemo(
    () => (defaultsCleared ? [] : DEFAULT_SITES),
    [defaultsCleared],
  );

  // Shared live directory: default curated sites (unless cleared) + any added sites (excluding deleted)
  const allSites = useMemo(() => {
    const hiddenSet = new Set(hiddenSlugs);
    const merged = [...customSites, ...activeDefaults].filter((s) => !hiddenSet.has(s.slug));
    const hasNotes = Object.keys(notes).length > 0;
    const hasOverrides = Object.keys(siteOverrides).length > 0;
    if (!hasNotes && !hasOverrides) return merged;
    return merged.map((site) => {
      const ov = siteOverrides[site.slug];
      const nextNote = notes[site.slug];
      if (!ov && nextNote === undefined) return site;
      return {
        ...site,
        ...(ov?.category ? { category: ov.category } : {}),
        ...(ov?.tags ? { tags: ov.tags } : {}),
        ...(nextNote !== undefined ? { note: nextNote } : {}),
      };
    });
  }, [activeDefaults, customSites, hiddenSlugs, notes, siteOverrides]);

  const savedSet = useMemo(() => new Set(savedSlugs), [savedSlugs]);

  const isSaved = useCallback((slug: string) => savedSet.has(slug), [savedSet]);

  const toggleSave = useCallback(
    (slug: string) => {
      setSavedSlugs((prev) => {
        const exists = prev.includes(slug);
        const next = exists ? prev.filter((s) => s !== slug) : [slug, ...prev];
        persistSavedSlugs(next);
        pushToast(
          exists ? 'Removed from My page' : 'Saved to My page',
          exists ? 'info' : 'success',
        );
        return next;
      });
    },
    [pushToast],
  );

  const bulkToggleSave = useCallback(
    (slugs: string[], save: boolean) => {
      if (slugs.length === 0) return;
      setSavedSlugs((prev) => {
        const target = new Set(slugs);
        const next = save
          ? Array.from(new Set([...slugs, ...prev]))
          : prev.filter((s) => !target.has(s));
        persistSavedSlugs(next);
        return next;
      });
      pushToast(
        save
          ? `Saved ${slugs.length} site${slugs.length === 1 ? '' : 's'} to My page`
          : `Removed ${slugs.length} site${slugs.length === 1 ? '' : 's'} from My page`,
        save ? 'success' : 'info',
      );
    },
    [pushToast],
  );

  const addCustomCategory = useCallback(
    (label: string) => {
      const trimmed = label.trim().slice(0, 40);
      if (!trimmed) {
        return { ok: false, error: 'Enter a category name.' };
      }
      const id = slugify(trimmed);
      if (!id) {
        return { ok: false, error: 'Use letters or numbers for the category name.' };
      }
      if (allCategories.some((c) => c.id === id || c.label.toLowerCase() === trimmed.toLowerCase())) {
        return { ok: false, error: 'That category already exists.' };
      }
      const created: Category = { id, label: trimmed, description: 'Custom category' };
      const next = [...customCategories, created];
      setCustomCategories(next);
      persistCustomCategories(next);
      pushToast(`Created category "${created.label}"`, 'success');
      return { ok: true, category: created };
    },
    [allCategories, customCategories, pushToast],
  );

  const addCustomTag = useCallback(
    (rawTag: string) => {
      const clean = rawTag
        .trim()
        .toLowerCase()
        .replace(/^#+/, '')
        .replace(/[^a-z0-9-]/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 24);
      if (!clean) {
        return { ok: false, error: 'Enter a valid tag.' };
      }
      if (!customTags.includes(clean)) {
        const next = [clean, ...customTags];
        setCustomTags(next);
        persistCustomTags(next);
        pushToast(`Created tag #${clean}`, 'success');
      }
      return { ok: true, tag: clean };
    },
    [customTags, pushToast],
  );

  const bulkAssignCategory = useCallback(
    (slugs: string[], categoryId: string) => {
      if (slugs.length === 0 || !validCategoryIds.has(categoryId)) return;
      const target = new Set(slugs);
      setCustomSites((prev) => {
        let changed = false;
        const next = prev.map((s) => {
          if (target.has(s.slug)) {
            changed = true;
            return { ...s, category: categoryId };
          }
          return s;
        });
        if (changed) persistCustomSites(next);
        return changed ? next : prev;
      });
      setSiteOverrides((prev) => {
        const next = { ...prev };
        for (const slug of slugs) {
          next[slug] = { ...next[slug], category: categoryId };
        }
        persistSiteOverrides(next);
        return next;
      });
      pushToast(`Moved ${slugs.length} site${slugs.length === 1 ? '' : 's'}`, 'success');
    },
    [pushToast, validCategoryIds],
  );

  const bulkAddTags = useCallback(
    (slugs: string[], tags: string[]) => {
      const cleanTags = tags
        .map((t) => t.trim().toLowerCase().replace(/^#+/, '').slice(0, 24))
        .filter(Boolean);
      if (slugs.length === 0 || cleanTags.length === 0) return;

      const target = new Set(slugs);
      const customSlugs = new Set(customSites.map((s) => s.slug));

      setCustomSites((prev) => {
        let changed = false;
        const next = prev.map((s) => {
          if (!target.has(s.slug)) return s;
          changed = true;
          return {
            ...s,
            tags: Array.from(new Set([...s.tags, ...cleanTags])).slice(0, 6),
          };
        });
        if (changed) persistCustomSites(next);
        return changed ? next : prev;
      });

      setSiteOverrides((prev) => {
        const next = { ...prev };
        for (const slug of slugs) {
          if (customSlugs.has(slug)) continue;
          const existingSite = DEFAULT_SITES.find((d) => d.slug === slug);
          const baseTags = next[slug]?.tags ?? existingSite?.tags ?? [];
          next[slug] = {
            ...next[slug],
            tags: Array.from(new Set([...baseTags, ...cleanTags])).slice(0, 6),
          };
        }
        persistSiteOverrides(next);
        return next;
      });

      pushToast(
        `Tagged ${slugs.length} site${slugs.length === 1 ? '' : 's'} with ${cleanTags
          .map((t) => `#${t}`)
          .join(', ')}`,
        'success',
      );
    },
    [customSites, pushToast],
  );

  const addCustomSite = useCallback(
    (input: CustomSiteInput) => {
      const existingSlugs = new Set([...activeDefaults, ...customSites].map((s) => s.slug));
      const { site, error } = createCustomSite(input, existingSlugs, validCategoryIds);
      if (!site || error) {
        return { ok: false, error: error ?? 'Could not add site.' };
      }

      const nextCustom = [site, ...customSites];
      setCustomSites(nextCustom);
      persistCustomSites(nextCustom);

      if (site.note) {
        setNotes((prev) => {
          const next = { ...prev, [site.slug]: site.note! };
          persistSiteNotes(next);
          return next;
        });
      }

      pushToast(
        `Added "${site.name}" — directory now has ${activeDefaults.length + nextCustom.length} sites`,
        'success',
      );
      return { ok: true, site };
    },
    [activeDefaults.length, customSites, pushToast, validCategoryIds],
  );

  const bulkImportSites = useCallback(
    (inputs: CustomSiteInput[]) => {
      const existingSlugs = new Set([...activeDefaults, ...customSites].map((s) => s.slug));
      const existingUrls = new Set(
        [...activeDefaults, ...customSites].map((s) => s.url.replace(/\/+$/, '').toLowerCase()),
      );

      const newSites: Site[] = [];
      const errors: string[] = [];
      let skipped = 0;

      for (const raw of inputs) {
        const cleanUrl = (raw.url ?? '').trim().replace(/\/+$/, '').toLowerCase();
        if (cleanUrl && existingUrls.has(cleanUrl)) {
          skipped += 1;
          continue;
        }
        const { site, error } = createCustomSite(
          {
            ...raw,
            priceModel: (raw.priceModel as PriceModel | undefined) ?? 'free',
          },
          existingSlugs,
          validCategoryIds,
        );
        if (!site || error) {
          errors.push(`${raw.name || raw.url || 'Entry'}: ${error ?? 'Invalid entry'}`);
          continue;
        }
        existingSlugs.add(site.slug);
        existingUrls.add(site.url.replace(/\/+$/, '').toLowerCase());
        newSites.push(site);
      }

      if (newSites.length > 0) {
        const nextCustom = [...newSites, ...customSites];
        setCustomSites(nextCustom);
        persistCustomSites(nextCustom);

        const newNotes = newSites.reduce<Record<string, string>>((acc, s) => {
          if (s.note) acc[s.slug] = s.note;
          return acc;
        }, {});
        if (Object.keys(newNotes).length > 0) {
          setNotes((prev) => {
            const next = { ...prev, ...newNotes };
            persistSiteNotes(next);
            return next;
          });
        }

        pushToast(`Imported ${newSites.length} site${newSites.length === 1 ? '' : 's'}`, 'success');
      }

      return { added: newSites.length, skipped, errors };
    },
    [activeDefaults, customSites, pushToast, validCategoryIds],
  );

  const removeCustomSite = useCallback(
    (slug: string) => {
      setCustomSites((prev) => {
        const next = prev.filter((s) => s.slug !== slug);
        persistCustomSites(next);
        return next;
      });
      setSavedSlugs((prev) => {
        const next = prev.filter((s) => s !== slug);
        persistSavedSlugs(next);
        return next;
      });
      pushToast('Custom site removed', 'info');
    },
    [pushToast],
  );

  const bulkRemoveCustomSites = useCallback(
    (slugs: string[]) => {
      if (slugs.length === 0) return;
      const target = new Set(slugs);
      setCustomSites((prev) => {
        const next = prev.filter((s) => !target.has(s.slug));
        persistCustomSites(next);
        return next;
      });
      setSavedSlugs((prev) => {
        const next = prev.filter((s) => !target.has(s));
        persistSavedSlugs(next);
        return next;
      });
      pushToast(`Removed ${slugs.length} custom site${slugs.length === 1 ? '' : 's'}`, 'info');
    },
    [pushToast],
  );

  const updateSiteNote = useCallback(
    (slug: string, note: string) => {
      const trimmed = note.trim().slice(0, 280);
      setNotes((prev) => {
        const next = { ...prev };
        if (trimmed) {
          next[slug] = trimmed;
        } else {
          delete next[slug];
        }
        persistSiteNotes(next);
        return next;
      });
      pushToast('Note updated', 'success');
    },
    [pushToast],
  );

  const deleteSite = useCallback(
    (slug: string) => {
      const isCustom = customSites.some((s) => s.slug === slug);
      if (isCustom) {
        setCustomSites((prev) => {
          const next = prev.filter((s) => s.slug !== slug);
          persistCustomSites(next);
          return next;
        });
      } else {
        setHiddenSlugs((prev) => {
          if (prev.includes(slug)) return prev;
          const next = [...prev, slug];
          persistHiddenSlugs(next);
          return next;
        });
      }
      setSavedSlugs((prev) => {
        if (!prev.includes(slug)) return prev;
        const next = prev.filter((s) => s !== slug);
        persistSavedSlugs(next);
        return next;
      });
      setNotes((prev) => {
        if (prev[slug] === undefined) return prev;
        const next = { ...prev };
        delete next[slug];
        persistSiteNotes(next);
        return next;
      });
      setSiteOverrides((prev) => {
        if (prev[slug] === undefined) return prev;
        const next = { ...prev };
        delete next[slug];
        persistSiteOverrides(next);
        return next;
      });
      void deleteSitePreview(slug);
      pushToast('Site deleted completely', 'info');
    },
    [customSites, pushToast],
  );

  const freshStart = useCallback(() => {
    clearAllAddedData(true);
    setDefaultsCleared(true);
    setCustomSites([]);
    setHiddenSlugs([]);
    setSavedSlugs([]);
    setNotes({});
    setCustomCategories([]);
    setCustomTags([]);
    setSiteOverrides({});
    setFreshStartModalOpen(false);
    pushToast('Fresh start complete. All sites and saved shelves cleared.', 'info');
  }, [pushToast]);

  const savedSites = useMemo(() => {
    const bySlug = new Map(allSites.map((s) => [s.slug, s]));
    const list: Site[] = [];
    for (const slug of savedSlugs) {
      const site = bySlug.get(slug);
      if (site) list.push(site);
    }
    return list;
  }, [allSites, savedSlugs]);

  const openAddModal = useCallback((defaultCategory = 'utilities') => {
    setAddModalDefaultCategory(defaultCategory);
    setAddModalOpen(true);
  }, []);

  const closeAddModal = useCallback(() => {
    setAddModalOpen(false);
  }, []);

  const openFreshStartModal = useCallback(() => {
    setFreshStartModalOpen(true);
  }, []);

  const closeFreshStartModal = useCallback(() => {
    setFreshStartModalOpen(false);
  }, []);

  const value = useMemo(
    () => ({
      allSites,
      defaultSites: activeDefaults,
      customSites,
      allCategories,
      customCategories,
      customTags,
      addCustomCategory,
      addCustomTag,
      bulkAssignCategory,
      bulkAddTags,
      savedSlugs,
      savedSet,
      savedSites,
      isSaved,
      toggleSave,
      bulkToggleSave,
      addCustomSite,
      bulkImportSites,
      removeCustomSite,
      deleteSite,
      bulkRemoveCustomSites,
      updateSiteNote,
      freshStart,
      freshStartModalOpen,
      openFreshStartModal,
      closeFreshStartModal,
      theme,
      resolvedTheme,
      setTheme,
      toggleLightDark,
      palette,
      setPalette,
      sidebarOpen,
      setSidebarOpen,
      preferredViewMode,
      setPreferredViewMode,
      preferredSort,
      setPreferredSort,
      pushToast,
      addModalOpen,
      addModalDefaultCategory,
      openAddModal,
      closeAddModal,
    }),
    [
      allSites,
      customSites,
      allCategories,
      customCategories,
      customTags,
      addCustomCategory,
      addCustomTag,
      bulkAssignCategory,
      bulkAddTags,
      savedSlugs,
      savedSet,
      savedSites,
      isSaved,
      toggleSave,
      bulkToggleSave,
      addCustomSite,
      bulkImportSites,
      removeCustomSite,
      deleteSite,
      bulkRemoveCustomSites,
      updateSiteNote,
      freshStart,
      freshStartModalOpen,
      openFreshStartModal,
      closeFreshStartModal,
      theme,
      resolvedTheme,
      setTheme,
      toggleLightDark,
      palette,
      setPalette,
      sidebarOpen,
      setSidebarOpen,
      preferredViewMode,
      setPreferredViewMode,
      preferredSort,
      setPreferredSort,
      pushToast,
      addModalOpen,
      addModalDefaultCategory,
      openAddModal,
      closeAddModal,
    ],
  );

  return <BookTabContext.Provider value={value}>{children}</BookTabContext.Provider>;
}

export function BookTabProvider({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <BookTabStateProvider>{children}</BookTabStateProvider>
    </ToastProvider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useBookTab(): BookTabContextValue {
  const ctx = useContext(BookTabContext);
  if (!ctx) {
    throw new Error('useBookTab must be used within a BookTabProvider');
  }
  return ctx;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useBookTabToasts(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useBookTabToasts must be used within a BookTabProvider');
  }
  return ctx;
}
