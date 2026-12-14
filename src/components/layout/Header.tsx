import { useEffect, useRef, useState } from 'react';
import { Bookmark, Minus, RotateCcw, Search, Square, X } from 'lucide-react';
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useBookTab } from '../../context/BookTabContext';
import {
  closeWindow,
  isTauriDesktop,
  minimizeWindow,
  startWindowDragging,
  toggleMaximizeWindow,
} from '../../lib/tauri';
import { CurioLogoMark } from '../ui/CurioLogoMark';
import { ThemeSlider } from '../ui/ThemeSlider';
import { ThemesMenu } from '../ui/ThemesMenu';

export function Header() {
  const {
    allSites,
    savedSites,
    openFreshStartModal,
    toggleLightDark,
  } = useBookTab();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [freshHovered, setFreshHovered] = useState(false);

  const isHome = location.pathname === '/';
  const urlQuery = isHome ? (searchParams.get('q') ?? '') : '';
  const [inputValue, setInputValue] = useState(urlQuery);

  useEffect(() => {
    setInputValue(urlQuery);
  }, [urlQuery]);

  // Global keyboard shortcut '/' or 'f' to focus search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (isTyping) {
        if (e.key === 'Escape' && document.activeElement === searchInputRef.current) {
          searchInputRef.current?.blur();
        }
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === '/' || e.key.toLowerCase() === 'f') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      } else if (e.key.toLowerCase() === 't') {
        e.preventDefault();
        toggleLightDark();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleLightDark]);

  const handleSearchChange = (value: string) => {
    setInputValue(value);
    if (isHome) {
      const next = new URLSearchParams(searchParams);
      if (value) {
        next.set('q', value);
      } else {
        next.delete('q');
      }
      setSearchParams(next, { replace: true });
    } else if (value.trim()) {
      navigate(`/?q=${encodeURIComponent(value)}`);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isHome) {
      navigate(inputValue.trim() ? `/?q=${encodeURIComponent(inputValue.trim())}` : '/');
    }
  };

  const isDesktop = isTauriDesktop();

  return (
    <header
      data-tauri-drag-region={isDesktop ? true : undefined}
      onMouseDown={(e) => {
        if (!isDesktop || e.button !== 0) return;
        const target = e.target as HTMLElement | null;
        if (target?.closest('a, button, input, select, textarea, [role="button"]')) return;
        void startWindowDragging();
      }}
      className="sticky top-0 z-40 bg-[var(--bt-surface)] border-b border-[var(--bt-border-strong)] select-none"
    >
      <div
        data-tauri-drag-region={isDesktop ? true : undefined}
        className="max-w-[1480px] mx-auto px-4 sm:px-6 lg:px-10 min-h-[64px] py-2.5 flex flex-wrap items-center justify-between gap-4"
      >
        {/* Left: Clean frosted-glass logo mark + Brand link + About & My page */}
        <div className="flex items-center gap-4 lg:gap-6">
          <Link
            to="/"
            aria-label="CurioTab home"
            className="group flex items-center gap-3 text-[var(--bt-text)]"
          >
            <CurioLogoMark size="md" />
            <span className="font-editorial text-[28px] leading-none text-[var(--bt-text)] group-hover:text-[var(--bt-accent)] transition-colors">
              CurioTab
            </span>
          </Link>

          <nav aria-label="Main navigation" className="hidden sm:flex items-center gap-1">
            <NavLink
              to="/about"
              className={({ isActive }) =>
                `px-3 py-1.5 rounded-[8px] text-sm font-medium min-h-[36px] inline-flex items-center transition-colors ${
                  isActive
                    ? 'bg-[var(--bt-surface-2)] text-[var(--bt-text)] border border-[var(--bt-border)]'
                    : 'text-[var(--bt-text-muted)] hover:text-[var(--bt-text)] hover:bg-[var(--bt-surface-2)]/60'
                }`
              }
            >
              About
            </NavLink>

            <NavLink
              to="/my"
              className={({ isActive }) =>
                `px-3 py-1.5 rounded-[8px] text-sm font-medium min-h-[36px] inline-flex items-center gap-2 transition-colors ${
                  isActive
                    ? 'bg-[var(--bt-surface-2)] text-[var(--bt-text)] border border-[var(--bt-border)]'
                    : 'text-[var(--bt-text-muted)] hover:text-[var(--bt-text)] hover:bg-[var(--bt-surface-2)]/60'
                }`
              }
            >
              <Bookmark className="w-4 h-4 text-[var(--bt-bookmark)]" strokeWidth={1.75} aria-hidden="true" />
              <span>My page</span>
              <span className="font-mono-tabular px-1.5 py-0.5 text-[11px] leading-none rounded-[4px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-[var(--bt-text)]">
                {savedSites.length}
              </span>
            </NavLink>
          </nav>
        </div>

        {/* Center: Integrated quick search */}
        <form
          role="search"
          onSubmit={handleSearchSubmit}
          className="order-3 lg:order-2 w-full lg:w-auto lg:flex-1 lg:max-w-md relative flex items-center"
        >
          <Search
            className="w-4 h-4 text-[var(--bt-text-subtle)] absolute left-3 pointer-events-none"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <input
            ref={searchInputRef}
            type="search"
            value={inputValue}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder={`Search ${allSites.length} curated sites`}
            aria-label="Search websites"
            className="w-full h-9 pl-9 pr-12 rounded-[8px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-sm text-[var(--bt-text)] placeholder:text-[var(--bt-text-subtle)] focus:bg-[var(--bt-surface)] focus:border-[var(--bt-accent)] focus:outline-none transition-colors"
          />
          {inputValue ? (
            <button
              type="button"
              onClick={() => handleSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2 w-6 h-6 rounded-[5px] inline-flex items-center justify-center text-[var(--bt-text-muted)] hover:text-[var(--bt-text)] hover:bg-[var(--bt-surface)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
            </button>
          ) : (
            <kbd
              className="bt-kbd absolute right-2.5 pointer-events-none hidden sm:inline-block"
              title="Press / or F to focus search"
            >
              /
            </kbd>
          )}
        </form>

        {/* Right: Light/Dark Slider, Themes, Login (spaced cleanly, no Add site button) */}
        <div className="order-2 lg:order-3 flex items-center gap-3 sm:gap-4">
          <Link
            to="/my"
            aria-label={`My page (${savedSites.length} saved)`}
            className="sm:hidden h-9 px-2.5 rounded-[8px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-xs font-medium text-[var(--bt-text)] inline-flex items-center gap-1.5"
          >
            <Bookmark className="w-3.5 h-3.5 text-[var(--bt-bookmark)]" strokeWidth={1.75} aria-hidden="true" />
            <span className="font-mono-tabular">{savedSites.length}</span>
          </Link>

          <ThemeSlider />
          <ThemesMenu />

          {/* Fresh start control */}
          <div
            className="relative"
            onMouseEnter={() => setFreshHovered(true)}
            onMouseLeave={() => setFreshHovered(false)}
          >
            <button
              type="button"
              onClick={openFreshStartModal}
              onFocus={() => setFreshHovered(true)}
              onBlur={() => setFreshHovered(false)}
              className="bt-btn h-9 px-3 rounded-[8px] bg-[var(--bt-surface-2)] hover:border-[var(--bt-danger)]/60 hover:text-[var(--bt-danger)] border border-[var(--bt-border)] text-xs font-medium text-[var(--bt-text)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[var(--bt-danger)]" strokeWidth={1.75} aria-hidden="true" />
              <span>Fresh start</span>
            </button>

            {freshHovered && (
              <div
                role="tooltip"
                className="bt-popover-in absolute right-0 top-full pt-2 w-60 z-50 pointer-events-none"
              >
                <div className="paper-panel-strong rounded-[11px] p-3 text-xs text-[var(--bt-text)] leading-relaxed">
                  Remove all added sites and clear your saved shelf. Prompts to create a backup first.
                </div>
              </div>
            )}
          </div>

          {isDesktop && (
            <div
              className="flex items-center gap-0.5 pl-2 ml-1 border-l border-[var(--bt-border)]"
              aria-label="Window controls"
            >
              <button
                type="button"
                onClick={() => void minimizeWindow()}
                aria-label="Minimize window"
                title="Minimize"
                className="w-8 h-8 rounded-[7px] inline-flex items-center justify-center text-[var(--bt-text-muted)] hover:text-[var(--bt-text)] hover:bg-[var(--bt-surface-2)] transition-colors cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => void toggleMaximizeWindow()}
                aria-label="Maximize or restore window"
                title="Maximize"
                className="w-8 h-8 rounded-[7px] inline-flex items-center justify-center text-[var(--bt-text-muted)] hover:text-[var(--bt-text)] hover:bg-[var(--bt-surface-2)] transition-colors cursor-pointer"
              >
                <Square className="w-3 h-3" strokeWidth={1.75} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => void closeWindow()}
                aria-label="Close window"
                title="Close"
                className="w-8 h-8 rounded-[7px] inline-flex items-center justify-center text-[var(--bt-text-muted)] hover:text-[var(--bt-danger)] hover:bg-[var(--bt-danger-soft)] transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
