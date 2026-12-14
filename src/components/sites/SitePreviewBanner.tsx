import { memo, useEffect, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { loadSitePreview, subscribePreviewChanges } from '../../lib/previewStore';
import { getCategorySwatch, getSiteDomain } from '../../lib/sites';
import { getFaviconUrl } from '../../lib/url';
import type { Site } from '../../types/site';

interface SitePreviewBannerProps {
  site: Site;
  tall?: boolean;
  showHoverVisit?: boolean;
}

export const SitePreviewBanner = memo(function SitePreviewBanner({
  site,
  tall = false,
  showHoverVisit = false,
}: SitePreviewBannerProps) {
  const [faviconError, setFaviconError] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [localPreview, setLocalPreview] = useState<string | null>(null);

  const domain = getSiteDomain(site);
  const faviconUrl = getFaviconUrl(site.url);
  const swatch = getCategorySwatch(site.category);
  const monogram = site.name.trim().charAt(0).toUpperCase() || '?';

  useEffect(() => {
    let active = true;
    const refresh = () => {
      loadSitePreview(site.slug).then((dataUrl) => {
        if (active) {
          setLocalPreview(dataUrl);
          setImageError(false);
        }
      });
    };
    refresh();
    const unsub = subscribePreviewChanges(site.slug, refresh);
    return () => {
      active = false;
      unsub();
    };
  }, [site.slug]);

  const previewSrc = localPreview || site.screenshot;

  return (
    <div className="overflow-hidden rounded-[8px] border border-[var(--bt-border)] bg-[var(--bt-surface-2)]">
      {/* Top browser-tab chrome bar */}
      <div
        className="flex items-center justify-between gap-2 px-3 py-1.5 border-b border-[var(--bt-border)]"
        style={{ backgroundColor: swatch, color: 'var(--cat-on-swatch)' }}
      >
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="w-2 h-2 rounded-[2px] bg-current opacity-75" />
          <span className="w-2 h-2 rounded-[2px] bg-current opacity-45" />
          <span className="w-2 h-2 rounded-[2px] bg-current opacity-45" />
        </div>
        <span className="font-mono-tabular text-[11px] px-2 py-0.5 rounded-[4px] bg-[var(--bt-surface)] text-[var(--bt-text)] border border-[var(--bt-border)] truncate max-w-[75%]">
          {domain}
        </span>
      </div>

      {/* Preview stage */}
      {previewSrc && !imageError ? (
        <div className={`relative overflow-hidden stage-paper flex items-center justify-center p-1.5 ${tall ? 'h-56 sm:h-64' : 'h-32'}`}>
          <img
            src={previewSrc}
            alt={`Preview of ${site.name}`}
            onError={() => setImageError(true)}
            className="max-w-full max-h-full w-full h-full object-contain rounded-[4px] transition-transform duration-300 group-hover:scale-[1.02]"
            loading="lazy"
            decoding="async"
          />
          {showHoverVisit && (
            <span className="bt-visit-pill pointer-events-none absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-[6px] bg-[var(--bt-accent)] text-[var(--bt-on-accent)] border border-[var(--bt-border-strong)] text-xs font-medium inline-flex items-center gap-1 shadow-[var(--bt-shadow-sm)]">
              <span>Inspect</span>
              <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
            </span>
          )}
        </div>
      ) : (
        <div
          className={`relative stage-paper flex flex-col items-center justify-center p-4 ${
            tall ? 'h-48 sm:h-56' : 'h-28'
          }`}
        >
          {/* Minimal translucent frosted glass icon with glowing ambient backing */}
          <span className={`glass-icon-wrap ${tall ? 'rounded-[14px]' : 'rounded-[10px]'}`}>
            <span
              className={`${
                tall ? 'w-14 h-14 rounded-[14px]' : 'w-11 h-11 rounded-[10px]'
              } glass-icon-badge flex items-center justify-center overflow-hidden`}
            >
              {faviconUrl && !faviconError ? (
                <img
                  src={faviconUrl}
                  alt=""
                  onError={() => setFaviconError(true)}
                  className={tall ? 'w-8 h-8 object-contain' : 'w-6 h-6 object-contain'}
                  loading="lazy"
                  decoding="async"
                />
              ) : (
                <span className="font-display font-semibold text-base" style={{ color: swatch }}>
                  {monogram}
                </span>
              )}
            </span>
          </span>

          <span className="mt-2 font-mono-tabular text-[11px] text-[var(--bt-text-subtle)] truncate max-w-full">
            {site.isCustom ? 'Community entry' : domain}
          </span>

          {showHoverVisit && (
            <span className="bt-visit-pill pointer-events-none absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-[6px] bg-[var(--bt-accent)] text-[var(--bt-on-accent)] border border-[var(--bt-border-strong)] text-xs font-medium inline-flex items-center gap-1 shadow-[var(--bt-shadow-sm)]">
              <span>Inspect</span>
              <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
            </span>
          )}
        </div>
      )}
    </div>
  );
});
