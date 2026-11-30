import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Compass,
  Grid2x2,
  LayoutGrid,
  List,
  Plus,
  Shuffle,
  SlidersHorizontal,
  UserCheck,
  X,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { SiteGrid } from '../components/sites/SiteGrid';
import { EmptyState } from '../components/ui/EmptyState';
import { useBookTab } from '../context/BookTabContext';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import {
  CATEGORIES,
  COLLECTIONS,
  filterAndSortSites,
  getCategoryById,
  getCategorySwatch,
  getCollectionById,
  getPopularTags,
  PRICE_LABELS,
  PRICE_ORDER,
  resolveCategoryId,
} from '../lib/sites';
import type { PriceModel, SortOption, ViewMode } from '../types/site';

export function Home() {
  const {
    allSites,
    customSites,
    savedSet,
    savedSites,
    openAddModal,
    currentUser,
    openAuthModal,
  } = useBookTab();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [tagFilterText, setTagFilterText] = useState('');
  const [shuffleSeed, setShuffleSeed] = useState(1);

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
  const savedOnly = searchParams.get('saved') === '1';
  const rawSort = searchParams.get('sort');
  const sort: SortOption =
    rawSort === 'newest' || rawSort === 'shuffle' ? rawSort : 'az';
  const rawView = searchParams.get('view');
  const viewMode: ViewMode =
    rawView === 'grid' || rawView === 'list' ? rawView : 'gallery';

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
    },
    [setSearchParams],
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

  const filteredSites = useMemo(
    () =>
      filterAndSortSites({
        sites: allSites,
        query: debouncedQuery,
        category: activeCategory,
        collection: activeCollection,
        priceModel: activePrice,
        tag: activeTag,
        savedOnly,
        savedSet,
        sort,
        shuffleSeed,
      }),
    [
      allSites,
      debouncedQuery,
      activeCategory,
      activeCollection,
      activePrice,
      activeTag,
      savedOnly,
      savedSet,
      sort,
      shuffleSeed,
    ],
  );

  // Precompute facet counts in a single pass over allSites
  const { categoryCounts, collectionCounts, priceCounts, allTags } = useMemo(() => {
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

    return {
      categoryCounts: catMap,
      collectionCounts: colMap,
      priceCounts: priceMap,
      allTags: getPopularTags(allSites, 40),
    };
  }, [allSites]);

  const visibleRailTags = useMemo(() => {
    const q = tagFilterText.trim().toLowerCase();
    if (!q) return allTags.slice(0, 16);
    return allTags.filter((item) => item.tag.includes(q)).slice(0, 16);
  }, [allTags, tagFilterText]);

  const activeCategoryObj = activeCategory ? getCategoryById(activeCategory) : undefined;
  const activeCollectionObj = activeCollection ? getCollectionById(activeCollection) : undefined;
  const activeFilterCount =
    (activeCategory ? 1 : 0) +
    (activeCollection ? 1 : 0) +
    (activePrice ? 1 : 0) +
    (activeTag ? 1 : 0) +
    (savedOnly ? 1 : 0) +
    (debouncedQuery ? 1 : 0);
  const isFiltering = activeFilterCount > 0;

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

      {/* Saved library toggle */}
      <div className="space-y-1.5">
        <div className="text-xs font-medium text-[var(--bt-text-subtle)]">
          {currentUser ? `${currentUser.displayName}'s shelf` : 'Guest shelf'}
        </div>
        <button
          type="button"
          onClick={() => updateParam('saved', savedOnly ? '' : '1')}
          aria-pressed={savedOnly}
          className={`bt-btn w-full h-9 px-2.5 rounded-[8px] text-[13px] flex items-center justify-between border cursor-pointer ${
            savedOnly
              ? 'bg-[var(--bt-bookmark-soft)] border-[var(--bt-bookmark)] text-[var(--bt-text)] font-medium'
              : 'bg-[var(--bt-surface)] border-[var(--bt-border)] text-[var(--bt-text-muted)] hover:text-[var(--bt-text)] hover:border-[var(--bt-border-strong)]'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <Bookmark className="w-3.5 h-3.5 text-[var(--bt-bookmark)]" strokeWidth={1.75} aria-hidden="true" />
            <span>Saved only</span>
          </span>
          <span className="font-mono-tabular text-xs">{savedSites.length}</span>
        </button>
      </div>

      {/* Categories */}
      <div className="space-y-1.5">
        <div className="text-xs font-medium text-[var(--bt-text-subtle)]">Category</div>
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

          {CATEGORIES.map((cat) => {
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

      {/* Refine by Tag */}
      <div className="space-y-2">
        <div className="text-xs font-medium text-[var(--bt-text-subtle)]">Refine by tag</div>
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
                    {allSites.length} curated sites across {CATEGORIES.length} categories
                  </span>
                  {customSites.length > 0 && (
                    <span className="tabular-nums text-[var(--bt-accent)]">
                      · {customSites.length} added
                    </span>
                  )}
                </div>

                {currentUser && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-[var(--bt-accent-soft)] text-[var(--bt-accent)] text-xs font-medium">
                    <UserCheck className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                    <span>@{currentUser.username}</span>
                  </span>
                )}
              </div>

              <h1 className="font-editorial text-5xl sm:text-6xl text-[var(--bt-text)] leading-[0.98]">
                A quiet index for{' '}
                <span className="italic text-[var(--bt-accent)]">curious</span> tabs
              </h1>

              <p className="text-[15px] text-[var(--bt-text-muted)] leading-relaxed max-w-[44ch]">
                Discover hand-picked utilities, hardware references, open maps, OSINT lookups, and
                visualizers. Keep a guest shelf or create a private profile anytime.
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
                {!currentUser && (
                  <button
                    type="button"
                    onClick={() => openAuthModal('signup')}
                    className="text-xs font-medium text-[var(--bt-text-muted)] hover:text-[var(--bt-accent)] underline underline-offset-4 cursor-pointer px-1"
                  >
                    Create private shelf
                  </button>
                )}
              </div>
            </div>

            {/* Right column: 8 Category Index Tiles */}
            <div className="lg:col-span-7">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {CATEGORIES.map((cat) => {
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

      {/* Main Directory Shell: Left Rail + Toolbar + Results */}
      <div className="max-w-[1480px] mx-auto px-4 sm:px-6 lg:px-10 py-8">
        <div className="lg:grid lg:grid-cols-[268px_minmax(0,1fr)] lg:gap-8 items-start">
          {/* Desktop Sticky Filter Rail */}
          <aside
            aria-label="Directory filters"
            className="hidden lg:block sticky top-[88px] max-h-[calc(100vh-104px)] overflow-y-auto pr-1 pb-6"
          >
            <div className="paper-panel rounded-[12px] p-5">{renderFilterRailContent()}</div>
          </aside>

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

            {/* Results Grid or Empty State */}
            {filteredSites.length > 0 ? (
              <SiteGrid sites={filteredSites} viewMode={viewMode} />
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

      {/* Warm CTA Banner */}
      <section className="mt-12 border-t border-[var(--bt-border-strong)] bg-[var(--bt-cta-band)] text-[var(--bt-cta-band-text)]">
        <div className="max-w-[1480px] mx-auto px-4 sm:px-6 lg:px-10 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-1">
            <h2 className="font-editorial text-2xl sm:text-3xl">
              Have a remarkable site to contribute
            </h2>
            <p className="text-sm opacity-85">
              Every addition updates the live CurioTab catalog across guest and private views.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openAddModal(activeCategory || 'utilities')}
            className="bt-btn h-11 px-5 rounded-[8px] bg-[var(--bt-accent)] hover:bg-[var(--bt-accent-hover)] text-[var(--bt-on-accent)] border border-[var(--bt-border-strong)] shadow-[var(--bt-shadow-sm)] text-sm font-medium inline-flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
            <span>Add a site</span>
          </button>
        </div>
      </section>
    </div>
  );
}
