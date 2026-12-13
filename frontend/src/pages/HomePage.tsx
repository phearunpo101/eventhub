import { type FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Search, Sparkles } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { EventCard } from '../components/EventCard';
import { EventCardSkeletonGrid } from '../components/EventCardSkeleton';
import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { eventService } from '../services/eventService';
import { EVENT_CATEGORIES, type EventItem } from '../types';

export function HomePage() {
  useDocumentTitle();
  const { isAuthenticated, isOrganizer } = useAuth();
  const navigate = useNavigate();

  const [searchTerm, setSearchTerm] = useState('');
  const [featuredEvents, setFeaturedEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    eventService
      .list({ upcoming_only: true, sort_by: 'date_asc', page: 1, limit: 6 })
      .then((res) => {
        if (active) setFeaturedEvents(res.items);
      })
      .catch(() => {
        if (active) setFeaturedEvents([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleHeroSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    navigate(trimmed ? `/events?search=${encodeURIComponent(trimmed)}` : '/events');
  };

  return (
    <div>
      <section className="mx-auto max-w-5xl px-4 pb-14 pt-16 text-center sm:px-6 lg:px-8">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
          <Sparkles className="h-3.5 w-3.5" />
          Discover &amp; Host Unforgettable Events
        </span>

        <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
          Find your next experience on{' '}
          <span className="bg-gradient-to-r from-indigo-600 to-sky-500 bg-clip-text text-transparent">
            EventHub
          </span>
        </h1>

        <p className="mx-auto mt-4 max-w-2xl text-lg text-slate-600 dark:text-slate-300">
          Explore tech conferences, hands-on workshops, concerts, and local meetups — or publish
          your own events in minutes.
        </p>

        <form
          onSubmit={handleHeroSearch}
          className="mx-auto mt-8 flex max-w-xl flex-col gap-2 sm:flex-row"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search conferences, music, workshops, cities..."
              aria-label="Search upcoming events"
              className="input-field py-3 pl-10"
            />
          </div>
          <button type="submit" className="btn-primary px-6 py-3">
            Search Events
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          {EVENT_CATEGORIES.map((category) => (
            <Link
              key={category}
              to={`/events?category=${encodeURIComponent(category)}`}
              className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-indigo-700 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-300"
            >
              {category}
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Upcoming Events
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Handpicked upcoming sessions happening soon.
            </p>
          </div>
          <Link
            to="/events"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 transition hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
          >
            Browse all events
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <EventCardSkeletonGrid count={3} />
        ) : featuredEvents.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredEvents.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No upcoming events yet"
            description="Be the first to publish an event and bring the community together."
            action={
              isOrganizer ? (
                <Link to="/organizer/events/new" className="btn-primary">
                  Create Event
                </Link>
              ) : !isAuthenticated ? (
                <Link to="/register" className="btn-primary">
                  Get Started
                </Link>
              ) : (
                <Link to="/events" className="btn-secondary">
                  View All Events
                </Link>
              )
            }
          />
        )}
      </section>
    </div>
  );
}
