import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  Bookmark,
  CheckSquare,
  Compass,
  CopyCheck,
  Download,
  FolderPlus,
  Globe,
  Grid2x2,
  Hash,
  Inbox,
  LayoutGrid,
  List,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Shuffle,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { SiteGrid } from '../components/sites/SiteGrid';
import { CurioLogoMark } from '../components/ui/CurioLogoMark';
import { EmptyState } from '../components/ui/EmptyState';
import { ImportFormatTooltip } from '../components/ui/ImportFormatTooltip';
import { useBookTab } from '../context/BookTabContext';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { downloadSitesBackup, parseImportDocument } from '../lib/importExport';
import {
  COLLECTIONS,
  filterAndSortSites,
  getCategorySwatch,
  getCollectionById,
  getDomainCounts,
  getDuplicateSlugs,
  getPopularTags,
  getUntaggedCount,
  PRICE_LABELS,
  PRICE_ORDER,
  resolveCategoryId,
} from '../lib/sites';
import type { PriceModel, SortOption, ViewMode } from '../types/site';

export function Home() {
  const {
    allSites,
    customSites,
    allCategories,
    customTags,
    addCustomCategory,
    addCustomTag,
    bulkAssignCategory,
    bulkAddTags,
    savedSet,
    savedSites,
    openAddModal,
    bulkImportSites,
    bulkToggleSave,
    bulkRemoveCustomSites,
    sidebarOpen,
    setSidebarOpen,
    preferredViewMode,
    setPreferredViewMode,
    preferredSort,
    setPreferredSort,
    pushToast,
  } = useBookTab();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [manageMode, setManageMode] = useState(false);
  const [selectedSlugs, setSelectedSlugs] = useState<Set<string>>(() => new Set());
  const [batchCategory, setBatchCategory] = useState('');
  const [batchTagInput, setBatchTagInput] = useState('');
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [addingTag, setAddingTag] = useState(false);
  const [newTagName, setNewTagName] = useState('');
  const [tagFilterText, setTagFilterText] = useState('');
  const [shuffleSeed, setShuffleSeed] = useState(1);
  const sidebarFileRef = useRef<HTMLInputElement>(null);

  // Sync #cat=... hash fragments (e.g. /#cat=design or /#cat=dev-design) into searchParams
  useEffect(() => {
    const syncFromHash = () => {
      const rawHash = window.location.hash.replace(/^#/, '');
      if (!rawHash) return;
      const hashParams = new URLSearchParams(rawHash);
      const hashCat = hashParams.get('cat');
      const hashCol = hashParams.get('col');
      const hashTag = hashParams.get('tag');
      if (!hashCat && !hashCol && !hashTag) return;

      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (hashCat) {
            const resolved = resolveCategoryId(hashCat);
            if (resolved) next.set('cat', resolved);
          }
          if (hashCol) next.set('col', hashCol);
          if (hashTag) next.set('tag', hashTag);
          return next;
        },
        { replace: true },
      );
    };

    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, [setSearchParams]);

  const query = searchParams.get('q') ?? '';
  const activeCategory = searchParams.get('cat') ?? '';
  const activeCollection = searchParams.get('col') ?? '';
  const activePrice = searchParams.get('price') ?? '';
  const activeTag = searchParams.get('tag') ?? '';
  const activeDomain = searchParams.get('domain') ?? '';
  const savedOnly = searchParams.get('saved') === '1';
  const customOnly = searchParams.get('custom') === '1';
  const untaggedOnly = searchParams.get('untagged') === '1';
  const duplicatesOnly = searchParams.get('dups') === '1';
  const rawSort = searchParams.get('sort');
  const sort: SortOption =
    rawSort === 'newest' || rawSort === 'shuffle' || rawSort === 'az'
      ? rawSort
      : preferredSort;
  const rawView = searchParams.get('view');
  const viewMode: ViewMode =
    rawView === 'grid' || rawView === 'list' || rawView === 'gallery'
      ? rawView
      : preferredViewMode;

  const debouncedQuery = useDebouncedValue(query, 120);

  const updateParam = useCallback(
    (key: string, value: string) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (value) {
            next.set(key, value);
          } else {
            next.delete(key);
          }
          return next;
        },
        { replace: true },
      );
      if (key === 'view') {
        setPreferredViewMode(value === 'grid' || value === 'list' ? value : 'gallery');
      } else if (key === 'sort') {
        setPreferredSort(value === 'newest' || value === 'shuffle' ? value : 'az');
      }
    },
    [setPreferredSort, setPreferredViewMode, setSearchParams],
  );

  const clearFilters = useCallback(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams();
        const v = prev.get('view');
        if (v) next.set('view', v);
        return next;
      },
      { replace: true },
    );
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, [setSearchParams]);

  const handleShuffle = useCallback(() => {
    setShuffleSeed((s) => (s * 1664525 + 1013904223) >>> 0 || 1);
    updateParam('sort', 'shuffle');
  }, [updateParam]);

  // Keyboard shortcuts: g (gallery), c (grid), l (list), r (shuffle), b (saved only), esc (clear/close)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (isTyping || e.metaKey || e.ctrlKey || e.altKey) return;

      const k = e.key.toLowerCase();
      if (k === 'g') {
        e.preventDefault();
        updateParam('view', '');
      } else if (k === 'c') {
        e.preventDefault();
        updateParam('view', 'grid');
      } else if (k === 'l') {
        e.preventDefault();
        updateParam('view', 'list');
      } else if (k === 'r') {
        e.preventDefault();
        handleShuffle();
      } else if (k === 'b') {
        e.preventDefault();
        updateParam('saved', savedOnly ? '' : '1');
      } else if (e.key === 'Escape') {
        if (mobileFiltersOpen) {
          setMobileFiltersOpen(false);
        } else if (query || activeCategory || activeCollection || activePrice || activeTag || savedOnly) {
          clearFilters();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeCategory,
    activeCollection,
    activePrice,
    activeTag,
    clearFilters,
    handleShuffle,
    mobileFiltersOpen,
    query,
    savedOnly,
    updateParam,
  ]);

  const filteredSites = useMemo(() => {
    const base = customOnly ? allSites.filter((s) => s.isCustom) : allSites;
    return filterAndSortSites({
      sites: base,
      query: debouncedQuery,
      category: activeCategory,
      collection: activeCollection,
      priceModel: activePrice,
      tag: activeTag,
      domain: activeDomain,
      untaggedOnly,
      duplicatesOnly,
      savedOnly,
      savedSet,
      sort,
      shuffleSeed,
    });
  }, [
    allSites,
    customOnly,
    debouncedQuery,
    activeCategory,
    activeCollection,
    activePrice,
    activeTag,
    activeDomain,
    untaggedOnly,
    duplicatesOnly,
    savedOnly,
    savedSet,
    sort,
    shuffleSeed,
  ]);

  // Precompute facet counts & Raindrop-style domain/duplicate/untagged index in a single pass
  const {
    categoryCounts,
    collectionCounts,
    priceCounts,
    allTags,
    domainCounts,
    untaggedCount,
    duplicateCount,
  } = useMemo(() => {
    const catMap = new Map<string, number>();
    const colMap = new Map<string, number>();
    const priceMap = new Map<PriceModel, number>();

    for (const site of allSites) {
      catMap.set(site.category, (catMap.get(site.category) ?? 0) + 1);
      for (const col of site.collections) {
        colMap.set(col, (colMap.get(col) ?? 0) + 1);
      }
      priceMap.set(site.priceModel, (priceMap.get(site.priceModel) ?? 0) + 1);
    }

    const popular = getPopularTags(allSites, 40);
    const popularSet = new Set(popular.map((p) => p.tag));
    const extraCustomTags = customTags
      .filter((t) => !popularSet.has(t))
      .map((tag) => ({ tag, count: 0 }));

    return {
      categoryCounts: catMap,
      collectionCounts: colMap,
      priceCounts: priceMap,
      allTags: [...extraCustomTags, ...popular],
      domainCounts: getDomainCounts(allSites, 12),
      untaggedCount: getUntaggedCount(allSites),
      duplicateCount: getDuplicateSlugs(allSites).size,
    };
  }, [allSites, customTags]);

  const visibleRailTags = useMemo(() => {
    const q = tagFilterText.trim().toLowerCase();
    if (!q) return allTags.slice(0, 18);
    return allTags.filter((item) => item.tag.includes(q)).slice(0, 18);
  }, [allTags, tagFilterText]);

  const activeCategoryObj = activeCategory
    ? allCategories.find((c) => c.id === activeCategory)
    : undefined;
  const activeCollectionObj = activeCollection ? getCollectionById(activeCollection) : undefined;
  const activeFilterCount =
    (activeCategory ? 1 : 0) +
    (activeCollection ? 1 : 0) +
    (activePrice ? 1 : 0) +
    (activeTag ? 1 : 0) +
    (activeDomain ? 1 : 0) +
    (savedOnly ? 1 : 0) +
    (customOnly ? 1 : 0) +
    (untaggedOnly ? 1 : 0) +
    (duplicatesOnly ? 1 : 0) +
    (debouncedQuery ? 1 : 0);
  const isFiltering = activeFilterCount > 0;

  const toggleSelectSlug = useCallback((slug: string) => {
    setSelectedSlugs((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) {
        next.delete(slug);
      } else {
        next.add(slug);
      }
      return next;
    });
  }, []);

  const handleSidebarImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseImportDocument(text, file.name);
      if (parsed.error) {
        pushToast(parsed.error, 'error');
        return;
      }
      const res = bulkImportSites(parsed.inputs);
      if (res.added === 0 && res.skipped > 0) {
        pushToast(`All ${res.skipped} sites already exist in directory`, 'info');
      } else if (res.errors.length > 0) {
        pushToast(`Imported ${res.added} sites (${res.errors.length} skipped)`, 'info');
      }
    } catch {
      pushToast('Could not read that import file', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleSurpriseMe = () => {
    const pool = filteredSites.length > 0 ? filteredSites : allSites;
    if (pool.length === 0) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    navigate(`/site/${pick.slug}`);
  };

  const renderFilterRailContent = () => (
    <div className="space-y-6">
      {/* Rail header */}
      <div className="flex items-center justify-between">
        <span className="font-display text-sm font-semibold text-[var(--bt-text)]">Filters</span>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={clearFilters}
            className="text-xs font-medium text-[var(--bt-accent)] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <X className="w-3 h-3" strokeWidth={2} aria-hidden="true" />
            <span>Clear {activeFilterCount}</span>
          </button>
        )}
      </div>

      {/* Raindrop-inspired Quick Views */}
      <div className="space-y-1.5">
        <div className="text-xs font-medium text-[var(--bt-text-subtle)]">Library</div>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => {
              updateParam('saved', '');
              updateParam('custom', '');
              updateParam('untagged', '');
              updateParam('dups', '');
            }}
            aria-pressed={!savedOnly && !customOnly && !untaggedOnly && !duplicatesOnly}
            className={`w-full min-h-[34px] px-2.5 py-1.5 rounded-[7px] text-[13px] flex items-center justify-between transition-colors cursor-pointer ${
              !savedOnly && !customOnly && !untaggedOnly && !duplicatesOnly
                ? 'bg-[var(--bt-surface-2)] border border-[var(--bt-border-strong)] text-[var(--bt-text)] font-medium'
                : 'border border-transparent text-[var(--bt-text-muted)] hover:text-[var(--bt-text)] hover:bg-[var(--bt-surface-2)]/60'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Inbox className="w-3.5 h-3.5 text-[var(--bt-accent)]" strokeWidth={1.75} aria-hidden="true" />
              <span>All bookmarks</span>
            </span>
            <span className="font-mono-tabular text-xs">{allSites.length}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              updateParam('custom', '');
              updateParam('untagged', '');
              updateParam('dups', '');
              updateParam('saved', savedOnly ? '' : '1');
            }}
            aria-pressed={savedOnly}
            className={`w-full min-h-[34px] px-2.5 py-1.5 rounded-[7px] text-[13px] flex items-center justify-between transition-colors cursor-pointer ${
              savedOnly
                ? 'bg-[var(--bt-bookmark-soft)] border border-[var(--bt-bookmark)] text-[var(--bt-text)] font-medium'
                : 'border border-transparent text-[var(--bt-text-muted)] hover:text-[var(--bt-text)] hover:bg-[var(--bt-surface-2)]/60'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Bookmark className="w-3.5 h-3.5 text-[var(--bt-bookmark)]" strokeWidth={1.75} aria-hidden="true" />
              <span>Saved shelf</span>
            </span>
            <span className="font-mono-tabular text-xs">{savedSites.length}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              updateParam('saved', '');
              updateParam('untagged', '');
              updateParam('dups', '');
              updateParam('custom', customOnly ? '' : '1');
            }}
            aria-pressed={customOnly}
            className={`w-full min-h-[34px] px-2.5 py-1.5 rounded-[7px] text-[13px] flex items-center justify-between transition-colors cursor-pointer ${
              customOnly
                ? 'bg-[var(--bt-accent-soft)] border border-[var(--bt-accent)] text-[var(--bt-text)] font-medium'
                : 'border border-transparent text-[var(--bt-text-muted)] hover:text-[var(--bt-text)] hover:bg-[var(--bt-surface-2)]/60'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <FolderPlus className="w-3.5 h-3.5 text-[var(--bt-accent)]" strokeWidth={1.75} aria-hidden="true" />
              <span>Added by you</span>
            </span>
            <span className="font-mono-tabular text-xs">{customSites.length}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              updateParam('saved', '');
              updateParam('custom', '');
              updateParam('dups', '');
              updateParam('untagged', untaggedOnly ? '' : '1');
            }}
            aria-pressed={untaggedOnly}
            className={`w-full min-h-[34px] px-2.5 py-1.5 rounded-[7px] text-[13px] flex items-center justify-between transition-colors cursor-pointer ${
              untaggedOnly
                ? 'bg-[var(--bt-surface-2)] border border-[var(--bt-border-strong)] text-[var(--bt-text)] font-medium'
                : 'border border-transparent text-[var(--bt-text-muted)] hover:text-[var(--bt-text)] hover:bg-[var(--bt-surface-2)]/60'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Hash className="w-3.5 h-3.5 text-[var(--bt-text-subtle)]" strokeWidth={1.75} aria-hidden="true" />
              <span>Untagged</span>
            </span>
            <span className="font-mono-tabular text-xs">{untaggedCount}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              updateParam('saved', '');
              updateParam('custom', '');
              updateParam('untagged', '');
              updateParam('dups', duplicatesOnly ? '' : '1');
            }}
            aria-pressed={duplicatesOnly}
            className={`w-full min-h-[34px] px-2.5 py-1.5 rounded-[7px] text-[13px] flex items-center justify-between transition-colors cursor-pointer ${
              duplicatesOnly
                ? 'bg-[var(--bt-danger-soft)] border border-[var(--bt-danger)]/50 text-[var(--bt-text)] font-medium'
                : 'border border-transparent text-[var(--bt-text-muted)] hover:text-[var(--bt-text)] hover:bg-[var(--bt-surface-2)]/60'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <CopyCheck className="w-3.5 h-3.5 text-[var(--bt-danger)]" strokeWidth={1.75} aria-hidden="true" />
              <span>Duplicates</span>
            </span>
            <span className="font-mono-tabular text-xs">{duplicateCount}</span>
          </button>
        </div>
      </div>

      {/* Categories with + custom creator */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[var(--bt-text-subtle)]">Category</span>
          <button
            type="button"
            onClick={() => setAddingCategory((prev) => !prev)}
            aria-label="Add custom category"
            title="New custom category"
            className="w-6 h-6 rounded-[5px] inline-flex items-center justify-center text-[var(--bt-text-muted)] hover:text-[var(--bt-accent)] hover:bg-[var(--bt-surface-2)] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        {addingCategory && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const res = addCustomCategory(newCategoryName);
              if (!res.ok) {
                pushToast(res.error ?? 'Could not add category', 'error');
                return;
              }
              setNewCategoryName('');
              setAddingCategory(false);
            }}
            className="flex items-center gap-1.5 pb-1"
          >
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="New category..."
              aria-label="New custom category name"
              className="flex-1 min-w-0 h-8 px-2.5 rounded-[6px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-xs text-[var(--bt-text)] focus:border-[var(--bt-accent)] focus:outline-none"
            />
            <button
              type="submit"
              className="bt-btn h-8 px-2.5 rounded-[6px] bg-[var(--bt-accent)] text-[var(--bt-on-accent)] text-xs font-medium cursor-pointer"
            >
              Add
            </button>
          </form>
        )}

        <div className="space-y-1">
          <button
            type="button"
            onClick={() => updateParam('cat', '')}
            aria-pressed={!activeCategory}
            className={`w-full min-h-[34px] px-2.5 py-1.5 rounded-[7px] text-[13px] flex items-center justify-between transition-colors cursor-pointer ${
              !activeCategory
                ? 'bg-[var(--bt-surface-2)] border border-[var(--bt-border-strong)] text-[var(--bt-text)] font-medium'
                : 'border border-transparent text-[var(--bt-text-muted)] hover:text-[var(--bt-text)] hover:bg-[var(--bt-surface-2)]/60'
            }`}
          >
            <span>All websites</span>
            <span className="font-mono-tabular text-xs">{allSites.length}</span>
          </button>

          {allCategories.map((cat) => {
            const count = categoryCounts.get(cat.id) ?? 0;
            const active = activeCategory === cat.id;
            const swatch = getCategorySwatch(cat.id);
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => updateParam('cat', active ? '' : cat.id)}
                aria-pressed={active}
                style={
                  active
                    ? { backgroundColor: swatch, color: 'var(--cat-on-swatch)' }
                    : undefined
                }
                className={`w-full min-h-[34px] px-2.5 py-1.5 rounded-[7px] text-[13px] flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  active
                    ? 'font-semibold border border-[var(--bt-border-strong)]'
                    : 'border border-transparent text-[var(--bt-text-muted)] hover:text-[var(--bt-text)] hover:bg-[var(--bt-surface-2)]/60'
                }`}
              >
                <span className="inline-flex items-center gap-2 min-w-0 text-left">
                  <span
                    className="w-2.5 h-2.5 rounded-[2px] shrink-0 border border-black/15"
                    style={{
                      backgroundColor: active ? 'var(--cat-on-swatch)' : swatch,
                    }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{cat.label}</span>
                </span>
                <span className="font-mono-tabular text-xs shrink-0">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Collections */}
      <div className="space-y-1.5">
        <div className="text-xs font-medium text-[var(--bt-text-subtle)]">Collection</div>
        <div className="space-y-1">
          {COLLECTIONS.map((col) => {
            const count = collectionCounts.get(col.id) ?? 0;
            const active = activeCollection === col.id;
            return (
              <button
                key={col.id}
                type="button"
                onClick={() => updateParam('col', active ? '' : col.id)}
                aria-pressed={active}
                className={`w-full min-h-[32px] px-2.5 py-1 rounded-[7px] text-[13px] flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--bt-accent)] text-[var(--bt-on-accent)] font-medium border border-[var(--bt-border-strong)]'
                    : 'border border-transparent text-[var(--bt-text-muted)] hover:text-[var(--bt-text)] hover:bg-[var(--bt-surface-2)]/60'
                }`}
              >
                <span className="truncate text-left">{col.title}</span>
                <span className="font-mono-tabular text-xs shrink-0">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Price Model */}
      <div className="space-y-1.5">
        <div className="text-xs font-medium text-[var(--bt-text-subtle)]">Price</div>
        <div className="space-y-1">
          {PRICE_ORDER.map((pm) => {
            const count = priceCounts.get(pm) ?? 0;
            if (count === 0) return null;
            const active = activePrice === pm;
            return (
              <button
                key={pm}
                type="button"
                onClick={() => updateParam('price', active ? '' : pm)}
                aria-pressed={active}
                className={`w-full min-h-[32px] px-2.5 py-1 rounded-[7px] text-[13px] flex items-center justify-between transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--bt-surface-2)] border border-[var(--bt-border-strong)] text-[var(--bt-text)] font-medium'
                    : 'border border-transparent text-[var(--bt-text-muted)] hover:text-[var(--bt-text)] hover:bg-[var(--bt-surface-2)]/60'
                }`}
              >
                <span>{PRICE_LABELS[pm]}</span>
                <span className="font-mono-tabular text-xs">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Refine by Tag with + custom creator */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[var(--bt-text-subtle)]">Refine by tag</span>
          <button
            type="button"
            onClick={() => setAddingTag((prev) => !prev)}
            aria-label="Add custom tag"
            title="New custom tag"
            className="w-6 h-6 rounded-[5px] inline-flex items-center justify-center text-[var(--bt-text-muted)] hover:text-[var(--bt-accent)] hover:bg-[var(--bt-surface-2)] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        {addingTag && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const res = addCustomTag(newTagName);
              if (!res.ok) {
                pushToast(res.error ?? 'Could not add tag', 'error');
                return;
              }
              setNewTagName('');
              setAddingTag(false);
            }}
            className="flex items-center gap-1.5"
          >
            <input
              type="text"
              value={newTagName}
              onChange={(e) => setNewTagName(e.target.value)}
              placeholder="New tag..."
              aria-label="New custom tag name"
              className="flex-1 min-w-0 h-8 px-2.5 rounded-[6px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-xs text-[var(--bt-text)] focus:border-[var(--bt-accent)] focus:outline-none"
            />
            <button
              type="submit"
              className="bt-btn h-8 px-2.5 rounded-[6px] bg-[var(--bt-accent)] text-[var(--bt-on-accent)] text-xs font-medium cursor-pointer"
            >
              Add
            </button>
          </form>
        )}

        <input
          type="search"
          value={tagFilterText}
          onChange={(e) => setTagFilterText(e.target.value)}
          placeholder="Filter tags"
          aria-label="Filter tags"
          className="w-full h-8 px-2.5 rounded-[6px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-xs text-[var(--bt-text)] placeholder:text-[var(--bt-text-subtle)] focus:border-[var(--bt-accent)] focus:outline-none"
        />
        <div className="flex flex-wrap gap-1.5">
          {visibleRailTags.map(({ tag, count }) => {
            const active = activeTag.toLowerCase() === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => updateParam('tag', active ? '' : tag)}
                aria-pressed={active}
                className={`font-mono-tabular px-2 py-1 rounded-[5px] text-[11px] border inline-flex items-center gap-1 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--bt-accent)] text-[var(--bt-on-accent)] border-[var(--bt-border-strong)]'
                    : 'bg-[var(--bt-surface)] border-[var(--bt-border)] text-[var(--bt-text-muted)] hover:text-[var(--bt-text)] hover:border-[var(--bt-border-strong)]'
                }`}
              >
                <span>#{tag}</span>
                <span className="opacity-75">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Raindrop-style Domain Index */}
      <div className="space-y-1.5">
        <div className="text-xs font-medium text-[var(--bt-text-subtle)]">Domains</div>
        <div className="space-y-1 max-h-40 overflow-y-auto pr-0.5">
          {domainCounts.map(({ domain, count }) => {
            const active = activeDomain === domain;
            return (
              <button
                key={domain}
                type="button"
                onClick={() => updateParam('domain', active ? '' : domain)}
                aria-pressed={active}
                className={`w-full min-h-[30px] px-2.5 py-1 rounded-[7px] text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--bt-surface-2)] border border-[var(--bt-border-strong)] text-[var(--bt-text)] font-medium'
                    : 'border border-transparent text-[var(--bt-text-muted)] hover:text-[var(--bt-text)] hover:bg-[var(--bt-surface-2)]/60'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 min-w-0">
                  <Globe className="w-3 h-3 shrink-0 text-[var(--bt-text-subtle)]" strokeWidth={1.75} aria-hidden="true" />
                  <span className="truncate font-mono-tabular">{domain}</span>
                </span>
                <span className="font-mono-tabular text-[11px] shrink-0">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Raindrop-style Data Management (Import / Export + Format Guide) */}
      <div className="pt-4 border-t border-dashed border-[var(--bt-border)] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[var(--bt-text-subtle)]">Import &amp; Export</span>
          <ImportFormatTooltip align="left" />
        </div>
        <input
          ref={sidebarFileRef}
          type="file"
          accept=".csv,.json,text/csv,application/json"
          onChange={handleSidebarImport}
          className="hidden"
          aria-label="Import CSV or JSON bookmarks"
        />
        <div className="grid grid-cols-1 gap-1.5">
          <button
            type="button"
            onClick={() => sidebarFileRef.current?.click()}
            className="bt-btn w-full h-8 px-2.5 rounded-[7px] bg-[var(--bt-surface-2)] hover:border-[var(--bt-border-strong)] border border-[var(--bt-border)] text-xs font-medium text-[var(--bt-text)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-[var(--bt-accent)]" strokeWidth={1.75} aria-hidden="true" />
            <span>Upload CSV / JSON</span>
          </button>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => {
                downloadSitesBackup(filteredSites, 'json');
                pushToast('Exported visible sites as JSON', 'success');
              }}
              className="bt-btn h-8 px-2 rounded-[7px] bg-[var(--bt-surface)] hover:border-[var(--bt-border-strong)] border border-[var(--bt-border)] text-[11px] font-medium text-[var(--bt-text)] inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <Download className="w-3 h-3 text-[var(--bt-accent)]" strokeWidth={1.75} aria-hidden="true" />
              <span>Export JSON</span>
            </button>
            <button
              type="button"
              onClick={() => {
                downloadSitesBackup(filteredSites, 'csv');
                pushToast('Exported visible sites as CSV', 'success');
              }}
              className="bt-btn h-8 px-2 rounded-[7px] bg-[var(--bt-surface)] hover:border-[var(--bt-border-strong)] border border-[var(--bt-border)] text-[11px] font-medium text-[var(--bt-text)] inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <Download className="w-3 h-3 text-[var(--bt-accent)]" strokeWidth={1.75} aria-hidden="true" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div>
      {/* Editorial Hero — hides on small screens when actively filtering */}
      <section
        className={`border-b border-[var(--bt-border-strong)] bg-[var(--bt-surface)] ${
          isFiltering ? 'hidden md:block' : ''
        }`}
      >
        <div className="max-w-[1480px] mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Left column: Headline, copy, CTAs */}
            <div className="lg:col-span-5 space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-[6px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-xs font-medium text-[var(--bt-text-muted)]">
                  <span className="w-2 h-2 rounded-full bg-[var(--bt-success)]" aria-hidden="true" />
                  <span className="tabular-nums">
                    {allSites.length} curated sites across {allCategories.length} categories
                  </span>
                  {customSites.length > 0 && (
                    <span className="tabular-nums text-[var(--bt-accent)]">
                      · {customSites.length} added
                    </span>
                  )}
                </div>
              </div>

              <h1 className="font-editorial text-5xl sm:text-6xl text-[var(--bt-text)] leading-[1.06]">
                A quiet index for{' '}
                <span className="italic text-[var(--bt-accent)]">curious</span> tabs
              </h1>

              <p className="text-[15px] text-[var(--bt-text-muted)] leading-relaxed max-w-[44ch]">
                Discover hand-picked utilities, hardware references, open maps, OSINT lookups, and
                visualizers. Everything stays local on your machine.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleSurpriseMe}
                  className="bt-btn h-11 px-5 rounded-[8px] bg-[var(--bt-accent)] hover:bg-[var(--bt-accent-hover)] text-[var(--bt-on-accent)] border border-[var(--bt-border-strong)] shadow-[var(--bt-shadow-sm)] text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
                >
                  <Shuffle className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>Random pick</span>
                </button>
                <button
                  type="button"
                  onClick={() => openAddModal(activeCategory || 'utilities')}
                  className="bt-btn h-11 px-4 rounded-[8px] bg-[var(--bt-surface-2)] hover:border-[var(--bt-border-strong)] border border-[var(--bt-border)] text-sm font-medium text-[var(--bt-text)] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>Add site</span>
                </button>
              </div>
            </div>

            {/* Right column: 8 Category Index Tiles */}
            <div className="lg:col-span-7">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {allCategories.map((cat) => {
                  const active = activeCategory === cat.id;
                  const count = categoryCounts.get(cat.id) ?? 0;
                  const swatch = getCategorySwatch(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => updateParam('cat', active ? '' : cat.id)}
                      aria-pressed={active}
                      style={
                        active
                          ? { backgroundColor: swatch, color: 'var(--cat-on-swatch)' }
                          : undefined
                      }
                      className={`bt-tile text-left p-4 rounded-[10px] border flex flex-col justify-between gap-3 min-h-[108px] cursor-pointer ${
                        active
                          ? 'border-[var(--bt-border-strong)] shadow-[var(--bt-shadow-sm)]'
                          : 'bg-[var(--bt-bg)] border-[var(--bt-border)] hover:bg-[var(--bt-surface-hover)] shadow-[var(--bt-shadow-sm)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 w-full">
                        <span
                          className="w-2.5 h-2.5 rounded-[2px] border border-black/15 shrink-0"
                          style={{
                            backgroundColor: active ? 'var(--cat-on-swatch)' : swatch,
                          }}
                          aria-hidden="true"
                        />
                        <span
                          className={`font-mono-tabular px-1.5 py-0.5 rounded-[4px] text-[11px] border ${
                            active
                              ? 'border-current/25 bg-black/10'
                              : 'bg-[var(--bt-surface)] border-[var(--bt-border)] text-[var(--bt-text-muted)]'
                          }`}
                        >
                          {count}
                        </span>
                      </div>

                      <div>
                        <div className="font-display text-[13.5px] font-semibold leading-snug">
                          {cat.label}
                        </div>
                        {cat.description && (
                          <p
                            className={`text-[11.5px] line-clamp-2 mt-0.5 ${
                              active ? 'opacity-90' : 'text-[var(--bt-text-muted)]'
                            }`}
                          >
                            {cat.description}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Directory Shell: Collapsible Raindrop Sidebar + Toolbar + Results */}
      <div className="max-w-[1480px] mx-auto px-4 sm:px-6 lg:px-10 py-8">
        <div
          className={
            sidebarOpen
              ? 'lg:grid lg:grid-cols-[276px_minmax(0,1fr)] lg:gap-8 items-start'
              : 'block'
          }
        >
          {/* Desktop Sticky Raindrop-style Sidebar */}
          {sidebarOpen && (
            <aside
              aria-label="Directory sidebar"
              className="hidden lg:block sticky top-[88px] max-h-[calc(100vh-104px)] overflow-y-auto pr-1 pb-6"
            >
              <div className="paper-panel rounded-[12px] p-5">{renderFilterRailContent()}</div>
            </aside>
          )}

          {/* Mobile collapsible filters */}
          {mobileFiltersOpen && (
            <div className="lg:hidden mb-5 paper-panel-strong rounded-[12px] p-4 bt-popover-in">
              <div className="flex justify-end mb-2">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  aria-label="Close filters"
                  className="h-8 px-2.5 rounded-[6px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-xs font-medium text-[var(--bt-text)] inline-flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>Done</span>
                </button>
              </div>
              {renderFilterRailContent()}
            </div>
          )}

          {/* Right Content Column */}
          <div className="min-w-0 space-y-6">
            {/* Sticky Toolbar */}
            <div className="sticky top-[72px] z-20 bg-[var(--bt-bg)] py-3 border-b border-[var(--bt-border)] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setSidebarOpen(!sidebarOpen)}
                  aria-pressed={sidebarOpen}
                  title={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
                  className="hidden lg:inline-flex bt-btn h-9 px-2.5 rounded-[7px] bg-[var(--bt-surface)] hover:border-[var(--bt-border-strong)] border border-[var(--bt-border)] text-xs font-medium text-[var(--bt-text)] items-center gap-1.5 cursor-pointer"
                >
                  {sidebarOpen ? (
                    <PanelLeftClose className="w-3.5 h-3.5 text-[var(--bt-accent)]" strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    <PanelLeftOpen className="w-3.5 h-3.5 text-[var(--bt-accent)]" strokeWidth={1.75} aria-hidden="true" />
                  )}
                  <span>{sidebarOpen ? 'Sidebar' : 'Show sidebar'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen((prev) => !prev)}
                  aria-expanded={mobileFiltersOpen}
                  className="lg:hidden bt-btn h-9 px-3 rounded-[7px] bg-[var(--bt-surface)] border border-[var(--bt-border)] text-xs font-medium text-[var(--bt-text)] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>Filters</span>
                  {activeFilterCount > 0 && (
                    <span className="font-mono-tabular px-1.5 py-0.5 rounded-[4px] bg-[var(--bt-accent)] text-[var(--bt-on-accent)] text-[10px] leading-none">
                      {activeFilterCount}
                    </span>
                  )}
                </button>

                <p className="text-sm text-[var(--bt-text-muted)] tabular-nums">
                  <strong className="font-semibold text-[var(--bt-text)]">
                    {filteredSites.length}
                  </strong>{' '}
                  {filteredSites.length === 1 ? 'site' : 'sites'} listed
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setManageMode((prev) => !prev);
                    setSelectedSlugs(new Set());
                  }}
                  aria-pressed={manageMode}
                  className={`bt-btn h-9 px-3 rounded-[7px] border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                    manageMode
                      ? 'bg-[var(--bt-accent)] text-[var(--bt-on-accent)] border-[var(--bt-border-strong)]'
                      : 'bg-[var(--bt-surface)] hover:border-[var(--bt-border-strong)] border-[var(--bt-border)] text-[var(--bt-text)]'
                  }`}
                >
                  <CheckSquare className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>{manageMode ? 'Done' : 'Manage'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleShuffle}
                  title="Shuffle sites (R)"
                  className="bt-btn h-9 px-3 rounded-[7px] bg-[var(--bt-surface)] hover:border-[var(--bt-border-strong)] border border-[var(--bt-border)] text-xs font-medium text-[var(--bt-text)] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Shuffle className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span className="hidden sm:inline">Shuffle</span>
                </button>

                <select
                  aria-label="Sort sites"
                  value={sort}
                  onChange={(e) => {
                    const val = e.target.value as SortOption;
                    if (val === 'shuffle') {
                      handleShuffle();
                    } else {
                      updateParam('sort', val === 'az' ? '' : val);
                    }
                  }}
                  className="h-9 px-2.5 rounded-[7px] bg-[var(--bt-surface)] border border-[var(--bt-border)] text-xs font-medium text-[var(--bt-text)] cursor-pointer"
                >
                  <option value="az">A to Z</option>
                  <option value="newest">Newest first</option>
                  <option value="shuffle">Shuffle</option>
                </select>

                {/* View switcher */}
                <div
                  role="group"
                  aria-label="View mode"
                  className="inline-flex items-center rounded-[7px] bg-[var(--bt-surface)] border border-[var(--bt-border)] p-0.5"
                >
                  <button
                    type="button"
                    onClick={() => updateParam('view', '')}
                    aria-pressed={viewMode === 'gallery'}
                    title="Gallery view (G)"
                    className={`h-8 px-2.5 rounded-[5px] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                      viewMode === 'gallery'
                        ? 'bg-[var(--bt-accent)] text-[var(--bt-on-accent)]'
                        : 'text-[var(--bt-text-muted)] hover:text-[var(--bt-text)]'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                    <span className="hidden sm:inline">Gallery</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => updateParam('view', 'grid')}
                    aria-pressed={viewMode === 'grid'}
                    title="Compact grid view (C)"
                    className={`h-8 px-2.5 rounded-[5px] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                      viewMode === 'grid'
                        ? 'bg-[var(--bt-accent)] text-[var(--bt-on-accent)]'
                        : 'text-[var(--bt-text-muted)] hover:text-[var(--bt-text)]'
                    }`}
                  >
                    <Grid2x2 className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                    <span className="hidden sm:inline">Grid</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => updateParam('view', 'list')}
                    aria-pressed={viewMode === 'list'}
                    title="List view (L)"
                    className={`h-8 px-2.5 rounded-[5px] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                      viewMode === 'list'
                        ? 'bg-[var(--bt-accent)] text-[var(--bt-on-accent)]'
                        : 'text-[var(--bt-text-muted)] hover:text-[var(--bt-text)]'
                    }`}
                  >
                    <List className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                    <span className="hidden sm:inline">List</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Active Filter Pills */}
            {isFiltering && (
              <div className="flex flex-wrap items-center gap-2">
                {activeCategoryObj && (
                  <button
                    type="button"
                    onClick={() => updateParam('cat', '')}
                    style={{
                      backgroundColor: getCategorySwatch(activeCategoryObj.id),
                      color: 'var(--cat-on-swatch)',
                    }}
                    className="bt-btn px-2.5 py-1 rounded-[6px] text-xs font-medium border border-[var(--bt-border-strong)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>{activeCategoryObj.label}</span>
                    <X className="w-3 h-3" strokeWidth={2} aria-hidden="true" />
                  </button>
                )}

                {activeCollectionObj && (
                  <button
                    type="button"
                    onClick={() => updateParam('col', '')}
                    className="bt-btn px-2.5 py-1 rounded-[6px] text-xs font-medium bg-[var(--bt-accent)] text-[var(--bt-on-accent)] border border-[var(--bt-border-strong)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>{activeCollectionObj.title}</span>
                    <X className="w-3 h-3" strokeWidth={2} aria-hidden="true" />
                  </button>
                )}

                {activePrice && (
                  <button
                    type="button"
                    onClick={() => updateParam('price', '')}
                    className="bt-btn px-2.5 py-1 rounded-[6px] text-xs font-medium bg-[var(--bt-surface)] text-[var(--bt-text)] border border-[var(--bt-border-strong)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>{PRICE_LABELS[activePrice as PriceModel] ?? activePrice}</span>
                    <X className="w-3 h-3" strokeWidth={2} aria-hidden="true" />
                  </button>
                )}

                {activeTag && (
                  <button
                    type="button"
                    onClick={() => updateParam('tag', '')}
                    className="bt-btn font-mono-tabular px-2.5 py-1 rounded-[6px] text-xs font-medium bg-[var(--bt-surface)] text-[var(--bt-text)] border border-[var(--bt-border-strong)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>#{activeTag}</span>
                    <X className="w-3 h-3" strokeWidth={2} aria-hidden="true" />
                  </button>
                )}

                {savedOnly && (
                  <button
                    type="button"
                    onClick={() => updateParam('saved', '')}
                    className="bt-btn px-2.5 py-1 rounded-[6px] text-xs font-medium bg-[var(--bt-bookmark-soft)] text-[var(--bt-text)] border border-[var(--bt-bookmark)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Saved only</span>
                    <X className="w-3 h-3" strokeWidth={2} aria-hidden="true" />
                  </button>
                )}

                {customOnly && (
                  <button
                    type="button"
                    onClick={() => updateParam('custom', '')}
                    className="bt-btn px-2.5 py-1 rounded-[6px] text-xs font-medium bg-[var(--bt-accent-soft)] text-[var(--bt-text)] border border-[var(--bt-accent)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Added by you</span>
                    <X className="w-3 h-3" strokeWidth={2} aria-hidden="true" />
                  </button>
                )}

                {untaggedOnly && (
                  <button
                    type="button"
                    onClick={() => updateParam('untagged', '')}
                    className="bt-btn px-2.5 py-1 rounded-[6px] text-xs font-medium bg-[var(--bt-surface)] text-[var(--bt-text)] border border-[var(--bt-border-strong)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Untagged</span>
                    <X className="w-3 h-3" strokeWidth={2} aria-hidden="true" />
                  </button>
                )}

                {duplicatesOnly && (
                  <button
                    type="button"
                    onClick={() => updateParam('dups', '')}
                    className="bt-btn px-2.5 py-1 rounded-[6px] text-xs font-medium bg-[var(--bt-danger-soft)] text-[var(--bt-danger)] border border-[var(--bt-danger)]/40 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Duplicates</span>
                    <X className="w-3 h-3" strokeWidth={2} aria-hidden="true" />
                  </button>
                )}

                {activeDomain && (
                  <button
                    type="button"
                    onClick={() => updateParam('domain', '')}
                    className="bt-btn font-mono-tabular px-2.5 py-1 rounded-[6px] text-xs font-medium bg-[var(--bt-surface)] text-[var(--bt-text)] border border-[var(--bt-border-strong)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>{activeDomain}</span>
                    <X className="w-3 h-3" strokeWidth={2} aria-hidden="true" />
                  </button>
                )}

                {debouncedQuery && (
                  <button
                    type="button"
                    onClick={() => updateParam('q', '')}
                    className="bt-btn px-2.5 py-1 rounded-[6px] text-xs font-medium bg-[var(--bt-surface)] text-[var(--bt-text)] border border-[var(--bt-border-strong)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Search: {debouncedQuery}</span>
                    <X className="w-3 h-3" strokeWidth={2} aria-hidden="true" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={clearFilters}
                  className="px-2.5 py-1 rounded-[6px] text-xs font-medium border border-dashed border-[var(--bt-border-strong)] text-[var(--bt-text-muted)] hover:text-[var(--bt-text)] cursor-pointer"
                >
                  Clear all
                </button>
              </div>
            )}

            {/* Raindrop-style Bulk Management Bar */}
            {manageMode && (
              <div className="paper-panel-strong rounded-[10px] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-xs">
                  <span className="font-semibold text-[var(--bt-text)] tabular-nums">
                    {selectedSlugs.size} selected
                  </span>
                  {selectedSlugs.size > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedSlugs(new Set())}
                      className="font-medium text-[var(--bt-text-muted)] hover:text-[var(--bt-text)] cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedSlugs(new Set(filteredSites.map((s) => s.slug)))}
                    className="bt-btn h-8 px-2.5 rounded-[6px] bg-[var(--bt-accent)] text-[var(--bt-on-accent)] border border-[var(--bt-border-strong)] text-xs font-medium cursor-pointer"
                  >
                    Select all ({filteredSites.length})
                  </button>

                  <select
                    aria-label="Move selected to category"
                    disabled={selectedSlugs.size === 0}
                    value={batchCategory}
                    onChange={(e) => {
                      const val = e.target.value;
                      setBatchCategory('');
                      if (val) bulkAssignCategory(Array.from(selectedSlugs), val);
                    }}
                    className="h-8 px-2.5 rounded-[6px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-xs font-medium text-[var(--bt-text)] disabled:opacity-45 cursor-pointer"
                  >
                    <option value="">Move category...</option>
                    {allCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!batchTagInput.trim() || selectedSlugs.size === 0) return;
                      bulkAddTags(Array.from(selectedSlugs), [batchTagInput]);
                      setBatchTagInput('');
                    }}
                    className="inline-flex items-center gap-1"
                  >
                    <input
                      type="text"
                      disabled={selectedSlugs.size === 0}
                      value={batchTagInput}
                      onChange={(e) => setBatchTagInput(e.target.value)}
                      placeholder="Add #tag..."
                      aria-label="Batch add tag"
                      className="w-24 h-8 px-2 rounded-[6px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-xs text-[var(--bt-text)] disabled:opacity-45"
                    />
                    <button
                      type="submit"
                      disabled={selectedSlugs.size === 0 || !batchTagInput.trim()}
                      className="bt-btn h-8 px-2 rounded-[6px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-xs font-medium text-[var(--bt-text)] disabled:opacity-45 cursor-pointer"
                    >
                      Tag
                    </button>
                  </form>

                  <button
                    type="button"
                    disabled={selectedSlugs.size === 0}
                    onClick={() => bulkToggleSave(Array.from(selectedSlugs), false)}
                    className="bt-btn h-8 px-2.5 rounded-[6px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-xs font-medium text-[var(--bt-text)] disabled:opacity-45 cursor-pointer"
                  >
                    Unsave
                  </button>
                  <button
                    type="button"
                    disabled={selectedSlugs.size === 0}
                    onClick={() => {
                      const picked = filteredSites.filter((s) => selectedSlugs.has(s.slug));
                      downloadSitesBackup(picked, 'json');
                      pushToast(`Exported ${picked.length} selected site(s)`, 'success');
                    }}
                    className="bt-btn h-8 px-2.5 rounded-[6px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-xs font-medium text-[var(--bt-text)] disabled:opacity-45 cursor-pointer"
                  >
                    Export JSON
                  </button>
                  <button
                    type="button"
                    disabled={
                      !filteredSites.some((s) => s.isCustom && selectedSlugs.has(s.slug))
                    }
                    onClick={() => {
                      const customSelected = filteredSites
                        .filter((s) => s.isCustom && selectedSlugs.has(s.slug))
                        .map((s) => s.slug);
                      bulkRemoveCustomSites(customSelected);
                      setSelectedSlugs(new Set());
                    }}
                    className="bt-btn h-8 px-2.5 rounded-[6px] bg-[var(--bt-danger-soft)] border border-[var(--bt-danger)]/35 text-xs font-medium text-[var(--bt-danger)] inline-flex items-center gap-1 disabled:opacity-45 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" strokeWidth={1.75} aria-hidden="true" />
                    <span>Delete custom</span>
                  </button>
                </div>
              </div>
            )}

            {/* Results Grid or Empty State */}
            {filteredSites.length > 0 ? (
              <SiteGrid
                sites={filteredSites}
                viewMode={viewMode}
                selectable={manageMode}
                selectedSlugs={selectedSlugs}
                onToggleSelect={toggleSelectSlug}
              />
            ) : (
              <EmptyState
                icon={<Compass className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />}
                title={query ? `No sites match "${query}"` : 'No sites match these filters'}
                body="Try removing a filter, searching a broader keyword, or adding a site manually"
                actions={
                  <>
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="bt-btn h-10 px-4 rounded-[8px] paper-panel text-sm font-medium text-[var(--bt-text)] cursor-pointer"
                    >
                      Clear all filters
                    </button>
                    <button
                      type="button"
                      onClick={() => openAddModal(activeCategory || 'utilities')}
                      className="bt-btn h-10 px-4 rounded-[8px] bg-[var(--bt-accent)] text-[var(--bt-on-accent)] border border-[var(--bt-border-strong)] text-sm font-medium cursor-pointer"
                    >
                      Add site manually
                    </button>
                  </>
                }
              />
            )}
          </div>
        </div>
      </div>

      {/* Yellow Band: Consolidated Directory Index, Collections, Categories & Shortcuts */}
      <section className="mt-12 border-t border-[var(--bt-border-strong)] bg-[var(--bt-cta-band)] text-[var(--bt-cta-band-text)]">
        <div className="max-w-[1480px] mx-auto px-4 sm:px-6 lg:px-10 py-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10 text-sm">
            <div className="lg:col-span-4 space-y-4">
              <div className="flex items-start gap-3.5">
                <CurioLogoMark size="md" />
                <div>
                  <span className="font-editorial text-2xl leading-none">CurioTab</span>
                  <p className="text-[13px] opacity-85 leading-relaxed mt-2 max-w-xs">
                    {allSites.length} curated web tools across {allCategories.length} categories.
                    Local-first bookmark shelf with CSV/JSON import and export.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-5 text-[13px] pt-1 font-medium">
                <Link to="/" className="hover:underline">
                  Home
                </Link>
                <Link to="/about" className="hover:underline">
                  About
                </Link>
                <Link to="/my" className="hover:underline">
                  My page
                </Link>
              </div>
            </div>

            <div className="lg:col-span-3 space-y-3">
              <h3 className="text-[13px] font-semibold">Collections</h3>
              <ul className="space-y-1.5 text-[13px] opacity-85">
                {COLLECTIONS.map((col) => (
                  <li key={col.id}>
                    <Link
                      to={`/?col=${encodeURIComponent(col.id)}`}
                      className="hover:underline"
                    >
                      {col.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-3 space-y-3">
              <h3 className="text-[13px] font-semibold">Categories</h3>
              <ul className="space-y-1.5 text-[13px] opacity-85">
                {allCategories.map((cat) => (
                  <li key={cat.id}>
                    <Link to={`/category/${cat.id}`} className="hover:underline">
                      {cat.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-2 space-y-3">
              <h3 className="text-[13px] font-semibold">Shortcuts</h3>
              <ul className="space-y-1.5 text-[12px] opacity-85">
                {[
                  { key: '/', label: 'Focus search' },
                  { key: 'g', label: 'Gallery view' },
                  { key: 'c', label: 'Compact grid' },
                  { key: 'l', label: 'List view' },
                  { key: 'r', label: 'Shuffle sites' },
                  { key: 'b', label: 'Saved only' },
                  { key: 't', label: 'Light / Dark' },
                  { key: 'esc', label: 'Close or clear' },
                ].map((item) => (
                  <li key={item.key} className="flex items-center justify-between gap-2">
                    <span>{item.label}</span>
                    <kbd className="bt-kbd">{item.key}</kbd>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
