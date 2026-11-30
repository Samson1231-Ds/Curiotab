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
import { DEFAULT_SITES } from '../lib/sites';
import {
  authenticateLocalProfile,
  createCustomSite,
  CUSTOM_SITES_KEY,
  getActiveProfileId,
  getNotesKey,
  getSavedSlugsKey,
  loadCustomSites,
  loadProfiles,
  loadSavedSlugs,
  loadSiteNotes,
  persistActiveProfileId,
  persistCustomSites,
  persistSavedSlugs,
  persistSiteNotes,
  registerLocalProfile,
} from '../lib/storage';
import {
  applyPalette,
  applyTheme,
  getStoredPalette,
  getStoredTheme,
  resolveTheme,
} from '../lib/theme';
import type {
  CustomSiteInput,
  PriceModel,
  Site,
  ThemePalette,
  ThemePreference,
  UserProfile,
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
  savedSlugs: string[];
  savedSet: Set<string>;
  savedSites: Site[];
  isSaved: (slug: string) => boolean;
  toggleSave: (slug: string) => void;
  addCustomSite: (input: CustomSiteInput) => { ok: boolean; error?: string; site?: Site };
  bulkImportSites: (
    inputs: CustomSiteInput[],
  ) => { added: number; skipped: number; errors: string[] };
  removeCustomSite: (slug: string) => void;
  updateSiteNote: (slug: string, note: string) => void;
  theme: ThemePreference;
  resolvedTheme: 'light' | 'dark';
  setTheme: (theme: ThemePreference) => void;
  toggleLightDark: () => void;
  palette: ThemePalette;
  setPalette: (palette: ThemePalette) => void;
  currentUser: UserProfile | null;
  profilesCount: number;
  signUp: (input: { username: string; displayName?: string; passcode: string }) => {
    ok: boolean;
    error?: string;
  };
  logIn: (input: { username: string; passcode: string }) => { ok: boolean; error?: string };
  logOut: () => void;
  authModalOpen: boolean;
  authModalMode: 'login' | 'signup';
  openAuthModal: (mode?: 'login' | 'signup') => void;
  closeAuthModal: () => void;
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

function resolveInitialUser(): UserProfile | null {
  const id = getActiveProfileId();
  if (!id) return null;
  return loadProfiles().find((p) => p.id === id) ?? null;
}

function BookTabStateProvider({ children }: { children: ReactNode }) {
  const toastCtx = useContext(ToastContext)!;
  const { pushToast } = toastCtx;

  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => resolveInitialUser());
  const [profilesCount, setProfilesCount] = useState<number>(() => loadProfiles().length);

  const activeProfileId = currentUser?.id ?? null;

  const [savedSlugs, setSavedSlugs] = useState<string[]>(() => loadSavedSlugs(activeProfileId));
  const [customSites, setCustomSites] = useState<Site[]>(() => loadCustomSites());
  const [notes, setNotes] = useState<Record<string, string>>(() =>
    loadSiteNotes(activeProfileId),
  );

  const [theme, setThemeState] = useState<ThemePreference>(() => getStoredTheme());
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>(() =>
    resolveTheme(getStoredTheme()),
  );
  const [palette, setPaletteState] = useState<ThemePalette>(() => getStoredPalette());

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addModalDefaultCategory, setAddModalDefaultCategory] = useState('utilities');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'signup'>('login');

  // Reload per-profile saved shelf & notes whenever user switches profiles
  useEffect(() => {
    setSavedSlugs(loadSavedSlugs(activeProfileId));
    setNotes(loadSiteNotes(activeProfileId));
  }, [activeProfileId]);

  // Live sync across tabs when custom sites (53 -> 54) or saved shelves change
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === CUSTOM_SITES_KEY) {
        setCustomSites(loadCustomSites());
      } else if (e.key === getSavedSlugsKey(activeProfileId)) {
        setSavedSlugs(loadSavedSlugs(activeProfileId));
      } else if (e.key === getNotesKey(activeProfileId)) {
        setNotes(loadSiteNotes(activeProfileId));
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [activeProfileId]);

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
  }, []);

  const toggleLightDark = useCallback(() => {
    setThemeState((prev) => {
      const currentResolved = resolveTheme(prev);
      const next: ThemePreference = currentResolved === 'dark' ? 'light' : 'dark';
      setResolvedTheme(applyTheme(next));
      return next;
    });
  }, []);

  const setPalette = useCallback((next: ThemePalette) => {
    setPaletteState(next);
    applyPalette(next);
  }, []);

  const signUp = useCallback(
    (input: { username: string; displayName?: string; passcode: string }) => {
      const res = registerLocalProfile(input);
      if (!res.profile || res.error) {
        return { ok: false, error: res.error ?? 'Could not create profile.' };
      }
      setCurrentUser(res.profile);
      setProfilesCount(loadProfiles().length);
      setAuthModalOpen(false);
      pushToast(`Welcome, ${res.profile.displayName}. Your private shelf is ready`, 'success');
      return { ok: true };
    },
    [pushToast],
  );

  const logIn = useCallback(
    (input: { username: string; passcode: string }) => {
      const res = authenticateLocalProfile(input);
      if (!res.profile || res.error) {
        return { ok: false, error: res.error ?? 'Sign in failed.' };
      }
      setCurrentUser(res.profile);
      setAuthModalOpen(false);
      pushToast(`Signed in as ${res.profile.displayName}`, 'success');
      return { ok: true };
    },
    [pushToast],
  );

  const logOut = useCallback(() => {
    persistActiveProfileId(null);
    setCurrentUser(null);
    pushToast('Returned to default guest shelf', 'info');
  }, [pushToast]);

  // Shared live directory: default curated sites + any added sites (53 -> 54 live on all pages)
  const allSites = useMemo(() => {
    const merged = [...customSites, ...DEFAULT_SITES];
    if (Object.keys(notes).length === 0) return merged;
    return merged.map((site) =>
      notes[site.slug] !== undefined ? { ...site, note: notes[site.slug] } : site,
    );
  }, [customSites, notes]);

  const savedSet = useMemo(() => new Set(savedSlugs), [savedSlugs]);

  const isSaved = useCallback((slug: string) => savedSet.has(slug), [savedSet]);

  const toggleSave = useCallback(
    (slug: string) => {
      setSavedSlugs((prev) => {
        const exists = prev.includes(slug);
        const next = exists ? prev.filter((s) => s !== slug) : [slug, ...prev];
        persistSavedSlugs(next, activeProfileId);
        pushToast(
          exists ? 'Removed from My page' : 'Saved to My page',
          exists ? 'info' : 'success',
        );
        return next;
      });
    },
    [activeProfileId, pushToast],
  );

  const addCustomSite = useCallback(
    (input: CustomSiteInput) => {
      const existingSlugs = new Set([...DEFAULT_SITES, ...customSites].map((s) => s.slug));
      const { site, error } = createCustomSite(input, existingSlugs);
      if (!site || error) {
        return { ok: false, error: error ?? 'Could not add site.' };
      }

      const nextCustom = [site, ...customSites];
      setCustomSites(nextCustom);
      persistCustomSites(nextCustom);

      setSavedSlugs((prev) => {
        if (prev.includes(site.slug)) return prev;
        const next = [site.slug, ...prev];
        persistSavedSlugs(next, activeProfileId);
        return next;
      });

      if (site.note) {
        setNotes((prev) => {
          const next = { ...prev, [site.slug]: site.note! };
          persistSiteNotes(next, activeProfileId);
          return next;
        });
      }

      pushToast(`Added "${site.name}" — directory now has ${DEFAULT_SITES.length + nextCustom.length} sites`, 'success');
      return { ok: true, site };
    },
    [activeProfileId, customSites, pushToast],
  );

  const bulkImportSites = useCallback(
    (inputs: CustomSiteInput[]) => {
      const existingSlugs = new Set([...DEFAULT_SITES, ...customSites].map((s) => s.slug));
      const existingUrls = new Set(
        [...DEFAULT_SITES, ...customSites].map((s) => s.url.replace(/\/+$/, '').toLowerCase()),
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

        const newSlugs = newSites.map((s) => s.slug);
        setSavedSlugs((prev) => {
          const next = Array.from(new Set([...newSlugs, ...prev]));
          persistSavedSlugs(next, activeProfileId);
          return next;
        });
        pushToast(`Imported ${newSites.length} site${newSites.length === 1 ? '' : 's'}`, 'success');
      }

      return { added: newSites.length, skipped, errors };
    },
    [activeProfileId, customSites, pushToast],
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
        persistSavedSlugs(next, activeProfileId);
        return next;
      });
      pushToast('Custom site removed', 'info');
    },
    [activeProfileId, pushToast],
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
        persistSiteNotes(next, activeProfileId);
        return next;
      });
      pushToast('Note updated', 'success');
    },
    [activeProfileId, pushToast],
  );

  // Private profile's My page ONLY includes sites saved in THAT profile (clean 0 start for new users)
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

  const openAuthModal = useCallback((mode: 'login' | 'signup' = 'login') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const value = useMemo(
    () => ({
      allSites,
      defaultSites: DEFAULT_SITES,
      customSites,
      savedSlugs,
      savedSet,
      savedSites,
      isSaved,
      toggleSave,
      addCustomSite,
      bulkImportSites,
      removeCustomSite,
      updateSiteNote,
      theme,
      resolvedTheme,
      setTheme,
      toggleLightDark,
      palette,
      setPalette,
      currentUser,
      profilesCount,
      signUp,
      logIn,
      logOut,
      authModalOpen,
      authModalMode,
      openAuthModal,
      closeAuthModal,
      pushToast,
      addModalOpen,
      addModalDefaultCategory,
      openAddModal,
      closeAddModal,
    }),
    [
      allSites,
      customSites,
      savedSlugs,
      savedSet,
      savedSites,
      isSaved,
      toggleSave,
      addCustomSite,
      bulkImportSites,
      removeCustomSite,
      updateSiteNote,
      theme,
      resolvedTheme,
      setTheme,
      toggleLightDark,
      palette,
      setPalette,
      currentUser,
      profilesCount,
      signUp,
      logIn,
      logOut,
      authModalOpen,
      authModalMode,
      openAuthModal,
      closeAuthModal,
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

export function useBookTabToasts(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useBookTabToasts must be used within a BookTabProvider');
  }
  return ctx;
}
