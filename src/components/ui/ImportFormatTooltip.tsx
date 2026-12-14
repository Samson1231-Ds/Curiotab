import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { HelpCircle } from 'lucide-react';
import {
  downloadTextFile,
  IMPORT_CSV_SAMPLE,
  IMPORT_JSON_SAMPLE,
} from '../../lib/importExport';

interface ImportFormatTooltipProps {
  align?: 'left' | 'right';
}

export function ImportFormatTooltip({ align = 'right' }: ImportFormatTooltipProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const triggerRef = useRef<HTMLButtonElement>(null);

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const width = Math.min(400, window.innerWidth - 24);
    const preferredLeft = align === 'right' ? rect.right - width : rect.left;
    const left = Math.max(12, Math.min(preferredLeft, window.innerWidth - width - 12));
    const top = Math.min(rect.bottom + 8, window.innerHeight - 440);
    setCoords({ top: Math.max(12, top), left });
  }, [align]);

  useEffect(() => {
    if (!open) return;
    updatePosition();
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);
    return () => {
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [open, updatePosition]);

  return (
    <div
      className="relative inline-flex"
      onMouseEnter={() => {
        updatePosition();
        setOpen(true);
      }}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        ref={triggerRef}
        type="button"
        onFocus={() => {
          updatePosition();
          setOpen(true);
        }}
        onBlur={(e) => {
          if (!e.currentTarget.parentElement?.contains(e.relatedTarget as Node)) {
            setOpen(false);
          }
        }}
        onClick={() => {
          updatePosition();
          setOpen((prev) => !prev);
        }}
        aria-expanded={open}
        aria-label="Required CSV and JSON import format"
        className="bt-btn h-9 px-2.5 rounded-[8px] bg-[var(--bt-surface-2)] hover:border-[var(--bt-border-strong)] border border-[var(--bt-border)] text-xs font-medium text-[var(--bt-text-muted)] hover:text-[var(--bt-text)] inline-flex items-center gap-1.5 cursor-pointer"
      >
        <HelpCircle className="w-3.5 h-3.5 text-[var(--bt-accent)]" strokeWidth={1.75} aria-hidden="true" />
        <span>Format</span>
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="tooltip"
            onMouseEnter={() => setOpen(true)}
            onMouseLeave={() => setOpen(false)}
            style={{
              position: 'fixed',
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              width: 'min(400px, calc(100vw - 24px))',
            }}
            className="bt-popover-in z-[100] pt-1"
          >
            <div className="paper-panel-strong rounded-[12px] p-4 space-y-3 text-xs max-h-[calc(100vh-24px)] overflow-y-auto">
              <div className="space-y-1">
                <div className="font-semibold text-[var(--bt-text)]">
                  Required Import Format (CSV or JSON)
                </div>
                <p className="text-[var(--bt-text-muted)] leading-relaxed">
                  Upload a <code className="font-mono-tabular px-1 py-0.5 rounded bg-[var(--bt-surface-2)]">.csv</code> or{' '}
                  <code className="font-mono-tabular px-1 py-0.5 rounded bg-[var(--bt-surface-2)]">.json</code> file.{' '}
                  Only <span className="font-semibold text-[var(--bt-text)]">name</span> and{' '}
                  <span className="font-semibold text-[var(--bt-text)]">url</span> (https://) are required.
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[var(--bt-text)]">CSV columns</span>
                  <button
                    type="button"
                    onClick={() =>
                      downloadTextFile('curiotab-sample.csv', IMPORT_CSV_SAMPLE, 'text/csv;charset=utf-8')
                    }
                    className="text-[11px] font-medium text-[var(--bt-accent)] hover:underline cursor-pointer"
                  >
                    Download sample CSV
                  </button>
                </div>
                <pre className="p-2.5 rounded-[8px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] font-mono-tabular text-[11px] text-[var(--bt-text)] overflow-x-auto leading-relaxed">
{`name,url,description,category,priceModel,tags,note
Excalidraw,https://excalidraw.com,Whiteboard,dev-design,open-source,canvas;diagram,`}
                </pre>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[var(--bt-text)]">JSON structure</span>
                  <button
                    type="button"
                    onClick={() =>
                      downloadTextFile('curiotab-sample.json', IMPORT_JSON_SAMPLE, 'application/json')
                    }
                    className="text-[11px] font-medium text-[var(--bt-accent)] hover:underline cursor-pointer"
                  >
                    Download sample JSON
                  </button>
                </div>
                <pre className="p-2.5 rounded-[8px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] font-mono-tabular text-[11px] text-[var(--bt-text)] overflow-x-auto leading-relaxed">
{`[
  {
    "name": "Excalidraw",
    "url": "https://excalidraw.com",
    "category": "dev-design",
    "priceModel": "open-source",
    "tags": ["canvas", "diagram"]
  }
]`}
                </pre>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
