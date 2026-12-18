import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Calendar,
  CheckCircle2,
  DollarSign,
  Edit3,
  PlusCircle,
  Star,
  TrendingUp,
  Users,
} from 'lucide-react';
import { CategoryBreakdownCard } from '../components/CategoryBreakdownCard';
import { EmptyState } from '../components/EmptyState';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../services/api';
import { organizerService } from '../services/organizerService';
import type { OrganizerDashboard } from '../types';
import { formatEventDate, formatPrice } from '../utils/formatters';

export function OrganizerDashboardPage() {
  useDocumentTitle('Organizer Dashboard');
  const { showToast } = useToast();
  const [dashboard, setDashboard] = useState<OrganizerDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    organizerService
      .getDashboard()
      .then((res) => {
        if (active) setDashboard(res);
      })
      .catch((err) => {
        if (active) showToast(getErrorMessage(err, 'Failed to load organizer dashboard.'), 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  if (loading) return <LoadingSpinner label="Loading organizer analytics..." />;

  const kpiCards = [
    {
      label: 'Total Events',
      value: String(dashboard?.total_events ?? 0),
      subtext: `${dashboard?.upcoming_events ?? 0} upcoming`,
      icon: Calendar,
      tone: 'text-indigo-600 bg-indigo-50 dark:text-indigo-400 dark:bg-indigo-950/60',
    },
    {
      label: 'Confirmed Tickets',
      value: String(dashboard?.total_confirmed_bookings ?? 0),
      subtext:
        dashboard && dashboard.total_waitlisted > 0
          ? `${dashboard.total_waitlisted} on waitlist`
          : 'Across all events',
      icon: Users,
      tone: 'text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-950/50',
    },
    {
      label: 'Estimated Revenue',
      value: formatPrice(dashboard?.total_revenue ?? '0.00'),
      subtext: `${dashboard?.average_occupancy_rate ?? 0}% avg occupancy`,
      icon: DollarSign,
      tone: 'text-amber-600 bg-amber-50 dark:text-amber-400 dark:bg-amber-950/50',
    },
    {
      label: 'Check-In Rate',
      value: `${dashboard?.check_in_rate ?? 0}%`,
      subtext: `${dashboard?.total_checked_in ?? 0} checked in`,
      icon: CheckCircle2,
      tone: 'text-sky-600 bg-sky-50 dark:text-sky-400 dark:bg-sky-950/50',
    },
    {
      label: 'Avg. Rating',
      value:
        dashboard?.average_rating !== null && dashboard?.average_rating !== undefined
          ? `${dashboard.average_rating.toFixed(1)} / 5`
          : '—',
      subtext: 'Verified attendees',
      icon: Star,
      tone: 'text-violet-600 bg-violet-50 dark:text-violet-400 dark:bg-violet-950/50',
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
            <BarChart3 className="h-3.5 w-3.5" />
            Organizer Analytics
          </span>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Organizer Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Monitor event attendance, check-in rates, ticket revenue, and attendee feedback.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link to="/organizer/events" className="btn-secondary">
            Manage Events
          </Link>
          <Link to="/organizer/events/new" className="btn-primary">
            <PlusCircle className="h-4 w-4" />
            Create Event
          </Link>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="card p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  {card.label}
                </p>
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.tone}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-extrabold text-slate-900 dark:text-white">
                {card.value}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{card.subtext}</p>
            </div>
          );
        })}
      </div>

      {dashboard && dashboard.category_breakdown.length > 0 && (
        <div className="mt-8">
          <CategoryBreakdownCard items={dashboard.category_breakdown} />
        </div>
      )}

      <div className="mt-10">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Event Performance</h2>
        </div>

        {dashboard && dashboard.events.length > 0 ? (
          <div className="card mt-4 overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-900/60 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Event</th>
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5">Occupancy</th>
                  <th className="px-5 py-3.5">Check-In</th>
                  <th className="px-5 py-3.5">Revenue</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {dashboard.events.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/events/${item.id}`}
                          className="font-semibold text-slate-900 transition hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400"
                        >
                          {item.title}
                        </Link>
                        {item.status !== 'published' && (
                          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold capitalize text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                            {item.status}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span>
                          {item.category} · {item.location}
                        </span>
                        {item.average_rating !== null && (
                          <span className="inline-flex items-center gap-0.5 font-semibold text-amber-600 dark:text-amber-400">
                            <Star className="h-3 w-3 fill-current" />
                            {item.average_rating.toFixed(1)}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-slate-600 dark:text-slate-300">
                      {formatEventDate(item.date)}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                        <span>
                          {item.booked_count} / {item.capacity}
                        </span>
                        <span className="text-slate-400">({item.occupancy_rate}%)</span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-28 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500"
                          style={{ width: `${Math.min(100, item.occupancy_rate)}%` }}
                        />
                      </div>
                      {item.waitlist_count > 0 && (
                        <p className="mt-1 text-[11px] font-medium text-amber-600 dark:text-amber-400">
                          +{item.waitlist_count} waitlisted
                        </p>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {item.checked_in_count} / {item.booked_count}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-900 dark:text-white">
                      {formatPrice(item.revenue)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          to={`/organizer/events/${item.id}/attendees`}
                          className="btn-secondary py-1.5 text-xs"
                        >
                          <Users className="h-3.5 w-3.5" />
                          Attendees
                        </Link>
                        <Link
                          to={`/organizer/events/${item.id}/edit`}
                          className="btn-secondary py-1.5 text-xs"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="mt-4">
            <EmptyState
              title="No events published yet"
              description="Create your first event to start tracking bookings and attendance analytics."
              action={
                <Link to="/organizer/events/new" className="btn-primary">
                  <PlusCircle className="h-4 w-4" />
                  Create Event
                </Link>
              }
            />
          </div>
        )}
      </div>
    </div>
  );
}
