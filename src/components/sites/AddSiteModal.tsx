import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Check, FileJson, Plus, Upload, X } from 'lucide-react';
import { useBookTab } from '../../context/BookTabContext';
import { parseImportDocument } from '../../lib/importExport';
import { compressBlobToThumbnail, saveSitePreview } from '../../lib/previewStore';
import { CATEGORIES, getPopularTags } from '../../lib/sites';
import type { CustomSiteInput, PriceModel } from '../../types/site';
import { ImportFormatTooltip } from '../ui/ImportFormatTooltip';

export function AddSiteModal() {
  const {
    allSites,
    allCategories,
    customTags,
    addModalOpen,
    addModalDefaultCategory,
    closeAddModal,
    addCustomSite,
    bulkImportSites,
  } = useBookTab();

  const [tab, setTab] = useState<'single' | 'bulk'>('single');
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(addModalDefaultCategory);
  const [priceModel, setPriceModel] = useState<PriceModel>('free');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [customTagInput, setCustomTagInput] = useState('');
  const [note, setNote] = useState('');
  const [screenshot, setScreenshot] = useState('');
  const [localPreviewDataUrl, setLocalPreviewDataUrl] = useState<string | null>(null);
  const previewFileRef = useRef<HTMLInputElement>(null);
  const bulkFileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');

  const [bulkText, setBulkText] = useState('');
  const [bulkReport, setBulkReport] = useState('');

  const availableTags = useMemo(() => {
    const popular = getPopularTags(allSites, 30).map((t) => t.tag);
    return Array.from(new Set([...selectedTags, ...customTags, ...popular]));
  }, [allSites, customTags, selectedTags]);

  useEffect(() => {
    if (addModalOpen) {
      setCategory(addModalDefaultCategory || 'utilities');
      setError('');
      setBulkReport('');
    }
  }, [addModalOpen, addModalDefaultCategory]);

  useEffect(() => {
    if (!addModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAddModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [addModalOpen, closeAddModal]);

  if (!addModalOpen) return null;

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) => {
      if (prev.includes(tag)) {
        return prev.filter((t) => t !== tag);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), tag];
      }
      return [...prev, tag];
    });
  };

  const handleAddCustomTag = () => {
    const clean = customTagInput
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 24);
    if (!clean) return;
    if (!selectedTags.includes(clean)) {
      setSelectedTags((prev) => (prev.length >= 3 ? [...prev.slice(1), clean] : [...prev, clean]));
    }
    setCustomTagInput('');
  };

  const resetSingle = () => {
    setName('');
    setUrl('');
    setDescription('');
    setSelectedTags([]);
    setCustomTagInput('');
    setNote('');
    setScreenshot('');
    setLocalPreviewDataUrl(null);
    setError('');
  };

  const handlePreviewFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressBlobToThumbnail(file);
      setLocalPreviewDataUrl(compressed);
    } catch {
      setError('Could not compress that preview image.');
    } finally {
      e.target.value = '';
    }
  };

  const handleBulkFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setBulkReport('');
    try {
      const text = await file.text();
      const parsed = parseImportDocument(text, file.name);
      if (parsed.error) {
        setError(parsed.error);
        return;
      }
      const res = bulkImportSites(parsed.inputs);
      if (res.added > 0 && res.errors.length === 0) {
        closeAddModal();
        return;
      }
      setBulkReport(
        `Added ${res.added}, skipped ${res.skipped} duplicate(s)${
          res.errors.length > 0 ? `. Errors: ${res.errors.slice(0, 3).join('; ')}` : ''
        }`,
      );
    } catch {
      setError('Could not read the uploaded file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSingleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const res = addCustomSite({
      name,
      url,
      description,
      category,
      priceModel,
      tags: selectedTags,
      note,
      screenshot,
    });

    if (!res.ok) {
      setError(res.error ?? 'Could not add site.');
      return;
    }

    if (localPreviewDataUrl && res.site) {
      await saveSitePreview(res.site.slug, localPreviewDataUrl);
    }

    resetSingle();
    closeAddModal();
  };

  const handleBulkSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBulkReport('');
    const trimmed = bulkText.trim();
    if (!trimmed) {
      setError('Paste lines or JSON first.');
      return;
    }

    let inputs: CustomSiteInput[] = [];

    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        const list = Array.isArray(parsed) ? parsed : parsed.sites;
        if (!Array.isArray(list)) {
          setError('JSON must be an array of sites or an object with a "sites" array.');
          return;
        }
        inputs = list.map((item) => ({
          name: String(item.name ?? item.title ?? ''),
          url: String(item.url ?? ''),
          description: item.description ? String(item.description) : undefined,
          category: item.category ? String(item.category) : category,
          priceModel: item.priceModel as PriceModel | undefined,
          tags: Array.isArray(item.tags) ? item.tags.map(String) : undefined,
          note: item.note ? String(item.note) : undefined,
        }));
      } catch {
        setError('Invalid JSON syntax. Check brackets and quotes.');
        return;
      }
    } else {
      const lines = trimmed
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      inputs = lines.map((line) => {
        const parts = line.split('|').map((p) => p.trim());
        if (parts.length >= 2) {
          return {
            name: parts[0],
            url: parts[1],
            description: parts[2] ?? undefined,
            category,
          };
        }
        return {
          name: line.replace(/^https?:\/\//i, '').split('/')[0] || line,
          url: line,
          category,
        };
      });
    }

    const result = bulkImportSites(inputs);
    if (result.added > 0 && result.errors.length === 0) {
      setBulkText('');
      closeAddModal();
      return;
    }

    setBulkReport(
      `Added ${result.added}, skipped ${result.skipped} duplicate(s)${
        result.errors.length > 0 ? `. Errors: ${result.errors.slice(0, 3).join('; ')}` : ''
      }`,
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-site-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeAddModal();
      }}
    >
      <div className="bt-popover-in paper-panel-strong rounded-[14px] w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
        <div className="flex items-center justify-between gap-4 mb-5">
          <div>
            <h2 id="add-site-modal-title" className="font-display text-xl font-semibold text-[var(--bt-text)]">
              Add sites manually
            </h2>
            <p className="text-xs text-[var(--bt-text-muted)] mt-0.5">
              Updates the live local directory and saves to your shelf
            </p>
          </div>
          <button
            type="button"
            onClick={closeAddModal}
            aria-label="Close modal"
            className="w-9 h-9 rounded-[8px] inline-flex items-center justify-center text-[var(--bt-text-muted)] hover:text-[var(--bt-text)] hover:bg-[var(--bt-surface-2)] cursor-pointer"
          >
            <X className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-2 p-1 rounded-[10px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] mb-5">
          <button
            type="button"
            onClick={() => {
              setTab('single');
              setError('');
            }}
            className={`flex-1 h-9 rounded-[7px] text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              tab === 'single'
                ? 'bg-[var(--bt-accent)] text-[var(--bt-on-accent)]'
                : 'text-[var(--bt-text-muted)] hover:text-[var(--bt-text)]'
            }`}
          >
            <Plus className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
            Single site
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('bulk');
              setError('');
            }}
            className={`flex-1 h-9 rounded-[7px] text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              tab === 'bulk'
                ? 'bg-[var(--bt-accent)] text-[var(--bt-on-accent)]'
                : 'text-[var(--bt-text-muted)] hover:text-[var(--bt-text)]'
            }`}
          >
            <FileJson className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            Bulk / CSV / JSON
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-[8px] px-3.5 py-2.5 text-sm font-medium bg-[var(--bt-danger-soft)] text-[var(--bt-danger)] border border-[var(--bt-danger)]/30"
          >
            {error}
          </div>
        )}

        {bulkReport && (
          <div className="mb-4 rounded-[8px] px-3.5 py-2.5 text-sm font-medium bg-[var(--bt-accent-soft)] text-[var(--bt-accent)]">
            {bulkReport}
          </div>
        )}

        {tab === 'single' ? (
          <form onSubmit={handleSingleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="site-title"
                  className="block text-sm font-medium text-[var(--bt-text)] mb-1"
                >
                  Title <span className="text-[var(--bt-danger)]">*</span>
                </label>
                <input
                  id="site-title"
                  type="text"
                  required
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Excalidraw"
                  className="w-full h-10 px-3 rounded-[8px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-sm text-[var(--bt-text)]"
                />
              </div>

              <div>
                <label
                  htmlFor="site-url"
                  className="block text-sm font-medium text-[var(--bt-text)] mb-1"
                >
                  Web address <span className="text-[var(--bt-danger)]">*</span>
                </label>
                <input
                  id="site-url"
                  type="text"
                  required
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://excalidraw.com"
                  className="w-full h-10 px-3 rounded-[8px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-sm text-[var(--bt-text)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="site-category"
                  className="block text-sm font-medium text-[var(--bt-text)] mb-1"
                >
                  Category
                </label>
                <select
                  id="site-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full h-10 px-3 rounded-[8px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-sm text-[var(--bt-text)]"
                >
                  {(allCategories.length > 0 ? allCategories : CATEGORIES).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="site-price"
                  className="block text-sm font-medium text-[var(--bt-text)] mb-1"
                >
                  Price model
                </label>
                <select
                  id="site-price"
                  value={priceModel}
                  onChange={(e) => setPriceModel(e.target.value as PriceModel)}
                  className="w-full h-10 px-3 rounded-[8px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-sm text-[var(--bt-text)]"
                >
                  <option value="free">Free</option>
                  <option value="freemium">Freemium</option>
                  <option value="open-source">Open source</option>
                  <option value="paid">Paid</option>
                  <option value="donation">Donation</option>
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="site-desc"
                className="block text-sm font-medium text-[var(--bt-text)] mb-1"
              >
                Description <span className="text-xs text-[var(--bt-text-subtle)]">(optional, max 160 chars)</span>
              </label>
              <input
                id="site-desc"
                type="text"
                maxLength={160}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="One-line summary of what this site does"
                className="w-full h-10 px-3 rounded-[8px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-sm text-[var(--bt-text)]"
              />
            </div>

            {/* Interactive Tag Selector */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-[var(--bt-text)]">
                  Select tags{' '}
                  <span className="text-xs text-[var(--bt-text-subtle)]">(choose up to 3)</span>
                </span>
                <span className="font-mono-tabular text-xs text-[var(--bt-accent)]">
                  {selectedTags.length}/3 selected
                </span>
              </div>

              <div
                role="group"
                aria-label="Select tags"
                className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-3 rounded-[10px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)]"
              >
                {availableTags.map((tag) => {
                  const active = selectedTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      aria-pressed={active}
                      className={`bt-btn font-mono-tabular px-2.5 py-1 rounded-[6px] text-xs border inline-flex items-center gap-1 cursor-pointer ${
                        active
                          ? 'bg-[var(--bt-accent)] text-[var(--bt-on-accent)] border-[var(--bt-border-strong)]'
                          : 'bg-[var(--bt-surface)] border-[var(--bt-border)] text-[var(--bt-text-muted)] hover:text-[var(--bt-text)] hover:border-[var(--bt-border-strong)]'
                      }`}
                    >
                      {active && <Check className="w-3 h-3" strokeWidth={2.2} aria-hidden="true" />}
                      <span>#{tag}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={customTagInput}
                  onChange={(e) => setCustomTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomTag();
                    }
                  }}
                  placeholder="Optional: add a custom tag"
                  aria-label="Add a custom tag"
                  className="flex-1 h-9 px-3 rounded-[8px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-xs text-[var(--bt-text)]"
                />
                <button
                  type="button"
                  onClick={handleAddCustomTag}
                  className="bt-btn h-9 px-3 rounded-[8px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-xs font-medium text-[var(--bt-text)] cursor-pointer"
                >
                  Add tag
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
              <div>
                <label
                  htmlFor="site-screenshot"
                  className="block text-sm font-medium text-[var(--bt-text)] mb-1"
                >
                  Preview image URL <span className="text-xs text-[var(--bt-text-subtle)]">(optional)</span>
                </label>
                <input
                  id="site-screenshot"
                  type="url"
                  value={screenshot}
                  onChange={(e) => setScreenshot(e.target.value)}
                  placeholder="https://..."
                  className="w-full h-10 px-3 rounded-[8px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-sm text-[var(--bt-text)]"
                />
              </div>

              <div>
                <input
                  ref={previewFileRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePreviewFile}
                  className="hidden"
                  aria-label="Upload compressed thumbnail preview"
                />
                <button
                  type="button"
                  onClick={() => previewFileRef.current?.click()}
                  className="bt-btn w-full h-10 px-3 rounded-[8px] bg-[var(--bt-surface-2)] hover:border-[var(--bt-border-strong)] border border-[var(--bt-border)] text-xs font-medium text-[var(--bt-text)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-[var(--bt-accent)]" strokeWidth={1.75} aria-hidden="true" />
                  <span>{localPreviewDataUrl ? 'Compressed WebP attached' : 'Or upload compressed screenshot'}</span>
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="site-note"
                className="block text-sm font-medium text-[var(--bt-text)] mb-1"
              >
                Personal note <span className="text-xs text-[var(--bt-text-subtle)]">(optional, max 280 chars)</span>
              </label>
              <textarea
                id="site-note"
                rows={2}
                maxLength={280}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Why you saved this resource"
                className="w-full p-3 rounded-[8px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-sm text-[var(--bt-text)]"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={closeAddModal}
                className="h-10 px-4 rounded-[8px] border border-[var(--bt-border)] text-sm font-medium text-[var(--bt-text-muted)] hover:text-[var(--bt-text)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bt-btn h-10 px-5 rounded-[8px] bg-[var(--bt-accent)] hover:bg-[var(--bt-accent-hover)] text-[var(--bt-on-accent)] border border-[var(--bt-border-strong)] text-sm font-medium cursor-pointer"
              >
                Add to CurioTab
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleBulkSubmit} className="space-y-4">
            <div className="rounded-[10px] p-4 bg-[var(--bt-surface-2)] border border-[var(--bt-border)] flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="text-xs font-semibold text-[var(--bt-text)]">
                  Auto-import from CSV or JSON document
                </div>
                <div className="text-[11px] text-[var(--bt-text-muted)]">
                  Upload a file and sites are validated and added automatically.
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  ref={bulkFileRef}
                  type="file"
                  accept=".csv,.json,text/csv,application/json"
                  onChange={handleBulkFileUpload}
                  className="hidden"
                  aria-label="Upload CSV or JSON file"
                />
                <button
                  type="button"
                  onClick={() => bulkFileRef.current?.click()}
                  className="bt-btn h-9 px-3 rounded-[8px] bg-[var(--bt-surface)] border border-[var(--bt-border-strong)] text-xs font-medium text-[var(--bt-text)] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-[var(--bt-accent)]" strokeWidth={1.75} aria-hidden="true" />
                  <span>Upload CSV / JSON</span>
                </button>
                <ImportFormatTooltip align="right" />
              </div>
            </div>

            <div>
              <label
                htmlFor="bulk-category"
                className="block text-sm font-medium text-[var(--bt-text)] mb-1"
              >
                Default category (for plain text lines)
              </label>
              <select
                id="bulk-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-10 px-3 rounded-[8px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-sm text-[var(--bt-text)]"
              >
                {(allCategories.length > 0 ? allCategories : CATEGORIES).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="bulk-textarea"
                className="block text-sm font-medium text-[var(--bt-text)] mb-1"
              >
                Paste sites (one per line as{' '}
                <code className="font-mono-tabular text-xs px-1 py-0.5 rounded-[4px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)]">
                  Title | https://url | Description
                </code>{' '}
                or JSON array)
              </label>
              <textarea
                id="bulk-textarea"
                rows={7}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={
                  'Excalidraw | https://excalidraw.com | Virtual hand-drawn whiteboard\nCyberChef | https://gchq.github.io/CyberChef/ | Cyber Swiss Army Knife'
                }
                className="w-full p-3 rounded-[8px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-sm font-mono text-[var(--bt-text)]"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={closeAddModal}
                className="h-10 px-4 rounded-[8px] border border-[var(--bt-border)] text-sm font-medium text-[var(--bt-text-muted)] hover:text-[var(--bt-text)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bt-btn h-10 px-5 rounded-[8px] bg-[var(--bt-accent)] hover:bg-[var(--bt-accent-hover)] text-[var(--bt-on-accent)] border border-[var(--bt-border-strong)] text-sm font-medium cursor-pointer"
              >
                Import sites
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
