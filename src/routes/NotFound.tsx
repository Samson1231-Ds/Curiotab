import { Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../components/ui/EmptyState';

export function NotFound() {
  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <EmptyState
        icon={<Compass className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />}
        title="Page not found"
        body="This link may be outdated or mistyped"
        actions={
          <Link
            to="/"
            className="bt-btn h-10 px-5 rounded-[8px] bg-[var(--bt-accent)] text-[var(--bt-on-accent)] border border-[var(--bt-border-strong)] text-sm font-medium inline-flex items-center"
          >
            Back to directory
          </Link>
        }
      />
    </div>
  );
}
