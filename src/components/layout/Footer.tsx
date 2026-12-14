import { Link, useLocation } from 'react-router-dom';
import { COLLECTIONS } from '../../lib/sites';
import { useBookTab } from '../../context/BookTabContext';
import { CurioLogoMark } from '../ui/CurioLogoMark';

const SHORTCUTS = [
  { key: '/', label: 'Focus search' },
  { key: 'g', label: 'Gallery view' },
  { key: 'c', label: 'Compact grid' },
  { key: 'l', label: 'List view' },
  { key: 'r', label: 'Shuffle sites' },
  { key: 'b', label: 'Saved only' },
  { key: 't', label: 'Light / Dark' },
  { key: 'esc', label: 'Close or clear' },
];

export function Footer() {
  const { allSites, allCategories } = useBookTab();
  const { pathname } = useLocation();

  if (pathname === '/') {
    return (
      <footer className="border-t border-[var(--bt-border-strong)] bg-[var(--bt-surface)]">
        <div className="max-w-[1480px] mx-auto px-4 sm:px-6 lg:px-10 py-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--bt-text-muted)]">
          <span>CurioTab — Local-first curated web directory &amp; bookmark shelf</span>
          <span className="font-mono-tabular">{allSites.length} sites indexed locally</span>
        </div>
      </footer>
    );
  }

  return (
    <footer className="border-t border-[var(--bt-border-strong)] bg-[var(--bt-surface)]">
      <div className="max-w-[1480px] mx-auto px-4 sm:px-6 lg:px-10 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10 text-sm">
          {/* Column 1: Logo + Brand summary */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-start gap-3.5">
              <CurioLogoMark size="md" />
              <div>
                <Link
                  to="/"
                  className="font-editorial text-2xl leading-none text-[var(--bt-text)] hover:text-[var(--bt-accent)] transition-colors"
                >
                  CurioTab
                </Link>
                <p className="text-[13px] text-[var(--bt-text-muted)] leading-relaxed mt-2 max-w-xs">
                  {allSites.length} curated web tools across {allCategories.length} categories.
                  Local-first bookmark shelf with CSV/JSON import and export.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-5 text-[13px] pt-1">
              <Link to="/" className="font-medium text-[var(--bt-text)] hover:text-[var(--bt-accent)]">
                Home
              </Link>
              <Link to="/about" className="font-medium text-[var(--bt-text)] hover:text-[var(--bt-accent)]">
                About
              </Link>
              <Link to="/my" className="font-medium text-[var(--bt-text)] hover:text-[var(--bt-accent)]">
                My page
              </Link>
            </div>
          </div>

          {/* Column 2: Collections */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-[13px] font-semibold text-[var(--bt-text)]">Collections</h3>
            <ul className="space-y-2 text-[13px] text-[var(--bt-text-muted)]">
              {COLLECTIONS.map((col) => (
                <li key={col.id}>
                  <Link
                    to={`/?col=${encodeURIComponent(col.id)}`}
                    className="hover:text-[var(--bt-accent)] transition-colors"
                  >
                    {col.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Categories */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-[13px] font-semibold text-[var(--bt-text)]">Categories</h3>
            <ul className="space-y-2 text-[13px] text-[var(--bt-text-muted)]">
              {allCategories.map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={`/category/${cat.id}`}
                    className="hover:text-[var(--bt-accent)] transition-colors"
                  >
                    {cat.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Keyboard shortcuts */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-[13px] font-semibold text-[var(--bt-text)]">Shortcuts</h3>
            <ul className="space-y-2 text-[12px] text-[var(--bt-text-muted)]">
              {SHORTCUTS.map((item) => (
                <li key={item.key} className="flex items-center justify-between gap-2">
                  <span>{item.label}</span>
                  <kbd className="bt-kbd">{item.key}</kbd>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
