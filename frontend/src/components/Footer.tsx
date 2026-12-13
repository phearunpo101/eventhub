import { Link } from 'react-router-dom';
import { CalendarDays } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-6 text-sm text-slate-500 dark:text-slate-400 sm:flex-row sm:px-6 lg:px-8">
        <Link
          to="/"
          className="flex items-center gap-2 font-bold text-slate-900 transition hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400"
        >
          <CalendarDays className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <span>EventHub</span>
        </Link>

        <nav className="flex flex-wrap items-center justify-center gap-5 text-xs font-medium">
          <Link to="/" className="transition hover:text-indigo-600 dark:hover:text-indigo-400">
            Home
          </Link>
          <Link
            to="/events"
            className="transition hover:text-indigo-600 dark:hover:text-indigo-400"
          >
            Explore Events
          </Link>
          <Link
            to="/bookings"
            className="transition hover:text-indigo-600 dark:hover:text-indigo-400"
          >
            My Bookings
          </Link>
        </nav>

        <p className="text-xs">&copy; {new Date().getFullYear()} EventHub. All rights reserved.</p>
      </div>
    </footer>
  );
}
