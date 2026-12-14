import { memo, useState } from 'react';
import { ArrowUpRight, Bookmark, BookmarkCheck, Check, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getCategoryById, getCategorySwatch, getSiteDomain, PRICE_LABELS } from '../../lib/sites';
import { getFaviconUrl } from '../../lib/url';
import type { Site, ViewMode } from '../../types/site';
import { SitePreviewBanner } from './SitePreviewBanner';

interface SiteCardProps {
  site: Site;
  saved: boolean;
  viewMode?: ViewMode;
  onToggleSave: (slug: string) => void;
  onRemoveCustom?: (slug: string) => void;
  showRemoveCustom?: boolean;
  selectable?: boolean;
  selected?: boolean;
  onToggleSelect?: (slug: string) => void;
}

const FaviconThumb = memo(function FaviconThumb({ site }: { site: Site }) {
  const [failed, setFailed] = useState(false);
  const faviconUrl = getFaviconUrl(site.url);
  const swatch = getCategorySwatch(site.category);
  const monogram = site.name.trim().charAt(0).toUpperCase() || '?';

  return (
    <span className="w-7 h-7 rounded-[6px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] flex items-center justify-center shrink-0 overflow-hidden">
      {faviconUrl && !failed ? (
        <img
          src={faviconUrl}
          alt=""
          onError={() => setFailed(true)}
          className="w-4 h-4 object-contain"
          loading="lazy"
          decoding="async"
        />
      ) : (
        <span className="font-display font-semibold text-xs" style={{ color: swatch }}>
          {monogram}
        </span>
      )}
    </span>
  );
});

