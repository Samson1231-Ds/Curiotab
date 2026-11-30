import { useEffect, useRef, useState } from 'react';
import { Bookmark, LogIn, LogOut, Search, Sparkles, User, X } from 'lucide-react';
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useBookTab } from '../../context/BookTabContext';
import { CurioLogoMark } from '../ui/CurioLogoMark';
import { ThemeSlider } from '../ui/ThemeSlider';
import { ThemesMenu } from '../ui/ThemesMenu';

export function Header() {
  const {
    allSites,
    savedSites,
    currentUser,
    logOut,
    openAuthModal,
    toggleLightDark,
  } = useBookTab();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [loginHovered, setLoginHovered] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const isHome = location.pathname === '/';
  const urlQuery = isHome ? (searchParams.get('q') ?? '') : '';
  const [inputValue, setInputValue] = useState(urlQuery);

  useEffect(() => {
    setInputValue(urlQuery);
  }, [urlQuery]);

  useEffect(() => {
    if (!userMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [userMenuOpen]);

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

  return (
    <header className="sticky top-0 z-40 bg-[var(--bt-surface)] border-b border-[var(--bt-border-strong)]">
      <div className="max-w-[1480px] mx-auto px-4 sm:px-6 lg:px-10 min-h-[72px] py-3 flex flex-wrap items-center justify-between gap-4">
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

          {/* Login / Profile control */}
          {currentUser ? (
            <div ref={userMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                aria-expanded={userMenuOpen}
                className="bt-btn h-9 px-3 rounded-[8px] bg-[var(--bt-surface-2)] hover:border-[var(--bt-border-strong)] border border-[var(--bt-border)] text-xs font-medium text-[var(--bt-text)] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span className="w-2 h-2 rounded-full bg-[var(--bt-success)]" aria-hidden="true" />
                <User className="w-3.5 h-3.5 text-[var(--bt-accent)]" strokeWidth={1.75} aria-hidden="true" />
                <span className="max-w-[90px] truncate hidden md:inline">{currentUser.displayName}</span>
              </button>

              {userMenuOpen && (
                <div
                  role="dialog"
                  aria-label="Profile menu"
                  className="bt-popover-in absolute right-0 mt-2 w-60 rounded-[12px] paper-panel-strong p-3 z-50 space-y-2.5"
                >
                  <div className="pb-2 border-b border-dashed border-[var(--bt-border)]">
                    <div className="text-xs font-semibold text-[var(--bt-text)]">
                      {currentUser.displayName}
                    </div>
                    <div className="font-mono-tabular text-[11px] text-[var(--bt-text-subtle)]">
                      @{currentUser.username} · Private shelf
                    </div>
                  </div>
                  <Link
                    to="/my"
                    onClick={() => setUserMenuOpen(false)}
                    className="w-full px-2.5 py-2 rounded-[7px] text-xs font-medium text-[var(--bt-text)] hover:bg-[var(--bt-surface-2)] flex items-center justify-between"
                  >
                    <span>Open My page</span>
                    <span className="font-mono-tabular text-[var(--bt-accent)]">
                      {savedSites.length} saved
                    </span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      logOut();
                    }}
                    className="w-full px-2.5 py-2 rounded-[7px] text-xs font-medium text-[var(--bt-danger)] hover:bg-[var(--bt-danger-soft)] flex items-center gap-2 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                    <span>Sign out to guest mode</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div
              className="relative"
              onMouseEnter={() => setLoginHovered(true)}
              onMouseLeave={() => setLoginHovered(false)}
            >
              <button
                type="button"
                onClick={() => openAuthModal('login')}
                onFocus={() => setLoginHovered(true)}
                onBlur={(e) => {
                  if (!e.currentTarget.parentElement?.contains(e.relatedTarget as Node)) {
                    setLoginHovered(false);
                  }
                }}
                className="bt-btn h-9 px-3 rounded-[8px] bg-[var(--bt-surface-2)] hover:border-[var(--bt-border-strong)] border border-[var(--bt-border)] text-xs font-medium text-[var(--bt-text)] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5 text-[var(--bt-accent)]" strokeWidth={1.75} aria-hidden="true" />
                <span>Log in</span>
              </button>

              {loginHovered && (
                <div
                  role="tooltip"
                  className="bt-popover-in absolute right-0 top-full pt-2 w-64 z-50"
                >
                  <div className="paper-panel-strong rounded-[11px] p-3.5 space-y-2.5">
                    <div className="flex items-start gap-2.5">
                      <span className="glass-icon-wrap rounded-[7px] shrink-0 mt-0.5">
                        <span className="glass-icon-badge w-7 h-7 rounded-[7px] flex items-center justify-center text-[var(--bt-accent)]">
                          <Sparkles className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                        </span>
                      </span>
                      <p className="text-xs text-[var(--bt-text)] leading-relaxed">
                        Want a private profile for yourself? Sign up to create one.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setLoginHovered(false);
                          openAuthModal('signup');
                        }}
                        className="bt-btn flex-1 h-8 px-2.5 rounded-[6px] bg-[var(--bt-accent)] hover:bg-[var(--bt-accent-hover)] text-[var(--bt-on-accent)] border border-[var(--bt-border-strong)] text-xs font-medium cursor-pointer"
                      >
                        Sign up
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setLoginHovered(false);
                          openAuthModal('login');
                        }}
                        className="bt-btn h-8 px-2.5 rounded-[6px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-xs font-medium text-[var(--bt-text)] cursor-pointer"
                      >
                        Log in
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
