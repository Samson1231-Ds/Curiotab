import { CATEGORIES, getCategorySwatch } from '../../lib/sites';
import type { Site } from '../../types/site';

interface CategoryChipsProps {
  sites: Site[];
  activeCategory: string;
  onSelectCategory: (categoryId: string) => void;
}

export function CategoryChips({
  sites,
  activeCategory,
  onSelectCategory,
}: CategoryChipsProps) {
  const counts = new Map<string, number>();
  for (const site of sites) {
    counts.set(site.category, (counts.get(site.category) ?? 0) + 1);
  }

  return (
    <div aria-label="Categories" className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => onSelectCategory('')}
        aria-pressed={activeCategory === ''}
        className={`bt-btn h-9 px-3.5 rounded-[7px] text-sm font-medium inline-flex items-center gap-2 border cursor-pointer ${
          activeCategory === ''
            ? 'bg-[var(--bt-accent)] text-[var(--bt-on-accent)] border-[var(--bt-border-strong)]'
            : 'paper-panel text-[var(--bt-text-muted)] hover:text-[var(--bt-text)]'
        }`}
      >
        <span>All</span>
        <span className="font-mono-tabular text-xs opacity-80">{sites.length}</span>
      </button>

      {CATEGORIES.map((cat) => {
        const count = counts.get(cat.id) ?? 0;
        const active = activeCategory === cat.id;
        const swatch = getCategorySwatch(cat.id);
        return (
          <button
            key={cat.id}
            type="button"
            onClick={() => onSelectCategory(active ? '' : cat.id)}
            aria-pressed={active}
            style={
              active
                ? { backgroundColor: swatch, color: 'var(--cat-on-swatch)' }
                : undefined
            }
            className={`bt-btn h-9 px-3.5 rounded-[7px] text-sm font-medium inline-flex items-center gap-2 border cursor-pointer ${
              active
                ? 'border-[var(--bt-border-strong)]'
                : 'paper-panel text-[var(--bt-text-muted)] hover:text-[var(--bt-text)]'
            }`}
          >
            <span
              className="w-2 h-2 rounded-[2px] shrink-0"
              style={{ backgroundColor: active ? 'var(--cat-on-swatch)' : swatch }}
              aria-hidden="true"
            />
            <span>{cat.label}</span>
            <span className="font-mono-tabular text-xs opacity-80">{count}</span>
          </button>
        );
      })}
    </div>
  );
}
