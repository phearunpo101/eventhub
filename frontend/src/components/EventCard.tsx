import { Link } from 'react-router-dom';
import { ArrowUpRight, Calendar, Clock, MapPin, Star, Users } from 'lucide-react';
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

function getDateChip(dateStr: string): { month: string; day: string } {
  const [year, month, day] = dateStr.split('-').map(Number);
  const dt = new Date(year, month - 1, day);
  return {
    month: dt.toLocaleDateString('en-US', { month: 'short' }).toUpperCase(),
    day: String(day).padStart(2, '0'),
  };
}

export function EventCard({ event }: EventCardProps) {
  const soldOut = event.available_seats <= 0;
  const past = isPastEvent(event.date);
  const dateChip = getDateChip(event.date);
  const fillPercent =
    event.capacity > 0 ? Math.min(100, Math.round((event.booked_count / event.capacity) * 100)) : 0;

  return (
    <Link
      to={`/events/${event.id}`}
      className="card group flex h-full flex-col overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:border-indigo-300/90 hover:shadow-xl hover:shadow-indigo-500/[0.07] dark:hover:border-indigo-700/80"
    >
      <div className="relative h-48 w-full overflow-hidden bg-gradient-to-br from-indigo-600 via-violet-600 to-sky-500">
        {event.image_url ? (
          <img
            src={event.image_url}
            alt={event.title}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-white/80">
            <Calendar className="h-12 w-12 opacity-60" />
          </div>
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/60 via-slate-950/10 to-transparent"
        />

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

        <span className="absolute right-3 top-3 rounded-full bg-slate-950/80 px-3 py-1 text-xs font-bold text-white shadow-sm backdrop-blur-sm">
          {formatPrice(event.price)}
        </span>

        <div className="absolute bottom-3 left-3 flex flex-col items-center rounded-xl bg-white/95 px-2.5 py-1.5 text-center leading-none shadow-md backdrop-blur-sm dark:bg-slate-900/95">
          <span className="text-[10px] font-bold tracking-wider text-indigo-600 dark:text-indigo-400">
            {dateChip.month}
          </span>
          <span className="mt-0.5 text-base font-extrabold text-slate-900 dark:text-white">
            {dateChip.day}
          </span>
        </div>

        {event.review_count > 0 && event.average_rating !== null && (
          <div className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-slate-950/80 px-2.5 py-1 text-xs font-bold text-white shadow-sm backdrop-blur-sm">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            <span>{event.average_rating.toFixed(1)}</span>
            <span className="font-normal text-slate-300">({event.review_count})</span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-2 text-lg font-bold leading-snug tracking-tight text-slate-900 transition group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
          {event.title}
        </h3>

        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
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

        <div className="mt-auto pt-4">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className={`h-full rounded-full transition-all ${
                soldOut ? 'bg-rose-500' : 'bg-gradient-to-r from-indigo-500 to-violet-500'
              }`}
              style={{ width: `${fillPercent}%` }}
            />
          </div>

          <div className="mt-3 flex items-center justify-between text-xs">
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
            <span className="inline-flex items-center gap-0.5 font-semibold text-indigo-600 transition group-hover:translate-x-0.5 dark:text-indigo-400">
              Details
              <ArrowUpRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
