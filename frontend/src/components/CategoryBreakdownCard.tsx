import { PieChart } from 'lucide-react';
import type { CategoryBreakdownItem } from '../types';
import { formatPrice } from '../utils/formatters';

interface CategoryBreakdownCardProps {
  items: CategoryBreakdownItem[];
}

export function CategoryBreakdownCard({ items }: CategoryBreakdownCardProps) {
  if (items.length === 0) return null;

  const maxBookings = Math.max(1, ...items.map((item) => item.confirmed_bookings));

  return (
    <section className="card p-6">
      <div className="flex items-center gap-2">
        <PieChart className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Performance by Category
        </h2>
      </div>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        Confirmed tickets and ticket revenue distributed across your event categories.
      </p>

      <div className="mt-5 space-y-4">
        {items.map((item) => {
          const barWidth = Math.round((item.confirmed_bookings / maxBookings) * 100);
          return (
            <div key={item.category}>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-900 dark:text-white">
                  {item.category}{' '}
                  <span className="font-normal text-slate-400">
                    ({item.event_count} {item.event_count === 1 ? 'event' : 'events'})
                  </span>
                </span>
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {item.confirmed_bookings} booked · {formatPrice(item.revenue)}
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all"
                  style={{ width: `${Math.max(barWidth, item.confirmed_bookings > 0 ? 6 : 0)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
