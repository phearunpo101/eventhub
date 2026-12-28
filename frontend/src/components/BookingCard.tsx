import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Tag,
  Ticket,
  XCircle,
} from 'lucide-react';
import type { BookingItem } from '../types';
import {
  formatEventDate,
  formatEventTime,
  formatPrice,
  isPastEvent,
} from '../utils/formatters';
import { TicketModal } from './TicketModal';

interface BookingCardProps {
  booking: BookingItem;
  cancelling: boolean;
  onCancel: (booking: BookingItem) => void;
}

export function BookingCard({ booking, cancelling, onCancel }: BookingCardProps) {
  const [ticketOpen, setTicketOpen] = useState(false);
  const event = booking.event;
  const isCancelled = booking.status === 'cancelled';
  const past = event ? isPastEvent(event.date) : false;

  const bookedOn = new Date(booking.booking_date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="card flex flex-col justify-between gap-5 p-5 lg:flex-row lg:items-center">
      <div className="flex items-start gap-4">
        <div className="hidden h-24 w-32 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-indigo-600 to-sky-500 sm:block">
          {event?.image_url ? (
            <img
              src={event.image_url}
              alt={event.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-white/80">
              <Ticket className="h-8 w-8 opacity-75" />
            </div>
          )}
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                isCancelled
                  ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                  : past
                    ? 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
              }`}
            >
              {isCancelled ? 'Cancelled' : past ? 'Attended' : 'Confirmed'}
            </span>
            {event && (
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                {event.category}
              </span>
            )}
            {booking.checked_in_at && !isCancelled && (
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700 dark:bg-sky-950/50 dark:text-sky-300">
                <CheckCircle2 className="h-3 w-3" />
                Checked In
              </span>
            )}
            {booking.promo_code_used && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                <Tag className="h-3 w-3" />
                {booking.promo_code_used}
              </span>
            )}
            <span className="text-xs font-medium text-slate-400">
              {booking.ticket_code ?? `Ref #${booking.id}`} · {booking.quantity ?? 1}{' '}
              {(booking.quantity ?? 1) === 1 ? 'ticket' : 'tickets'} · Booked {bookedOn}
            </span>
          </div>

          <h2 className="mt-1.5 text-lg font-bold text-slate-900 dark:text-white">
            {event ? (
              <Link
                to={`/events/${event.id}`}
                className="transition hover:text-indigo-600 dark:hover:text-indigo-400"
              >
                {event.title}
              </Link>
            ) : (
              `Event #${booking.event_id}`
            )}
          </h2>

          {event && (
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-indigo-500" />
                {formatEventDate(event.date)}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-indigo-500" />
                {formatEventTime(event.start_time)} – {formatEventTime(event.end_time)}
              </span>
              <span className="flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-indigo-500" />
                {event.location}
              </span>
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                {formatPrice(
                  booking.total_paid !== undefined && booking.total_paid !== null
                    ? booking.total_paid
                    : event.price
                )}
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {!isCancelled && event && (
          <button
            type="button"
            onClick={() => setTicketOpen(true)}
            className="btn-primary py-2 text-xs"
          >
            <Ticket className="h-3.5 w-3.5" />
            View Ticket
          </button>
        )}
        {event && (
          <Link to={`/events/${event.id}`} className="btn-secondary py-2 text-xs">
            <ExternalLink className="h-3.5 w-3.5" />
            View Event
          </Link>
        )}
        {!isCancelled && !past && (
          <button
            type="button"
            disabled={cancelling}
            onClick={() => onCancel(booking)}
            className="btn-secondary border-rose-200 py-2 text-xs text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/40"
          >
            <XCircle className="h-3.5 w-3.5" />
            {cancelling ? 'Cancelling...' : 'Cancel Booking'}
          </button>
        )}
      </div>

      <TicketModal booking={ticketOpen ? booking : null} onClose={() => setTicketOpen(false)} />
    </div>
  );
}
