import { Bookmark, Layers, Lock, Plus, Shuffle, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Breadcrumbs } from '../components/layout/Breadcrumbs';
import { CurioLogoMark } from '../components/ui/CurioLogoMark';
import { RevealOnScroll } from '../components/ui/RevealOnScroll';
import { useBookTab } from '../context/BookTabContext';
import { CATEGORIES, COLLECTIONS } from '../lib/sites';

export function About() {
  const { allSites, savedSites, currentUser, openAddModal, openAuthModal } = useBookTab();

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-10 py-8 pb-16 space-y-12">
      <Breadcrumbs items={[{ label: 'CurioTab', to: '/' }, { label: 'About' }]} />

      {/* Editorial Hero */}
      <RevealOnScroll>
        <section className="paper-panel rounded-[14px] p-6 sm:p-10 lg:p-12 space-y-8">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-8">
            <div className="space-y-4 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[6px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-xs font-medium text-[var(--bt-text-muted)]">
                <span className="w-2 h-2 rounded-full bg-[var(--bt-accent)]" aria-hidden="true" />
                <span>About CurioTab</span>
              </div>

              <h1 className="font-editorial text-4xl sm:text-5xl lg:text-6xl text-[var(--bt-text)] leading-[1.02]">
                Built for deliberate browsing,{' '}
                <span className="italic text-[var(--bt-accent)]">not endless feeds</span>
              </h1>

              <p className="text-[15px] sm:text-base text-[var(--bt-text-muted)] leading-relaxed">
                CurioTab gathers useful corners of the web into a calm, searchable field guide.
                Instead of algorithmic timelines or noisy bookmark folders, every entry sits on a
                tactile index card you can filter, annotate, and carry with you.
              </p>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <CurioLogoMark size="lg" />
              <div className="hidden sm:block">
                <div className="font-editorial text-2xl text-[var(--bt-text)] leading-none">
                  CurioTab
                </div>
                <div className="font-mono-tabular text-xs text-[var(--bt-text-subtle)] mt-1">
                  Field Guide v1.0
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-dashed border-[var(--bt-border)]">
            <div className="rounded-[10px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] p-4">
              <div className="font-editorial text-3xl text-[var(--bt-text)] tabular-nums">
                {allSites.length}
              </div>
              <div className="text-xs text-[var(--bt-text-muted)] mt-1">Live curated sites</div>
            </div>
            <div className="rounded-[10px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] p-4">
              <div className="font-editorial text-3xl text-[var(--bt-text)] tabular-nums">
                {CATEGORIES.length}
              </div>
              <div className="text-xs text-[var(--bt-text-muted)] mt-1">Topic categories</div>
            </div>
            <div className="rounded-[10px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] p-4">
              <div className="font-editorial text-3xl text-[var(--bt-text)] tabular-nums">
                {COLLECTIONS.length}
              </div>
              <div className="text-xs text-[var(--bt-text-muted)] mt-1">Curated kits</div>
            </div>
            <div className="rounded-[10px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] p-4">
              <div className="font-editorial text-3xl text-[var(--bt-accent)] tabular-nums">
                {savedSites.length}
              </div>
              <div className="text-xs text-[var(--bt-text-muted)] mt-1">
                {currentUser ? `@${currentUser.username} saved` : 'Guest shelf saved'}
              </div>
            </div>
          </div>
        </section>
      </RevealOnScroll>

      {/* Three Pillars */}
      <RevealOnScroll delayMs={60}>
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <article className="bt-card rounded-[12px] p-6 space-y-3">
            <span className="glass-icon-wrap rounded-[9px]">
              <span className="glass-icon-badge w-10 h-10 rounded-[9px] flex items-center justify-center text-[var(--bt-accent)]">
                <Layers className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
              </span>
            </span>
            <h2 className="font-editorial text-2xl text-[var(--bt-text)]">
              Live shared catalog
            </h2>
            <p className="text-sm text-[var(--bt-text-muted)] leading-relaxed">
              The directory begins with 53 hand-picked tools and grows live whenever you contribute
              a new website—updating the index count immediately across both guest mode and private
              profiles.
            </p>
          </article>

          <article className="bt-card rounded-[12px] p-6 space-y-3">
            <span className="glass-icon-wrap rounded-[9px]">
              <span className="glass-icon-badge w-10 h-10 rounded-[9px] flex items-center justify-center text-[var(--bt-bookmark)]">
                <Lock className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
              </span>
            </span>
            <h2 className="font-editorial text-2xl text-[var(--bt-text)]">
              Clean private profiles
            </h2>
            <p className="text-sm text-[var(--bt-text-muted)] leading-relaxed">
              Create your own private profile in one step. Every new profile starts with a clean
              shelf—zero bookmarks carried over from guest mode—while retaining full search, custom
              notes, and JSON export.
            </p>
          </article>

          <article className="bt-card rounded-[12px] p-6 space-y-3">
            <span className="glass-icon-wrap rounded-[9px]">
              <span className="glass-icon-badge w-10 h-10 rounded-[9px] flex items-center justify-center text-[var(--bt-success)]">
                <Sparkles className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
              </span>
            </span>
            <h2 className="font-editorial text-2xl text-[var(--bt-text)]">
              Portable &amp; yours
            </h2>
            <p className="text-sm text-[var(--bt-text-muted)] leading-relaxed">
              No trackers, no ad networks, and no lock-in. Export your entire shelf or manually
              added links as clean JSON anytime, switch between four warm palettes, and navigate at
              keyboard speed.
            </p>
          </article>
        </section>
      </RevealOnScroll>

      {/* Actions */}
      <RevealOnScroll delayMs={110}>
        <section className="paper-panel rounded-[14px] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <h2 className="font-editorial text-2xl sm:text-3xl text-[var(--bt-text)]">
              Ready to build your shelf
            </h2>
            <p className="text-sm text-[var(--bt-text-muted)]">
              Browse the catalog, add a favorite site, or set up a private profile.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/"
              className="bt-btn h-10 px-4 rounded-[8px] bg-[var(--bt-surface-2)] hover:border-[var(--bt-border-strong)] border border-[var(--bt-border)] text-sm font-medium text-[var(--bt-text)] inline-flex items-center gap-1.5"
            >
              <Shuffle className="w-4 h-4 text-[var(--bt-accent)]" strokeWidth={1.75} aria-hidden="true" />
              <span>Explore sites</span>
            </Link>
            <button
              type="button"
              onClick={() => openAddModal()}
              className="bt-btn h-10 px-4 rounded-[8px] bg-[var(--bt-accent)] hover:bg-[var(--bt-accent-hover)] text-[var(--bt-on-accent)] border border-[var(--bt-border-strong)] text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
              <span>Add site</span>
            </button>
            {!currentUser && (
              <button
                type="button"
                onClick={() => openAuthModal('signup')}
                className="bt-btn h-10 px-4 rounded-[8px] bg-[var(--bt-surface-2)] hover:border-[var(--bt-border-strong)] border border-[var(--bt-border)] text-sm font-medium text-[var(--bt-text)] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Bookmark className="w-4 h-4 text-[var(--bt-bookmark)]" strokeWidth={1.75} aria-hidden="true" />
                <span>Sign up</span>
              </button>
            )}
          </div>
        </section>
      </RevealOnScroll>
    </div>
  );
}
