import { Link } from 'react-router-dom';
import { CalendarDays } from 'lucide-react';
import { EVENT_CATEGORIES } from '../types';

export function Footer() {
  return (
    <footer className="border-t border-slate-200/80 bg-white dark:border-slate-800/80 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-1">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 font-display text-lg font-extrabold tracking-tight text-slate-900 dark:text-white"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm">
                <CalendarDays className="h-4 w-4" />
              </span>
              <span>EventHub</span>
            </Link>
            <p className="mt-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Discover conferences, workshops, concerts, and local meetups — or host your own with
              live ticketing, promo codes, and door check-in.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Categories
            </h3>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
              {EVENT_CATEGORIES.slice(0, 6).map((cat) => (
                <li key={cat}>
                  <Link
                    to={`/events?category=${encodeURIComponent(cat)}`}
                    className="transition hover:text-indigo-600 dark:hover:text-indigo-400"
                  >
                    {cat}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Attendees
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-slate-500 dark:text-slate-400">
              <li>
                <Link
                  to="/events"
                  className="transition hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  Explore Events
                </Link>
              </li>
              <li>
                <Link
                  to="/bookings"
                  className="transition hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  My Bookings
                </Link>
              </li>
              <li>
                <Link
                  to="/saved"
                  className="transition hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  Saved Events
                </Link>
              </li>
              <li>
                <Link
                  to="/notifications"
                  className="transition hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  Notifications
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Organizers
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-slate-500 dark:text-slate-400">
              <li>
                <Link
                  to="/organizer/dashboard"
                  className="transition hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  Analytics Dashboard
                </Link>
              </li>
              <li>
                <Link
                  to="/organizer/events"
                  className="transition hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  Manage Events
                </Link>
              </li>
              <li>
                <Link
                  to="/organizer/events/new"
                  className="transition hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  Create an Event
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-slate-100 pt-6 text-xs text-slate-400 dark:border-slate-800/80 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} EventHub. All rights reserved.</p>
          <p>Built with React, TypeScript, FastAPI &amp; PostgreSQL</p>
        </div>
      </div>
    </footer>
  );
}
