import { useMemo, useState } from 'react';
import { FolderOpen, Plus } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Breadcrumbs } from '../components/layout/Breadcrumbs';
import { SearchBar } from '../components/search/SearchBar';
import { SiteGrid } from '../components/sites/SiteGrid';
import { EmptyState } from '../components/ui/EmptyState';
import { useBookTab } from '../context/BookTabContext';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { filterAndSortSites, getCategoryById, getCategorySwatch } from '../lib/sites';
import type { SortOption } from '../types/site';

export function CategoryPage() {
  const { id = '' } = useParams();
  const { allSites, openAddModal } = useBookTab();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortOption>('az');
  const debouncedQuery = useDebouncedValue(query, 120);

  const category = getCategoryById(id);

  const categorySites = useMemo(
    () =>
      filterAndSortSites({
        sites: allSites,
        category: id,
        query: debouncedQuery,
        sort,
      }),
    [allSites, id, debouncedQuery, sort],
  );

  if (!category) {
    return (
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <EmptyState
          icon={<FolderOpen className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />}
          title="Category not found"
          body="This category does not exist in CurioTab"
          actions={
            <Link
              to="/"
              className="bt-btn h-10 px-5 rounded-[8px] bg-[var(--bt-accent)] text-[var(--bt-on-accent)] border border-[var(--bt-border-strong)] text-sm font-medium inline-flex items-center"
            >
              Back to directory
            </Link>
          }
        />
      </div>
    );
  }

  const swatch = getCategorySwatch(category.id);

  return (
    <div className="max-w-[1480px] mx-auto px-4 sm:px-6 lg:px-10 py-8 pb-16 space-y-8">
      <Breadcrumbs items={[{ label: 'CurioTab', to: '/' }, { label: category.label }]} />

      <section className="paper-panel rounded-[12px] overflow-hidden">
        <div className="h-1.5 w-full" style={{ backgroundColor: swatch }} aria-hidden="true" />
        <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-[var(--bt-text-subtle)]">
              <span
                className="w-2.5 h-2.5 rounded-[2px]"
                style={{ backgroundColor: swatch }}
                aria-hidden="true"
              />
              <span className="font-mono-tabular">{categorySites.length} sites</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--bt-text)]">
              {category.label}
            </h1>
            {category.description && (
              <p className="text-sm text-[var(--bt-text-muted)]">{category.description}</p>
            )}
          </div>

          <button
            type="button"
            onClick={() => openAddModal(category.id)}
            className="bt-btn h-10 px-4 rounded-[8px] bg-[var(--bt-accent)] hover:bg-[var(--bt-accent-hover)] text-[var(--bt-on-accent)] border border-[var(--bt-border-strong)] shadow-[var(--bt-shadow-sm)] text-sm font-medium inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
            <span>Add to {category.label}</span>
          </button>
        </div>
      </section>

      <SearchBar
        query={query}
        onQueryChange={setQuery}
        sort={sort}
        onSortChange={setSort}
        totalCount={categorySites.length}
        placeholder={`Filter in ${category.label}`}
      />

      {categorySites.length > 0 ? (
        <SiteGrid sites={categorySites} />
      ) : (
        <EmptyState
          title={`No sites match "${query}"`}
          body="Try clearing the search or add a new site to this category"
          actions={
            <button
              type="button"
              onClick={() => setQuery('')}
              className="bt-btn h-10 px-4 rounded-[8px] paper-panel text-sm font-medium cursor-pointer"
            >
              Clear search
            </button>
          }
        />
      )}
    </div>
  );
}
