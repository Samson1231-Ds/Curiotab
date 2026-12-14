import { useEffect, useState } from 'react';
import { AlertTriangle, Check, Download, RotateCcw, Trash2, X } from 'lucide-react';
import { useBookTab } from '../../context/BookTabContext';
import { downloadSitesBackup } from '../../lib/importExport';

export function FreshStartModal() {
  const {
    freshStartModalOpen,
    closeFreshStartModal,
    freshStart,
    allSites,
    customSites,
    savedSites,
    pushToast,
  } = useBookTab();

  const [backedUp, setBackedUp] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  useEffect(() => {
    if (freshStartModalOpen) {
      setBackedUp(false);
      setConfirmingDelete(false);
    }
  }, [freshStartModalOpen]);

  useEffect(() => {
    if (!freshStartModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeFreshStartModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [freshStartModalOpen, closeFreshStartModal]);

  if (!freshStartModalOpen) return null;

  const sitesToBackup = allSites;

  const handleBackup = () => {
    downloadSitesBackup(sitesToBackup, 'json');
    setBackedUp(true);
    pushToast('Backup saved as JSON', 'success');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="fresh-start-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) closeFreshStartModal();
      }}
    >
      <div className="paper-panel-strong w-full max-w-md rounded-[14px] overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--bt-border)] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-[8px] bg-[var(--bt-danger-soft)] border border-[var(--bt-danger)]/30 flex items-center justify-center text-[var(--bt-danger)]">
              <RotateCcw className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div>
              <h2 id="fresh-start-title" className="font-display text-base font-semibold text-[var(--bt-text)]">
                Fresh start
              </h2>
              <p className="text-xs text-[var(--bt-text-muted)]">
                Reset your local CurioTab workspace
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeFreshStartModal}
            aria-label="Close modal"
            className="w-8 h-8 rounded-[7px] inline-flex items-center justify-center text-[var(--bt-text-muted)] hover:text-[var(--bt-text)] hover:bg-[var(--bt-surface-2)] cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="rounded-[10px] p-4 bg-[var(--bt-danger-soft)] border border-[var(--bt-danger)]/25 flex items-start gap-3">
            <AlertTriangle
              className="w-4 h-4 text-[var(--bt-danger)] shrink-0 mt-0.5"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <div className="text-xs text-[var(--bt-text)] space-y-1 leading-relaxed">
              <p className="font-semibold">
                This removes all {allSites.length} sites (including built-in and {customSites.length} added) and clears your saved shelf ({savedSites.length}).
              </p>
              <p className="text-[var(--bt-text-muted)]">
                Your directory will start completely empty (0 sites). This cannot be undone unless you save a backup first.
              </p>
            </div>
          </div>

          <div className="rounded-[10px] p-4 bg-[var(--bt-surface-2)] border border-[var(--bt-border)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--bt-text)]">
                Create a backup before deleting?
              </span>
              {backedUp && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--bt-success)]">
                  <Check className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
                  Backup saved
                </span>
              )}
            </div>

            <button
              type="button"
              disabled={sitesToBackup.length === 0}
              onClick={handleBackup}
              className="bt-btn w-full h-9 px-3 rounded-[8px] bg-[var(--bt-surface)] border border-[var(--bt-border-strong)] text-xs font-medium text-[var(--bt-text)] inline-flex items-center justify-center gap-1.5 disabled:opacity-45 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[var(--bt-accent)]" strokeWidth={1.75} aria-hidden="true" />
              <span>Backup JSON ({sitesToBackup.length} site{sitesToBackup.length === 1 ? '' : 's'})</span>
            </button>
          </div>

          {confirmingDelete ? (
            <div
              role="alert"
              className="rounded-[10px] p-4 bg-[var(--bt-danger-soft)] border border-[var(--bt-danger)] space-y-3"
            >
              <p className="text-xs font-semibold text-[var(--bt-danger)] leading-relaxed">
                Final warning: All {allSites.length} sites, custom categories, tags, and saved bookmarks will be permanently deleted. Are you sure?
              </p>
              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(false)}
                  className="bt-btn h-9 px-3.5 rounded-[8px] bg-[var(--bt-surface)] border border-[var(--bt-border)] text-xs font-medium text-[var(--bt-text)] cursor-pointer"
                >
                  Go back
                </button>
                <button
                  type="button"
                  onClick={freshStart}
                  className="bt-btn h-9 px-4 rounded-[8px] bg-[var(--bt-danger)] hover:opacity-90 text-white border border-[var(--bt-border-strong)] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>Yes, delete everything</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={closeFreshStartModal}
                className="bt-btn h-9 px-4 rounded-[8px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-xs font-medium text-[var(--bt-text)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                className="bt-btn h-9 px-4 rounded-[8px] bg-[var(--bt-danger)] hover:opacity-90 text-white border border-[var(--bt-border-strong)] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span>Delete all &amp; reset</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
