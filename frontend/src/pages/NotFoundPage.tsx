import { Link } from 'react-router-dom';
import { Compass, Home, SearchX } from 'lucide-react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export function NotFoundPage() {
  useDocumentTitle('Page Not Found');
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6 lg:px-8">
      <div className="card p-8 sm:p-10">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
          <SearchX className="h-7 w-7" />
        </div>
        <p className="mt-4 text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
          404 · Page Not Found
        </p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          We couldn&apos;t find that page
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          The page you are looking for may have moved, or the URL might be misspelled.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link to="/" className="btn-primary">
            <Home className="h-4 w-4" />
            Go Home
          </Link>
          <Link to="/events" className="btn-secondary">
            <Compass className="h-4 w-4" />
            Explore Events
          </Link>
        </div>
      </div>
    </div>
  );
}
