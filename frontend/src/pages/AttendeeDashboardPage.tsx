import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck2,
  CheckCircle2,
  Compass,
  History,
  Search,
  Ticket,
  XCircle,
} from 'lucide-react';
import { BookingCard } from '../components/BookingCard';
import { ConfirmModal } from '../components/ConfirmModal';
import { EmptyState } from '../components/EmptyState';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../services/api';
import { bookingService } from '../services/bookingService';
import type { AttendeeStats, BookingItem } from '../types';
import { isPastEvent } from '../utils/formatters';

type BookingTab = 'all' | 'upcoming' | 'past' | 'cancelled';

const TABS: Array<{ id: BookingTab; label: string }> = [
  { id: 'all', label: 'All Bookings' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'past', label: 'Past Attended' },
  { id: 'cancelled', label: 'Cancelled' },
];

export function AttendeeDashboardPage() {
  useDocumentTitle('My Bookings');
  const { showToast } = useToast();
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [stats, setStats] = useState<AttendeeStats | null>(null);
  const [activeTab, setActiveTab] = useState<BookingTab>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [bookingToCancel, setBookingToCancel] = useState<BookingItem | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      const [bookingList, dashboardStats] = await Promise.all([
        bookingService.listMine(),
        bookingService.getMyStats(),
      ]);
      setBookings(bookingList);
      setStats(dashboardStats);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load your bookings.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const filteredBookings = useMemo(() => {
    const term = search.trim().toLowerCase();
    return bookings.filter((item) => {
      const past = item.event ? isPastEvent(item.event.date) : false;
      if (activeTab === 'upcoming' && !(item.status === 'confirmed' && !past)) return false;
      if (activeTab === 'past' && !(item.status === 'confirmed' && past)) return false;
      if (activeTab === 'cancelled' && item.status !== 'cancelled') return false;
      if (term) {
        const hay = `${item.event?.title ?? ''} ${item.event?.location ?? ''} ${item.ticket_code ?? ''}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }, [bookings, activeTab, search]);

  const handleConfirmCancel = async () => {
    if (!bookingToCancel) return;

    setCancellingId(bookingToCancel.id);
    try {
      const updated = await bookingService.cancel(bookingToCancel.id);
      setBookings((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      const updatedStats = await bookingService.getMyStats();
      setStats(updatedStats);
      showToast('Booking cancelled successfully.', 'info');
      setBookingToCancel(null);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to cancel booking.'), 'error');
    } finally {
      setCancellingId(null);
    }
  };

  if (loading) return <LoadingSpinner label="Loading your bookings..." />;

  const statCards = [
    {
      label: 'Total Bookings',
      value: stats?.total_bookings ?? bookings.length,
      icon: Ticket,
      tone: 'text-indigo-600 bg-indigo-50 dark:text-indigo-400 dark:bg-indigo-950/60',
    },
    {
      label: 'Upcoming Confirmed',
      value: stats?.upcoming_confirmed ?? 0,
      icon: CalendarCheck2,
      tone: 'text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-950/50',
    },
    {
      label: 'Past Attended',
      value: stats?.past_attended ?? 0,
      icon: History,
      tone: 'text-sky-600 bg-sky-50 dark:text-sky-400 dark:bg-sky-950/50',
    },
    {
      label: 'Cancelled',
      value: stats?.cancelled_bookings ?? 0,
      icon: XCircle,
      tone: 'text-rose-600 bg-rose-50 dark:text-rose-400 dark:bg-rose-950/50',
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Attendee Dashboard
          </span>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            My Bookings
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Track your upcoming tickets, past events, and cancellations.
          </p>
        </div>

        <Link to="/events" className="btn-primary self-start sm:self-auto">
          <Compass className="h-4 w-4" />
          Explore Events
        </Link>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="card flex items-center gap-4 p-5">
              <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${card.tone}`}>
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  {card.label}
                </p>
                <p className="mt-0.5 text-2xl font-extrabold text-slate-900 dark:text-white">
                  {card.value}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-8 flex flex-col justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                activeTab === tab.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search event or ticket code..."
            aria-label="Search bookings"
            className="input-field py-2 pl-9 text-xs"
          />
        </div>
      </div>

      <div className="mt-6 space-y-4">
        {filteredBookings.length > 0 ? (
          filteredBookings.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              cancelling={cancellingId === booking.id}
              onCancel={(target) => setBookingToCancel(target)}
            />
          ))
        ) : (
          <EmptyState
            title={
              activeTab === 'all'
                ? "You haven't booked any events yet"
                : `No ${activeTab} bookings`
            }
            description={
              activeTab === 'all'
                ? 'Discover upcoming conferences, workshops, and concerts to reserve your first seat.'
                : 'Try switching tabs or explore more upcoming events.'
            }
            action={
              <Link to="/events" className="btn-primary">
                <Compass className="h-4 w-4" />
                Browse Events
              </Link>
            }
          />
        )}
      </div>

      <ConfirmModal
        open={Boolean(bookingToCancel)}
        title="Cancel Booking"
        description={
          bookingToCancel
            ? `Cancel your reservation for "${bookingToCancel.event?.title ?? `Event #${bookingToCancel.event_id}`}"? Your seat will be released.`
            : ''
        }
        confirmLabel="Cancel Booking"
        busy={cancellingId !== null}
        onConfirm={handleConfirmCancel}
        onClose={() => setBookingToCancel(null)}
      />
    </div>
  );
}
