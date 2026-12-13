import { Link } from 'react-router-dom';
import { Compass, ShieldAlert, User as UserIcon } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export function AccessDeniedPage() {
  useDocumentTitle('Access Denied');
  const { user } = useAuth();

  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6 lg:px-8">
      <div className="card p-8 sm:p-10">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400">
          <ShieldAlert className="h-7 w-7" />
        </div>

        <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Organizer Access Required
        </h1>

        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          This area is restricted to accounts with the{' '}
          <span className="font-semibold text-slate-900 dark:text-white">Organizer</span> role.
          {user && (
            <>
              {' '}
              You are currently signed in as{' '}
              <span className="font-semibold text-slate-900 dark:text-white">{user.name}</span> (
              {user.role}).
            </>
          )}
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link to="/events" className="btn-primary">
            <Compass className="h-4 w-4" />
            Explore Events
          </Link>
          <Link to="/profile" className="btn-secondary">
            <UserIcon className="h-4 w-4" />
            View Profile
          </Link>
        </div>
      </div>
    </div>
  );
}
