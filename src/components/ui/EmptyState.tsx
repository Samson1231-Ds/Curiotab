import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  body: string;
  actions?: ReactNode;
}

export function EmptyState({ icon, title, body, actions }: EmptyStateProps) {
  return (
    <div className="paper-panel rounded-[12px] p-8 sm:p-10 text-center max-w-lg mx-auto">
      {icon && (
        <div className="w-11 h-11 rounded-[8px] bg-[var(--bt-accent-soft)] text-[var(--bt-accent)] border border-[var(--bt-border)] flex items-center justify-center mx-auto mb-4">
          {icon}
        </div>
      )}
      <h2 className="font-display text-lg font-semibold text-[var(--bt-text)] mb-1.5">{title}</h2>
      <p className="text-sm text-[var(--bt-text-muted)] mb-5">{body}</p>
      {actions && <div className="flex flex-wrap items-center justify-center gap-2.5">{actions}</div>}
    </div>
  );
}
