import { ArrowUpDown, Search, X } from 'lucide-react';
import type { SortOption } from '../../types/site';

interface SearchBarProps {
  query: string;
  onQueryChange: (value: string) => void;
  sort: SortOption;
  onSortChange: (value: SortOption) => void;
  totalCount: number;
  placeholder?: string;
}

export function SearchBar({
  query,
  onQueryChange,
  sort,
  onSortChange,
  totalCount,
  placeholder = 'Filter by name, domain, or tag',
}: SearchBarProps) {
  return (
    <div
      role="search"
      aria-label="Filter websites"
      className="paper-panel rounded-[10px] p-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
    >
      <div className="relative flex-1 flex items-center">
        <Search
          className="w-4 h-4 text-[var(--bt-text-subtle)] absolute left-3 pointer-events-none"
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder={`${placeholder} (${totalCount})`}
          aria-label="Filter websites"
          className="w-full h-10 pl-9 pr-9 rounded-[8px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-sm text-[var(--bt-text)] placeholder:text-[var(--bt-text-subtle)] focus:bg-[var(--bt-surface)] focus:border-[var(--bt-accent)] focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => onQueryChange('')}
            aria-label="Clear filter"
            className="absolute right-2 w-7 h-7 rounded-[6px] inline-flex items-center justify-center text-[var(--bt-text-muted)] hover:text-[var(--bt-text)] hover:bg-[var(--bt-surface)] cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <label
          htmlFor="local-sort-select"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--bt-text-muted)] pl-1"
        >
          <ArrowUpDown className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
          <span>Sort</span>
        </label>
        <select
          id="local-sort-select"
          value={sort}
          onChange={(e) => onSortChange(e.target.value as SortOption)}
          className="h-10 px-3 rounded-[8px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-sm font-medium text-[var(--bt-text)] cursor-pointer"
        >
          <option value="az">A to Z</option>
          <option value="newest">Newest first</option>
        </select>
      </div>
    </div>
  );
}
