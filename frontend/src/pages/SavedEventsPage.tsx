import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Compass, Heart, Trash2 } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { EventCard } from '../components/EventCard';
import { EventCardSkeletonGrid } from '../components/EventCardSkeleton';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../services/api';
import { favoriteService } from '../services/favoriteService';
import type { EventItem } from '../types';

export function SavedEventsPage() {
  useDocumentTitle('Saved Events');
  const { showToast } = useToast();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    favoriteService
      .listEvents()
      .then((res) => {
        if (active) setEvents(res);
      })
      .catch((err) => {
        if (active) showToast(getErrorMessage(err, 'Failed to load saved events.'), 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [showToast]);

  const handleRemove = async (eventId: number) => {
    setRemovingId(eventId);
    try {
      await favoriteService.toggle(eventId);
      setEvents((prev) => prev.filter((item) => item.id !== eventId));
      showToast('Removed from saved events.', 'info');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to remove saved event.'), 'error');
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
            <Heart className="h-3.5 w-3.5 fill-current" />
            Bookmarked
          </span>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Saved Events
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Keep track of events you want to revisit or book later.
          </p>
        </div>

        <Link to="/events" className="btn-primary self-start sm:self-auto">
          <Compass className="h-4 w-4" />
          Explore Events
        </Link>
      </div>

      <div className="mt-8">
        {loading ? (
          <EventCardSkeletonGrid count={3} />
        ) : events.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <div key={event.id} className="relative flex flex-col">
                <EventCard event={event} />
                <button
                  type="button"
                  disabled={removingId === event.id}
                  onClick={() => handleRemove(event.id)}
                  title="Remove from saved"
                  className="mt-2 inline-flex items-center justify-center gap-1.5 self-end rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {removingId === event.id ? 'Removing...' : 'Remove'}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No saved events yet"
            description="Tap the Save button on any event page to bookmark it here for quick access."
            action={
              <Link to="/events" className="btn-primary">
                <Compass className="h-4 w-4" />
                Browse Events
              </Link>
            }
          />
        )}
      </div>
    </div>
  );
}