export const SiteCard = memo(function SiteCard({
  site,
  saved,
  viewMode = 'gallery',
  onToggleSave,
  onRemoveCustom,
  showRemoveCustom = false,
  selectable = false,
  selected = false,
  onToggleSelect,
}: SiteCardProps) {
  const category = getCategoryById(site.category);
  const swatch = getCategorySwatch(site.category);
  const domain = getSiteDomain(site);

  const selectControl =
    selectable && onToggleSelect ? (
      <button
        type="button"
        onClick={() => onToggleSelect(site.slug)}
        aria-pressed={selected}
        aria-label={selected ? `Deselect ${site.name}` : `Select ${site.name}`}
        className={`bt-btn w-7 h-7 rounded-[6px] border shrink-0 inline-flex items-center justify-center cursor-pointer ${
          selected
            ? 'bg-[var(--bt-accent)] border-[var(--bt-border-strong)] text-[var(--bt-on-accent)]'
            : 'bg-[var(--bt-surface-2)] border-[var(--bt-border)] text-transparent hover:border-[var(--bt-border-strong)]'
        }`}
      >
        <Check className="w-3.5 h-3.5" strokeWidth={2.5} aria-hidden="true" />
      </button>
    ) : null;

  if (viewMode === 'list') {
    return (
      <article
        className={`bt-card rounded-[10px] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          selected ? 'ring-2 ring-[var(--bt-accent)]' : ''
        }`}
      >
        <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
          {selectControl}
          <FaviconThumb site={site} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-[15px] font-semibold text-[var(--bt-text)] leading-snug truncate">
                <Link
                  to={`/site/${site.slug}`}
                  className="hover:text-[var(--bt-accent)] transition-colors"
                >
                  {site.name}
                </Link>
              </h2>
              <span className="font-mono-tabular text-[11px] text-[var(--bt-text-subtle)] truncate">
                {domain}
              </span>
            </div>
            <p className="text-[13px] text-[var(--bt-text-muted)] line-clamp-1 mt-0.5">
              {site.description}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {category && (
            <Link
              to={`/category/${category.id}`}
              className="px-2 py-1 rounded-[5px] text-[11px] font-medium bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-[var(--bt-text-muted)] hover:text-[var(--bt-text)] inline-flex items-center gap-1.5"
            >
              <span
                className="w-2 h-2 rounded-[2px] shrink-0"
                style={{ backgroundColor: swatch }}
                aria-hidden="true"
              />
              <span>{category.label}</span>
            </Link>
          )}
          <span className="px-2 py-1 rounded-[5px] text-[11px] font-medium bg-[var(--bt-surface-2)] text-[var(--bt-text-muted)] border border-[var(--bt-border)]">
            {PRICE_LABELS[site.priceModel]}
          </span>

          <a
            href={site.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open ${site.name} in a new tab`}
            className="bt-btn h-8 px-3 rounded-[6px] bg-[var(--bt-surface-2)] hover:bg-[var(--bt-accent)] hover:text-[var(--bt-on-accent)] border border-[var(--bt-border)] text-xs font-medium text-[var(--bt-text)] inline-flex items-center gap-1"
          >
            <span>Open</span>
            <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
          </a>

          {showRemoveCustom && site.isCustom && onRemoveCustom ? (
            <button
              type="button"
              onClick={() => onRemoveCustom(site.slug)}
              aria-label={`Delete custom site ${site.name}`}
              className="bt-btn h-8 w-8 rounded-[6px] border border-[var(--bt-danger)]/35 bg-[var(--bt-danger-soft)] text-[var(--bt-danger)] inline-flex items-center justify-center cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onToggleSave(site.slug)}
              aria-pressed={saved}
              aria-label={saved ? `Remove ${site.name} from My page` : `Save ${site.name} to My page`}
              className={`bt-btn h-8 w-8 rounded-[6px] border inline-flex items-center justify-center cursor-pointer ${
                saved
                  ? 'bg-[var(--bt-bookmark-soft)] border-[var(--bt-bookmark)] text-[var(--bt-text)]'
                  : 'bg-[var(--bt-surface)] border-[var(--bt-border)] text-[var(--bt-text-muted)] hover:text-[var(--bt-text)] hover:border-[var(--bt-border-strong)]'
              }`}
            >
              {saved ? (
                <BookmarkCheck className="w-4 h-4 text-[var(--bt-bookmark)]" strokeWidth={2} aria-hidden="true" />
              ) : (
                <Bookmark className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      </article>
    );
  }

  if (viewMode === 'grid') {
    return (
      <article
        className={`bt-card rounded-[10px] overflow-hidden flex flex-col justify-between ${
          selected ? 'ring-2 ring-[var(--bt-accent)]' : ''
        }`}
      >
        <div className="h-1 w-full" style={{ backgroundColor: swatch }} aria-hidden="true" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-3">
          <div className="space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                {selectControl}
                <FaviconThumb site={site} />
                <div className="min-w-0">
                  <h2 className="font-display text-[15px] font-semibold text-[var(--bt-text)] leading-snug truncate">
                    <Link
                      to={`/site/${site.slug}`}
                      className="hover:text-[var(--bt-accent)] transition-colors"
                    >
                      {site.name}
                    </Link>
                  </h2>
                  <div className="font-mono-tabular text-[11px] text-[var(--bt-text-subtle)] truncate">
                    {domain}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onToggleSave(site.slug)}
                aria-pressed={saved}
                aria-label={saved ? `Remove ${site.name} from My page` : `Save ${site.name} to My page`}
                className={`bt-btn h-8 w-8 rounded-[6px] border shrink-0 inline-flex items-center justify-center cursor-pointer ${
                  saved
                    ? 'bg-[var(--bt-bookmark-soft)] border-[var(--bt-bookmark)] text-[var(--bt-text)]'
                    : 'bg-[var(--bt-surface-2)] border-[var(--bt-border)] text-[var(--bt-text-muted)] hover:text-[var(--bt-text)]'
                }`}
              >
                {saved ? (
                  <BookmarkCheck className="w-4 h-4 text-[var(--bt-bookmark)]" strokeWidth={2} aria-hidden="true" />
                ) : (
                  <Bookmark className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                )}
              </button>
            </div>

            <p className="text-[13px] text-[var(--bt-text-muted)] line-clamp-2 min-h-[2.45rem]">
              {site.description}
            </p>

            {site.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {site.tags.slice(0, 3).map((tag) => (
                  <span
                    key={tag}
                    className="font-mono-tabular px-2 py-0.5 rounded-[4px] text-[11px] bg-[var(--bt-surface-2)] text-[var(--bt-text-subtle)] border border-[var(--bt-border)]"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-dashed border-[var(--bt-border)]">
            <span className="text-[11px] font-medium text-[var(--bt-text-muted)]">
              {PRICE_LABELS[site.priceModel]}
            </span>

            <div className="flex items-center gap-1.5">
              {showRemoveCustom && site.isCustom && onRemoveCustom && (
                <button
                  type="button"
                  onClick={() => onRemoveCustom(site.slug)}
                  aria-label={`Delete custom site ${site.name}`}
                  className="bt-btn h-7 px-2 rounded-[5px] border border-[var(--bt-danger)]/35 bg-[var(--bt-danger-soft)] text-[var(--bt-danger)] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" strokeWidth={1.75} aria-hidden="true" />
                  <span>Delete</span>
                </button>
              )}
              <a
                href={site.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open ${site.name} in a new tab`}
                className="bt-btn h-7 px-2.5 rounded-[5px] bg-[var(--bt-surface-2)] hover:bg-[var(--bt-accent)] hover:text-[var(--bt-on-accent)] border border-[var(--bt-border)] text-xs font-medium text-[var(--bt-text)] inline-flex items-center gap-1"
              >
                <span>Open</span>
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </article>
    );
  }

  // Default: Gallery view (Tabworthy-inspired browser tab card)
  return (
    <article
      className={`bt-card rounded-[12px] p-4 flex flex-col justify-between gap-4 ${
        selected ? 'ring-2 ring-[var(--bt-accent)]' : ''
      }`}
    >
      <div className="space-y-4">
        <Link
          to={`/site/${site.slug}`}
          className="block rounded-[8px] focus-visible:outline-none"
        >
          <SitePreviewBanner site={site} showHoverVisit />
        </Link>

        <div className="px-1">
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              {selectControl}
              <FaviconThumb site={site} />
              <h2 className="font-display text-[15px] font-semibold text-[var(--bt-text)] leading-snug truncate">
                <Link
                  to={`/site/${site.slug}`}
                  className="hover:text-[var(--bt-accent)] transition-colors"
                >
                  {site.name}
                </Link>
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onToggleSave(site.slug)}
              aria-pressed={saved}
              aria-label={saved ? `Remove ${site.name} from My page` : `Save ${site.name} to My page`}
              title={saved ? 'Saved to My page' : 'Save to My page'}
              className={`bt-btn h-8 w-8 rounded-[6px] border shrink-0 inline-flex items-center justify-center cursor-pointer ${
                saved
                  ? 'bg-[var(--bt-bookmark-soft)] border-[var(--bt-bookmark)] text-[var(--bt-text)]'
                  : 'bg-[var(--bt-surface-2)] border-[var(--bt-border)] text-[var(--bt-text-muted)] hover:text-[var(--bt-text)] hover:border-[var(--bt-border-strong)]'
              }`}
            >
              {saved ? (
                <BookmarkCheck className="w-4 h-4 text-[var(--bt-bookmark)]" strokeWidth={2} aria-hidden="true" />
              ) : (
                <Bookmark className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>
          </div>

          <p className="mt-2 text-[13.5px] text-[var(--bt-text-muted)] line-clamp-2 min-h-[2.55rem]">
            {site.description}
          </p>

          {site.note && (
            <p className="mt-2 text-xs text-[var(--bt-accent)] bg-[var(--bt-accent-soft)] rounded-[6px] px-2.5 py-1.5 line-clamp-2">
              Note: {site.note}
            </p>
          )}
        </div>
      </div>

      <div className="px-1 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-dashed border-[var(--bt-border)]">
          <div className="flex flex-wrap items-center gap-1.5">
            {category && (
              <Link
                to={`/category/${category.id}`}
                className="px-2 py-0.5 rounded-[5px] text-[11px] font-medium bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-[var(--bt-text)] hover:border-[var(--bt-border-strong)] inline-flex items-center gap-1.5"
              >
                <span
                  className="w-2 h-2 rounded-[2px] shrink-0"
                  style={{ backgroundColor: swatch }}
                  aria-hidden="true"
                />
                <span>{category.label}</span>
              </Link>
            )}
            <span className="px-2 py-0.5 rounded-[5px] text-[11px] font-medium bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-[var(--bt-text-muted)]">
              {PRICE_LABELS[site.priceModel]}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {showRemoveCustom && site.isCustom && onRemoveCustom && (
              <button
                type="button"
                onClick={() => onRemoveCustom(site.slug)}
                aria-label={`Delete custom site ${site.name}`}
                className="bt-btn h-7 px-2 rounded-[5px] border border-[var(--bt-danger)]/35 bg-[var(--bt-danger-soft)] text-[var(--bt-danger)] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" strokeWidth={1.75} aria-hidden="true" />
                <span>Delete</span>
              </button>
            )}
            <a
              href={site.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${site.name} in a new tab`}
              className="bt-btn h-7 px-2.5 rounded-[5px] bg-[var(--bt-surface-2)] hover:bg-[var(--bt-accent)] hover:text-[var(--bt-on-accent)] border border-[var(--bt-border)] text-xs font-medium text-[var(--bt-text)] inline-flex items-center gap-1"
            >
              <span>Open</span>
              <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </article>
  );
});
