import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Bookmark, Copy, Download, Plus, Upload } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SearchBar } from '../components/search/SearchBar';
import { SiteGrid } from '../components/sites/SiteGrid';
import { EmptyState } from '../components/ui/EmptyState';
import { ImportFormatTooltip } from '../components/ui/ImportFormatTooltip';
import { useBookTab } from '../context/BookTabContext';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { downloadSitesBackup, parseImportDocument } from '../lib/importExport';
import { filterAndSortSites } from '../lib/sites';
import { exportSitesAsDefaultJson } from '../lib/storage';
import type { SortOption } from '../types/site';

export function MyPage() {
  const {
    allSites,
    savedSites,
    customSites,
    openAddModal,
    bulkImportSites,
    pushToast,
  } = useBookTab();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortOption>('newest');
  const [scope, setScope] = useState<'all' | 'custom' | 'directory'>('all');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const debouncedQuery = useDebouncedValue(query, 120);

  const scopedSites = useMemo(() => {
    if (scope === 'custom') return savedSites.filter((s) => s.isCustom);
    if (scope === 'directory') return savedSites.filter((s) => !s.isCustom);
    return savedSites;
  }, [savedSites, scope]);

  const visibleSites = useMemo(
    () =>
      filterAndSortSites({
        sites: scopedSites,
        query: debouncedQuery,
        sort,
      }),
    [scopedSites, debouncedQuery, sort],
  );

  const handleDownloadJson = () => {
    downloadSitesBackup(savedSites, 'json');
    pushToast('Exported your sites as JSON', 'success');
  };

  const handleDownloadCsv = () => {
    downloadSitesBackup(savedSites, 'csv');
    pushToast('Exported your sites as CSV', 'success');
  };

  const handleCopyCustomJson = async () => {
    const target = savedSites.length > 0 ? savedSites : customSites;
    const json = exportSitesAsDefaultJson(target);
    try {
      await navigator.clipboard.writeText(json);
      pushToast(
        `Copied ${target.length} site${target.length === 1 ? '' : 's'} as JSON`,
        'success',
      );
    } catch {
      pushToast('Clipboard unavailable — use Export JSON instead', 'error');
    }
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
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
        pushToast(`Imported ${res.added} sites (${res.errors.length} skipped due to errors)`, 'info');
      }
    } catch {
      pushToast('Could not read that import file', 'error');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="max-w-[1480px] mx-auto px-4 sm:px-6 lg:px-10 py-8 pb-16 space-y-8">
      <section className="paper-panel rounded-[12px] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[var(--bt-text-subtle)]">
            <span className="inline-flex items-center gap-1.5">
              <Bookmark className="w-3.5 h-3.5 text-[var(--bt-bookmark)]" strokeWidth={1.75} aria-hidden="true" />
              <span className="font-mono-tabular">{savedSites.length} saved on this shelf</span>
            </span>
            <span>·</span>
            <span className="font-mono-tabular text-[var(--bt-text-muted)]">
              {allSites.length} live directory sites
            </span>
          </div>

          <h1 className="font-editorial text-3xl sm:text-4xl text-[var(--bt-text)]">
            My page
          </h1>

          <p className="text-sm text-[var(--bt-text-muted)] max-w-2xl">
            Your local-first bookmark shelf with full access to the curated directory, custom additions, and CSV/JSON import &amp; export.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => openAddModal()}
            className="bt-btn h-10 px-4 rounded-[8px] bg-[var(--bt-accent)] hover:bg-[var(--bt-accent-hover)] text-[var(--bt-on-accent)] border border-[var(--bt-border-strong)] shadow-[var(--bt-shadow-sm)] text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
            <span>Add site</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.json,text/csv,application/json"
            onChange={handleFileUpload}
            className="hidden"
            aria-label="Import sites from CSV or JSON file"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="bt-btn h-10 px-3.5 rounded-[8px] bg-[var(--bt-surface-2)] hover:border-[var(--bt-border-strong)] border border-[var(--bt-border)] text-sm font-medium text-[var(--bt-text)] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-4 h-4 text-[var(--bt-accent)]" strokeWidth={1.75} aria-hidden="true" />
            <span>Import CSV / JSON</span>
          </button>

          <ImportFormatTooltip align="right" />

          {savedSites.length > 0 && (
            <>
              <button
                type="button"
                onClick={handleCopyCustomJson}
                className="bt-btn h-10 px-3.5 rounded-[8px] bg-[var(--bt-surface-2)] hover:border-[var(--bt-border-strong)] border border-[var(--bt-border)] text-sm font-medium text-[var(--bt-text)] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-4 h-4 text-[var(--bt-accent)]" strokeWidth={1.75} aria-hidden="true" />
                <span>Copy JSON</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadJson}
                className="bt-btn h-10 px-3.5 rounded-[8px] bg-[var(--bt-surface-2)] hover:border-[var(--bt-border-strong)] border border-[var(--bt-border)] text-sm font-medium text-[var(--bt-text)] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4 text-[var(--bt-accent)]" strokeWidth={1.75} aria-hidden="true" />
                <span>Export JSON</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="bt-btn h-10 px-3.5 rounded-[8px] bg-[var(--bt-surface-2)] hover:border-[var(--bt-border-strong)] border border-[var(--bt-border)] text-sm font-medium text-[var(--bt-text)] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4 text-[var(--bt-accent)]" strokeWidth={1.75} aria-hidden="true" />
                <span>Export CSV</span>
              </button>
            </>
          )}
        </div>
      </section>

      {savedSites.length > 0 ? (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: `All (${savedSites.length})` },
                {
                  id: 'directory',
                  label: `Curated (${savedSites.filter((s) => !s.isCustom).length})`,
                },
                {
                  id: 'custom',
                  label: `Added (${savedSites.filter((s) => s.isCustom).length})`,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setScope(tab.id)}
                className={`bt-btn h-9 px-3.5 rounded-[7px] text-xs font-medium border cursor-pointer tabular-nums ${
                  scope === tab.id
                    ? 'bg-[var(--bt-accent)] text-[var(--bt-on-accent)] border-[var(--bt-border-strong)]'
                    : 'bg-[var(--bt-surface)] border-[var(--bt-border)] text-[var(--bt-text-muted)] hover:text-[var(--bt-text)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <SearchBar
            query={query}
            onQueryChange={setQuery}
            sort={sort}
            onSortChange={setSort}
            totalCount={scopedSites.length}
            placeholder="Filter your saved sites"
          />

          {visibleSites.length > 0 ? (
            <SiteGrid sites={visibleSites} showRemoveCustom />
          ) : (
            <EmptyState
              title="No matching saved sites"
              body="Try another search term or switch tabs above"
              actions={
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setScope('all');
                  }}
                  className="bt-btn h-10 px-4 rounded-[8px] paper-panel text-sm font-medium cursor-pointer"
                >
                  Reset filter
                </button>
              }
            />
          )}
        </>
      ) : (
        <EmptyState
          icon={<Bookmark className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />}
          title="Your page is empty"
          body="Save a site from the homepage, add your own links, or import a CSV or JSON file."
          actions={
            <>
              <Link
                to="/"
                className="bt-btn h-10 px-5 rounded-[8px] paper-panel text-sm font-medium text-[var(--bt-text)] inline-flex items-center"
              >
                Explore CurioTab
              </Link>
              <button
                type="button"
                onClick={() => openAddModal()}
                className="bt-btn h-10 px-5 rounded-[8px] bg-[var(--bt-accent)] text-[var(--bt-on-accent)] border border-[var(--bt-border-strong)] text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                <span>Add a site</span>
              </button>
            </>
          }
        />
      )}
    </div>
  );
}
