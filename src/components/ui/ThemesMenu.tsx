import { useEffect, useRef, useState } from 'react';
import { Check, Monitor, Palette } from 'lucide-react';
import { useBookTab } from '../../context/BookTabContext';
import { THEME_PALETTES } from '../../lib/theme';

export function ThemesMenu() {
  const { palette, setPalette, theme, setTheme } = useBookTab();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const isSystem = theme === 'system';

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="dialog"
        title="Color themes & system sync"
        className="bt-btn h-9 px-3 rounded-[8px] bg-[var(--bt-surface-2)] hover:border-[var(--bt-border-strong)] border border-[var(--bt-border)] text-xs font-medium text-[var(--bt-text)] inline-flex items-center gap-1.5 cursor-pointer"
      >
        <Palette className="w-3.5 h-3.5 text-[var(--bt-accent)]" strokeWidth={1.75} aria-hidden="true" />
        <span className="hidden lg:inline">Themes</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Themes and system preference"
          className="bt-popover-in absolute right-0 mt-2 w-64 rounded-[12px] paper-panel-strong p-3 z-50 space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--bt-text)]">Color themes</span>
            <span className="font-mono-tabular text-[11px] text-[var(--bt-text-subtle)]">
              Warm set
            </span>
          </div>

          <div className="space-y-1.5">
            {THEME_PALETTES.map((item) => {
              const active = palette === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPalette(item.id)}
                  className={`w-full text-left px-2.5 py-2 rounded-[8px] border flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--bt-accent-soft)] border-[var(--bt-accent)] text-[var(--bt-text)]'
                      : 'bg-[var(--bt-surface-2)]/50 border-transparent hover:border-[var(--bt-border)] text-[var(--bt-text-muted)] hover:text-[var(--bt-text)]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-5 h-5 rounded-[5px] border border-[var(--bt-border-strong)] shrink-0 flex items-center justify-center"
                      style={{ backgroundColor: item.swatchPaper }}
                      aria-hidden="true"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: item.swatchLight }}
                      />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[var(--bt-text)] truncate">
                        {item.label}
                      </div>
                      <div className="text-[11px] text-[var(--bt-text-subtle)] truncate">
                        {item.description}
                      </div>
                    </div>
                  </div>
                  {active && (
                    <Check className="w-3.5 h-3.5 text-[var(--bt-accent)] shrink-0" strokeWidth={2.2} />
                  )}
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-dashed border-[var(--bt-border)]">
            <button
              type="button"
              onClick={() => setTheme(isSystem ? 'light' : 'system')}
              aria-pressed={isSystem}
              className={`w-full px-2.5 py-2 rounded-[8px] border text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                isSystem
                  ? 'bg-[var(--bt-accent-soft)] border-[var(--bt-accent)] text-[var(--bt-text)] font-medium'
                  : 'bg-[var(--bt-surface-2)]/60 border-[var(--bt-border)] text-[var(--bt-text-muted)] hover:text-[var(--bt-text)]'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Monitor className="w-3.5 h-3.5 text-[var(--bt-accent)]" strokeWidth={1.75} aria-hidden="true" />
                <span>Match system appearance</span>
              </span>
              <span className="font-mono-tabular text-[10px]">
                {isSystem ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
