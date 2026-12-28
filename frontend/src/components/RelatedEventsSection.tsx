import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { eventService } from '../services/eventService';
import type { EventItem } from '../types';
import { EventCard } from './EventCard';

interface RelatedEventsSectionProps {
  currentEventId: number;
  category: string;
}

export function RelatedEventsSection({
  currentEventId,
  category,
}: RelatedEventsSectionProps) {
  const [related, setRelated] = useState<EventItem[]>([]);

  useEffect(() => {
    let active = true;
    eventService
      .list({ category, upcoming_only: true, limit: 4, page: 1 })
      .then((res) => {
        if (!active) return;
        setRelated(res.items.filter((item) => item.id !== currentEventId).slice(0, 3));
      })
      .catch(() => {
        if (active) setRelated([]);
      });
    return () => {
      active = false;
    };
  }, [currentEventId, category]);

  if (related.length === 0) return null;

  return (
    <section className="mt-14 border-t border-slate-200/80 pt-10 dark:border-slate-800">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            More in {category}
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Similar upcoming events you might enjoy.
          </p>
        </div>
        <Link
          to={`/events?category=${encodeURIComponent(category)}`}
          className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 transition hover:text-indigo-700 dark:text-indigo-400"
        >
          View all
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {related.map((item) => (
          <EventCard key={item.id} event={item} />
        ))}
      </div>
    </section>
  );
}
