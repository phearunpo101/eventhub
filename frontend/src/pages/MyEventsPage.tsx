import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Copy, Edit3, MapPin, PlusCircle, Trash2, Users } from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { EmptyState } from '../components/EmptyState';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../services/api';
import { eventService } from '../services/eventService';
import type { EventItem, EventStatus } from '../types';
import { formatEventDate, formatPrice } from '../utils/formatters';

type StatusTab = 'all' | EventStatus;

export function MyEventsPage() {
  useDocumentTitle('My Events');
  const { user } = useAuth();
  const { showToast } = useToast();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [statusTab, setStatusTab] = useState<StatusTab>('all');
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [duplicatingId, setDuplicatingId] = useState<number | null>(null);
  const [eventToDelete, setEventToDelete] = useState<EventItem | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    eventService
      .list({ organizer_id: user.id, limit: 50, page: 1 })
      .then((res) => {
        if (active) setEvents(res.items);
      })
      .catch((err) => {
        showToast(getErrorMessage(err, 'Failed to load your events.'), 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, showToast]);

  const handleConfirmDelete = async () => {
    if (!eventToDelete) return;

    setDeletingId(eventToDelete.id);
    try {
      await eventService.remove(eventToDelete.id);
      setEvents((prev) => prev.filter((e) => e.id !== eventToDelete.id));
      showToast('Event deleted successfully.', 'info');
      setEventToDelete(null);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete event.'), 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const handleDuplicate = async (event: EventItem) => {
    setDuplicatingId(event.id);
    try {
      const cloned = await eventService.duplicate(event.id);
      setEvents((prev) => [cloned, ...prev]);
      showToast(`Duplicated "${event.title}" as a draft.`, 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to duplicate event.'), 'error');
    } finally {
      setDuplicatingId(null);
    }
  };

  const filteredEvents = useMemo(
    () => (statusTab === 'all' ? events : events.filter((e) => e.status === statusTab)),
    [events, statusTab]
  );

  const tabCounts = useMemo(
    () => ({
      all: events.length,
      published: events.filter((e) => e.status === 'published').length,
      draft: events.filter((e) => e.status === 'draft').length,
      cancelled: events.filter((e) => e.status === 'cancelled').length,
    }),
    [events]
  );

  if (loading) return <LoadingSpinner label="Loading your events..." />;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            My Events
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Create, edit, and manage events you organize.
          </p>
        </div>
        <Link to="/organizer/events/new" className="btn-primary">
          <PlusCircle className="h-4 w-4" />
          Create Event
        </Link>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
        {(['all', 'published', 'draft', 'cancelled'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setStatusTab(tab)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold capitalize transition ${
              statusTab === tab
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
            }`}
          >
            <span>{tab}</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                statusTab === tab
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              {tabCounts[tab]}
            </span>
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-4">
        {filteredEvents.length > 0 ? (
          filteredEvents.map((event) => (
            <div
              key={event.id}
              className="card flex flex-col justify-between gap-5 p-5 lg:flex-row lg:items-center"
            >
              <div className="flex items-start gap-4">
                <div className="hidden h-20 w-28 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-indigo-600 to-sky-500 sm:block">
                  {event.image_url && (
                    <img
                      src={event.image_url}
                      alt={event.title}
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        event.status === 'published'
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                          : event.status === 'draft'
                            ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                            : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                      }`}
                    >
                      {event.status}
                    </span>
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                      {event.category}
                    </span>
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {formatPrice(event.price)}
                    </span>
                  </div>
                  <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                    <Link
                      to={`/events/${event.id}`}
                      className="transition hover:text-indigo-600 dark:hover:text-indigo-400"
                    >
                      {event.title}
                    </Link>
                  </h2>
                  <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-indigo-500" />
                      {formatEventDate(event.date)}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-indigo-500" />
                      {event.location}
                    </span>
                    <span className="flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
                      <Users className="h-3.5 w-3.5 text-indigo-500" />
                      {event.booked_count} / {event.capacity} booked
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to={`/organizer/events/${event.id}/attendees`}
                  className="btn-secondary py-2 text-xs"
                >
                  <Users className="h-3.5 w-3.5" />
                  Attendees
                </Link>
                <Link
                  to={`/organizer/events/${event.id}/edit`}
                  className="btn-secondary py-2 text-xs"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit
                </Link>
                <button
                  type="button"
                  disabled={duplicatingId === event.id}
                  onClick={() => handleDuplicate(event)}
                  className="btn-secondary py-2 text-xs"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {duplicatingId === event.id ? 'Cloning...' : 'Duplicate'}
                </button>
                <button
                  type="button"
                  disabled={deletingId === event.id}
                  onClick={() => setEventToDelete(event)}
                  className="btn-secondary border-rose-200 py-2 text-xs text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {deletingId === event.id ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          ))
        ) : (
          <EmptyState
            title="You haven't created any events yet"
            description="Publish your first event to start building your catalog."
            action={
              <Link to="/organizer/events/new" className="btn-primary">
                <PlusCircle className="h-4 w-4" />
                Create Event
              </Link>
            }
          />
        )}
      </div>

      <ConfirmModal
        open={Boolean(eventToDelete)}
        title="Delete Event"
        description={
          eventToDelete
            ? `Are you sure you want to permanently delete "${eventToDelete.title}"? Existing bookings for this event will also be removed.`
            : ''
        }
        confirmLabel="Delete Event"
        busy={deletingId !== null}
        onConfirm={handleConfirmDelete}
        onClose={() => setEventToDelete(null)}
      />
    </div>
  );
}
