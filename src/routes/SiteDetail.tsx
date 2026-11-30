import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Calendar,
  Camera,
  Globe,
  Layers,
  Tag,
  Trash2,
  Upload,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Breadcrumbs } from '../components/layout/Breadcrumbs';
import { SiteGrid } from '../components/sites/SiteGrid';
import { SitePreviewBanner } from '../components/sites/SitePreviewBanner';
import { EmptyState } from '../components/ui/EmptyState';
import { useBookTab } from '../context/BookTabContext';
import {
  captureOpenTabThumbnail,
  compressBlobToThumbnail,
  deleteSitePreview,
  loadSitePreview,
  saveSitePreview,
} from '../lib/previewStore';
import {
  getCategoryById,
  getCategorySwatch,
  getCollectionById,
  getRelatedSites,
  getSiteDomain,
  PRICE_LABELS,
} from '../lib/sites';

export function SiteDetail() {
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const { allSites, isSaved, toggleSave, updateSiteNote, removeCustomSite, pushToast } = useBookTab();

  const site = allSites.find((s) => s.slug === slug);
  const [noteInput, setNoteInput] = useState(site?.note ?? '');
  const [hasLocalPreview, setHasLocalPreview] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setNoteInput(site?.note ?? '');
    if (site?.slug) {
      loadSitePreview(site.slug).then((data) => setHasLocalPreview(Boolean(data)));
    }
  }, [site?.slug, site?.note]);

  const relatedSites = useMemo(
    () => (site ? getRelatedSites(site, allSites, 4) : []),
    [site, allSites],
  );

  if (!site) {
    return (
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <EmptyState
          title="Website not found"
          body="This entry may have been removed or the link is mistyped"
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

  const category = getCategoryById(site.category);
  const swatch = getCategorySwatch(site.category);
  const saved = isSaved(site.slug);
  const domain = getSiteDomain(site);

  const handleDeleteCustom = () => {
    removeCustomSite(site.slug);
    navigate('/');
  };

  const handleCaptureTab = async () => {
    setCapturing(true);
    try {
      const compressed = await captureOpenTabThumbnail();
      await saveSitePreview(site.slug, compressed);
      setHasLocalPreview(true);
      pushToast('Captured compressed WebP preview locally', 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Preview capture cancelled', 'info');
    } finally {
      setCapturing(false);
    }
  };

  const handleUploadPreview = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressBlobToThumbnail(file);
      await saveSitePreview(site.slug, compressed);
      setHasLocalPreview(true);
      pushToast('Saved compressed WebP preview locally', 'success');
    } catch {
      pushToast('Could not process that image file', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleRemovePreview = async () => {
    await deleteSitePreview(site.slug);
    setHasLocalPreview(false);
    pushToast('Removed local preview', 'info');
  };

  return (
    <div className="max-w-[1480px] mx-auto px-4 sm:px-6 lg:px-10 py-8 pb-16 space-y-10">
      <div>
        <Breadcrumbs
          items={[
            { label: 'CurioTab', to: '/' },
            ...(category ? [{ label: category.label, to: `/category/${category.id}` }] : []),
            { label: site.name },
          ]}
        />

        <div className="paper-panel rounded-[12px] p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          <div className="lg:col-span-5 space-y-3">
            <SitePreviewBanner site={site} tall />

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={capturing}
                onClick={handleCaptureTab}
                className="bt-btn h-9 px-3 rounded-[8px] bg-[var(--bt-surface-2)] hover:border-[var(--bt-border-strong)] border border-[var(--bt-border)] text-xs font-medium text-[var(--bt-text)] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Camera className="w-3.5 h-3.5 text-[var(--bt-accent)]" strokeWidth={1.75} aria-hidden="true" />
                <span>{capturing ? 'Capturing...' : 'Capture open tab'}</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleUploadPreview}
                className="hidden"
                aria-label="Upload preview image"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="bt-btn h-9 px-3 rounded-[8px] bg-[var(--bt-surface-2)] hover:border-[var(--bt-border-strong)] border border-[var(--bt-border)] text-xs font-medium text-[var(--bt-text)] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-[var(--bt-accent)]" strokeWidth={1.75} aria-hidden="true" />
                <span>Upload image</span>
              </button>

              {hasLocalPreview && (
                <button
                  type="button"
                  onClick={handleRemovePreview}
                  className="bt-btn h-9 px-3 rounded-[8px] bg-[var(--bt-danger-soft)] border border-[var(--bt-danger)]/30 text-xs font-medium text-[var(--bt-danger)] cursor-pointer"
                >
                  Clear preview
                </button>
              )}
            </div>
            <p className="text-[11px] text-[var(--bt-text-subtle)]">
              Previews are compressed to WebP (640x400) and stored locally in IndexedDB with zero external requests.
            </p>
          </div>

          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              {category && (
                <Link
                  to={`/category/${category.id}`}
                  className="px-2.5 py-1 rounded-[6px] text-xs font-medium bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-[var(--bt-text)] hover:border-[var(--bt-border-strong)] inline-flex items-center gap-1.5"
                >
                  <span
                    className="w-2 h-2 rounded-[2px]"
                    style={{ backgroundColor: swatch }}
                    aria-hidden="true"
                  />
                  <span>{category.label}</span>
                </Link>
              )}
              <span className="px-2.5 py-1 rounded-[6px] text-xs font-medium bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-[var(--bt-text-muted)]">
                {PRICE_LABELS[site.priceModel]}
              </span>
            </div>

            <div>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--bt-text)] tracking-[-0.02em] mb-2">
                {site.name}
              </h1>
              <p className="text-[15px] text-[var(--bt-text-muted)] leading-relaxed">
                {site.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href={site.url}
                target="_blank"
                rel="noopener noreferrer"
                className="bt-btn h-11 px-5 rounded-[8px] bg-[var(--bt-accent)] hover:bg-[var(--bt-accent-hover)] text-[var(--bt-on-accent)] border border-[var(--bt-border-strong)] shadow-[var(--bt-shadow-sm)] text-sm font-medium inline-flex items-center gap-2"
              >
                <span>Open {site.name}</span>
                <ArrowUpRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={() => toggleSave(site.slug)}
                aria-pressed={saved}
                className={`bt-btn h-11 px-4 rounded-[8px] text-sm font-medium inline-flex items-center gap-2 border cursor-pointer ${
                  saved
                    ? 'bg-[var(--bt-bookmark-soft)] border-[var(--bt-bookmark)] text-[var(--bt-text)]'
                    : 'bg-[var(--bt-surface-2)] border-[var(--bt-border)] text-[var(--bt-text)] hover:border-[var(--bt-border-strong)]'
                }`}
              >
                {saved ? (
                  <>
                    <BookmarkCheck className="w-4 h-4 text-[var(--bt-bookmark)]" strokeWidth={2} aria-hidden="true" />
                    <span>Saved to My page</span>
                  </>
                ) : (
                  <>
                    <Bookmark className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                    <span>Save to My page</span>
                  </>
                )}
              </button>

              {site.isCustom && (
                <button
                  type="button"
                  onClick={handleDeleteCustom}
                  className="bt-btn h-11 px-4 rounded-[8px] border border-[var(--bt-danger)]/35 bg-[var(--bt-danger-soft)] text-[var(--bt-danger)] text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>Delete custom site</span>
                </button>
              )}
            </div>

            {/* Metadata grid */}
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-dashed border-[var(--bt-border)] text-sm">
              <div className="flex items-center gap-2.5 text-[var(--bt-text-muted)]">
                <Globe className="w-4 h-4 text-[var(--bt-accent)] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <dt className="sr-only">Address</dt>
                <dd className="font-mono-tabular truncate text-[13px] text-[var(--bt-text)]">{domain}</dd>
              </div>
              <div className="flex items-center gap-2.5 text-[var(--bt-text-muted)]">
                <Calendar className="w-4 h-4 text-[var(--bt-accent)] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <dt className="sr-only">Date added</dt>
                <dd className="font-mono-tabular text-[13px]">Added {site.addedAt}</dd>
              </div>
            </dl>

            {/* Tags */}
            {site.tags.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <Tag className="w-4 h-4 text-[var(--bt-text-subtle)]" strokeWidth={1.75} aria-hidden="true" />
                {site.tags.map((tag) => (
                  <Link
                    key={tag}
                    to={`/?tag=${encodeURIComponent(tag)}`}
                    className="font-mono-tabular px-2.5 py-1 rounded-[5px] text-xs bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-[var(--bt-text-muted)] hover:text-[var(--bt-text)] hover:border-[var(--bt-border-strong)] transition-colors"
                  >
                    #{tag}
                  </Link>
                ))}
              </div>
            )}

            {/* Featured in collections */}
            {site.collections.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <Layers className="w-4 h-4 text-[var(--bt-text-subtle)]" strokeWidth={1.75} aria-hidden="true" />
                <span className="text-xs font-medium text-[var(--bt-text-subtle)]">
                  Collections:
                </span>
                {site.collections.map((colId) => {
                  const col = getCollectionById(colId);
                  if (!col) return null;
                  return (
                    <Link
                      key={col.id}
                      to={`/?col=${encodeURIComponent(col.id)}`}
                      className="px-2.5 py-1 rounded-[5px] text-xs font-medium bg-[var(--bt-accent-soft)] text-[var(--bt-accent)] hover:underline"
                    >
                      {col.title}
                    </Link>
                  );
                })}
              </div>
            )}

            {/* Personal Note */}
            <div className="pt-4 border-t border-dashed border-[var(--bt-border)]">
              <label
                htmlFor="detail-note"
                className="block text-xs font-medium text-[var(--bt-text-subtle)] mb-2"
              >
                Personal note (saved in your browser)
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="detail-note"
                  type="text"
                  maxLength={280}
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Add a reminder or note about this website"
                  className="flex-1 h-10 px-3 rounded-[8px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-sm text-[var(--bt-text)] focus:bg-[var(--bt-surface)] focus:border-[var(--bt-accent)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => updateSiteNote(site.slug, noteInput)}
                  className="bt-btn h-10 px-4 rounded-[8px] bg-[var(--bt-surface-2)] hover:border-[var(--bt-border-strong)] border border-[var(--bt-border)] text-sm font-medium text-[var(--bt-text)] cursor-pointer"
                >
                  Save note
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Websites like this */}
      {relatedSites.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-[var(--bt-text)]">
              Similar websites
            </h2>
            {category && (
              <Link
                to={`/category/${category.id}`}
                className="text-sm font-medium text-[var(--bt-accent)] hover:underline"
              >
                View all in {category.label}
              </Link>
            )}
          </div>
          <SiteGrid sites={relatedSites} viewMode="gallery" />
        </section>
      )}
    </div>
  );
}
