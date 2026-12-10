import { Link } from 'react-router-dom';
import { Calendar, Clock, MapPin, Users } from 'lucide-react';
import type { EventItem } from '../types';
import {
  formatEventDate,
  formatEventTime,
  formatPrice,
  getSeatStatusLabel,
  isPastEvent,
} from '../utils/formatters';

interface EventCardProps {
  event: EventItem;
}

export function EventCard({ event }: EventCardProps) {
  const soldOut = event.available_seats <= 0;
  const past = isPastEvent(event.date);

  return (
    <Link
      to={`/events/${event.id}`}
      className="card group flex h-full flex-col overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md dark:hover:border-indigo-700"
    >
      <div className="relative h-44 w-full overflow-hidden bg-gradient-to-br from-indigo-600 via-indigo-500 to-sky-500">
        {event.image_url ? (
          <img
            src={event.image_url}
            alt={event.title}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-white/80">
            <Calendar className="h-12 w-12 opacity-60" />
          </div>
        )}

        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          <span className="rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-indigo-700 shadow-sm backdrop-blur-sm dark:bg-slate-900/90 dark:text-indigo-300">
            {event.category}
          </span>
          {past && (
            <span className="rounded-full bg-slate-900/80 px-2.5 py-1 text-xs font-semibold text-slate-200 backdrop-blur-sm">
              Past
            </span>
          )}
        </div>

        <span className="absolute right-3 top-3 rounded-full bg-slate-900/80 px-2.5 py-1 text-xs font-bold text-white backdrop-blur-sm">
          {formatPrice(event.price)}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-2 text-lg font-bold tracking-tight text-slate-900 transition group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
          {event.title}
        </h3>

        <p className="mt-2 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">
          {event.description}
        </p>

        <div className="mt-4 space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
            <span>{formatEventDate(event.date)}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
            <span>
              {formatEventTime(event.start_time)} – {formatEventTime(event.end_time)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
            <span className="truncate">{event.location}</span>
          </div>
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4 text-xs dark:border-slate-800">
          <span
            className={`inline-flex items-center gap-1.5 font-semibold ${
              soldOut
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            {getSeatStatusLabel(event.available_seats, event.capacity)}
          </span>
          <span className="font-semibold text-indigo-600 transition group-hover:translate-x-0.5 dark:text-indigo-400">
            View details →
          </span>
        </div>
      </div>
    </Link>
  );
}
