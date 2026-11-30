import { useEffect, useState, type FormEvent } from 'react';
import { Lock, ShieldCheck, UserPlus, X } from 'lucide-react';
import { useBookTab } from '../../context/BookTabContext';

export function AuthModal() {
  const { authModalOpen, authModalMode, closeAuthModal, signUp, logIn } = useBookTab();

  const [mode, setMode] = useState<'login' | 'signup'>(authModalMode);
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (authModalOpen) {
      setMode(authModalMode);
      setError('');
    }
  }, [authModalOpen, authModalMode]);

  useEffect(() => {
    if (!authModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAuthModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [authModalOpen, closeAuthModal]);

  if (!authModalOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (mode === 'signup') {
      const res = signUp({ username, displayName, passcode });
      if (!res.ok) {
        setError(res.error ?? 'Could not create profile.');
        return;
      }
      setUsername('');
      setDisplayName('');
      setPasscode('');
    } else {
      const res = logIn({ username, passcode });
      if (!res.ok) {
        setError(res.error ?? 'Could not sign in.');
        return;
      }
      setUsername('');
      setPasscode('');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeAuthModal();
      }}
    >
      <div className="bt-popover-in paper-panel-strong rounded-[14px] w-full max-w-md p-6">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div className="flex items-center gap-3">
            <span className="glass-icon-wrap rounded-[10px]">
              <span className="glass-icon-badge w-10 h-10 rounded-[10px] flex items-center justify-center text-[var(--bt-accent)]">
                {mode === 'signup' ? (
                  <UserPlus className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <Lock className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
                )}
              </span>
            </span>
            <div>
              <h2 id="auth-modal-title" className="font-display text-xl font-semibold text-[var(--bt-text)]">
                {mode === 'signup' ? 'Create private profile' : 'Sign in to profile'}
              </h2>
              <p className="text-xs text-[var(--bt-text-muted)]">
                {mode === 'signup'
                  ? 'Starts with a clean shelf (0 saved tabs from guest mode)'
                  : 'Access your private saved tabs and personal notes'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="Close login modal"
            className="w-9 h-9 rounded-[8px] inline-flex items-center justify-center text-[var(--bt-text-muted)] hover:text-[var(--bt-text)] hover:bg-[var(--bt-surface-2)] cursor-pointer"
          >
            <X className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-2 p-1 rounded-[10px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] mb-5">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`flex-1 h-9 rounded-[7px] text-sm font-medium transition-colors cursor-pointer ${
              mode === 'login'
                ? 'bg-[var(--bt-accent)] text-[var(--bt-on-accent)]'
                : 'text-[var(--bt-text-muted)] hover:text-[var(--bt-text)]'
            }`}
          >
            Log in
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError('');
            }}
            className={`flex-1 h-9 rounded-[7px] text-sm font-medium transition-colors cursor-pointer ${
              mode === 'signup'
                ? 'bg-[var(--bt-accent)] text-[var(--bt-on-accent)]'
                : 'text-[var(--bt-text-muted)] hover:text-[var(--bt-text)]'
            }`}
          >
            Sign up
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

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="auth-username" className="block text-sm font-medium text-[var(--bt-text)] mb-1">
              Username
            </label>
            <input
              id="auth-username"
              type="text"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. alex_k"
              className="w-full h-10 px-3 rounded-[8px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-sm text-[var(--bt-text)] focus:bg-[var(--bt-surface)] focus:border-[var(--bt-accent)] focus:outline-none"
            />
          </div>

          {mode === 'signup' && (
            <div>
              <label htmlFor="auth-display" className="block text-sm font-medium text-[var(--bt-text)] mb-1">
                Display name <span className="text-xs text-[var(--bt-text-subtle)]">(optional)</span>
              </label>
              <input
                id="auth-display"
                type="text"
                maxLength={40}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Alex"
                className="w-full h-10 px-3 rounded-[8px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-sm text-[var(--bt-text)] focus:bg-[var(--bt-surface)] focus:border-[var(--bt-accent)] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-passcode" className="block text-sm font-medium text-[var(--bt-text)] mb-1">
              Passcode
            </label>
            <input
              id="auth-passcode"
              type="password"
              required
              minLength={4}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="At least 4 characters"
              className="w-full h-10 px-3 rounded-[8px] bg-[var(--bt-surface-2)] border border-[var(--bt-border)] text-sm text-[var(--bt-text)] focus:bg-[var(--bt-surface)] focus:border-[var(--bt-accent)] focus:outline-none"
            />
          </div>

          <div className="rounded-[8px] bg-[var(--bt-surface-2)]/80 border border-[var(--bt-border)] px-3 py-2.5 flex items-start gap-2 text-xs text-[var(--bt-text-muted)]">
            <ShieldCheck className="w-4 h-4 text-[var(--bt-success)] shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
            <span>
              Private profiles keep their own saved shelf and notes locally in this browser while
              receiving live directory additions.
            </span>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={closeAuthModal}
              className="h-10 px-4 rounded-[8px] border border-[var(--bt-border)] text-sm font-medium text-[var(--bt-text-muted)] hover:text-[var(--bt-text)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="bt-btn h-10 px-5 rounded-[8px] bg-[var(--bt-accent)] hover:bg-[var(--bt-accent-hover)] text-[var(--bt-on-accent)] border border-[var(--bt-border-strong)] text-sm font-medium cursor-pointer"
            >
              {mode === 'signup' ? 'Create profile' : 'Log in'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
