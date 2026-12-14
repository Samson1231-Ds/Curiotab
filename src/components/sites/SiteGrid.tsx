import { useEffect, useState } from 'react';
import { useBookTab } from '../../context/BookTabContext';
import type { Site, ViewMode } from '../../types/site';
import { SiteCard } from './SiteCard';

interface SiteGridProps {
  sites: Site[];
  viewMode?: ViewMode;
  showRemoveCustom?: boolean;
  pageSize?: number;
  selectable?: boolean;
  selectedSlugs?: Set<string>;
  onToggleSelect?: (slug: string) => void;
}

export function SiteGrid({
  sites,
  viewMode = 'gallery',
  showRemoveCustom = false,
  pageSize = 18,
  selectable = false,
  selectedSlugs,
  onToggleSelect,
}: SiteGridProps) {
  const { savedSet, toggleSave, removeCustomSite } = useBookTab();
  const [visibleCount, setVisibleCount] = useState(pageSize);

  useEffect(() => {
    setVisibleCount(pageSize);
  }, [sites, pageSize]);

  const visibleSites = sites.slice(0, visibleCount);
  const remaining = sites.length - visibleSites.length;

  const containerClass =
    viewMode === 'list'
      ? 'flex flex-col gap-3'
      : viewMode === 'grid'
        ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-5'
        : 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6';

  return (
    <div className="space-y-6">
      <div className={containerClass}>
        {visibleSites.map((site) => (
          <SiteCard
            key={site.slug}
            site={site}
            saved={savedSet.has(site.slug)}
            viewMode={viewMode}
            onToggleSave={toggleSave}
            onRemoveCustom={removeCustomSite}
            showRemoveCustom={showRemoveCustom}
            selectable={selectable}
            selected={selectedSlugs?.has(site.slug) ?? false}
            onToggleSelect={onToggleSelect}
          />
        ))}
      </div>

      {remaining > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => prev + pageSize)}
            className="bt-btn h-10 px-5 rounded-[8px] paper-panel hover:border-[var(--bt-border-strong)] text-sm font-medium text-[var(--bt-text)] cursor-pointer tabular-nums"
          >
            Load more ({remaining} left)
          </button>
          <button
            type="button"
            onClick={() => setVisibleCount(sites.length)}
            className="bt-btn h-10 px-4 rounded-[8px] bg-[var(--bt-surface-2)] hover:border-[var(--bt-border-strong)] border border-[var(--bt-border)] text-sm font-medium text-[var(--bt-text-muted)] hover:text-[var(--bt-text)] cursor-pointer"
          >
            Show all
          </button>
        </div>
      )}
    </div>
  );
}
