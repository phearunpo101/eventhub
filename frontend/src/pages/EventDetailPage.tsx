import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  Edit3,
  Mail,
  MapPin,
  Share2,
  Ticket,
  User as UserIcon,
  Users,
} from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../services/api';
import { eventService } from '../services/eventService';
import type { EventItem } from '../types';
import {
  formatEventDate,
  formatEventTime,
  formatPrice,
  getSeatStatusLabel,
  isPastEvent,
} from '../utils/formatters';

export function EventDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const eventId = Number(id);
    if (!Number.isInteger(eventId) || eventId <= 0) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setNotFound(false);

    eventService
      .getById(eventId)
      .then((res) => {
        if (active) setEvent(res);
      })
      .catch((err) => {
        if (!active) return;
        setNotFound(true);
        showToast(getErrorMessage(err, 'Could not load event details.'), 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, showToast]);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      showToast('Event link copied to clipboard.', 'success');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Unable to copy link from this browser.', 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading event details..." />;

  if (notFound || !event) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <EmptyState
          title="Event not found"
          description="This event may have been removed or the link is invalid."
          action={
            <Link to="/events" className="btn-primary">
              <ArrowLeft className="h-4 w-4" />
              Back to Events
            </Link>
          }
        />
      </div>
    );
  }

  const isOwner = user?.id === event.organizer_id;
  const soldOut = event.available_seats <= 0;
  const past = isPastEvent(event.date);
  const bookedPercent =
    event.capacity > 0 ? Math.min(100, Math.round((event.booked_count / event.capacity) * 100)) : 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/events"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to all events
        </Link>

        <div className="flex items-center gap-2">
          <button type="button" onClick={handleShare} className="btn-secondary py-2 text-xs">
            {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Share2 className="h-4 w-4" />}
            {copied ? 'Copied' : 'Share'}
          </button>
          {isOwner && (
            <Link to={`/organizer/events/${event.id}/edit`} className="btn-primary py-2 text-xs">
              <Edit3 className="h-4 w-4" />
              Edit Event
            </Link>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-indigo-600 via-indigo-500 to-sky-500 shadow-sm dark:border-slate-800">
        {event.image_url ? (
          <img
            src={event.image_url}
            alt={event.title}
            className="h-64 w-full object-cover sm:h-80 lg:h-96"
          />
        ) : (
          <div className="flex h-64 w-full items-center justify-center text-white/80 sm:h-80">
            <Calendar className="h-20 w-20 opacity-50" />
          </div>
        )}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                {event.category}
              </span>
              {past && (
                <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  Past Event
                </span>
              )}
              {soldOut && (
                <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                  Sold Out
                </span>
              )}
            </div>

            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              {event.title}
            </h1>
          </div>

          <div className="card grid grid-cols-1 gap-4 p-5 sm:grid-cols-3">
            <div className="flex items-start gap-3">
              <span className="rounded-lg bg-indigo-50 p-2 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                <Calendar className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Date</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                  {formatEventDate(event.date)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="rounded-lg bg-indigo-50 p-2 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                <Clock className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Time</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                  {formatEventTime(event.start_time)} – {formatEventTime(event.end_time)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="rounded-lg bg-indigo-50 p-2 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                <MapPin className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Location
                </p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                  {event.location}
                </p>
              </div>
            </div>
          </div>

          <section className="card p-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">About this event</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {event.description}
            </p>
          </section>
        </div>

        <aside className="space-y-6">
          <div className="card p-6">
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
                Ticket Price
              </span>
              <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
                {formatPrice(event.price)}
              </span>
            </div>

            <div className="mt-5">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                  <Users className="h-4 w-4 text-indigo-500" />
                  {getSeatStatusLabel(event.available_seats, event.capacity)}
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  {event.booked_count} / {event.capacity}
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all ${
                    soldOut ? 'bg-rose-500' : 'bg-indigo-600'
                  }`}
                  style={{ width: `${bookedPercent}%` }}
                />
              </div>
            </div>

            <div className="mt-6">
              {isOwner ? (
                <Link to={`/organizer/events/${event.id}/edit`} className="btn-primary w-full">
                  <Edit3 className="h-4 w-4" />
                  Manage This Event
                </Link>
              ) : (
                <button
                  type="button"
                  disabled={soldOut || past}
                  onClick={() =>
                    showToast('Ticket booking will be enabled in Day 4!', 'info')
                  }
                  className="btn-primary w-full"
                >
                  <Ticket className="h-4 w-4" />
                  {past ? 'Event Ended' : soldOut ? 'Sold Out' : 'Reserve a Seat'}
                </button>
              )}
            </div>
          </div>

          {event.organizer && (
            <div className="card p-6">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Organized By
              </h3>
              <div className="mt-3 flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                  <UserIcon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="truncate font-bold text-slate-900 dark:text-white">
                    {event.organizer.name}
                  </p>
                  <p className="flex items-center gap-1 truncate text-xs text-slate-500 dark:text-slate-400">
                    <Mail className="h-3.5 w-3.5 shrink-0" />
                    {event.organizer.email}
                  </p>
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
