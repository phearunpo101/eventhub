import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Download, Mail, Search, Users } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../services/api';
import { eventService } from '../services/eventService';
import { organizerService } from '../services/organizerService';
import type { BookingStatus, EventAttendeeEntry, EventItem } from '../types';
import { formatEventDate } from '../utils/formatters';

export function EventAttendeesPage() {
  const { id } = useParams();
  const { showToast } = useToast();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [attendees, setAttendees] = useState<EventAttendeeEntry[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | BookingStatus>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useDocumentTitle(event ? `${event.title} Attendees` : 'Event Attendees');

  useEffect(() => {
    const eventId = Number(id);
    if (!Number.isInteger(eventId) || eventId <= 0) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    Promise.all([eventService.getById(eventId), organizerService.getEventAttendees(eventId)])
      .then(([eventRes, attendeeList]) => {
        if (!active) return;
        setEvent(eventRes);
        setAttendees(attendeeList);
      })
      .catch((err) => {
        if (active) showToast(getErrorMessage(err, 'Failed to load attendee roster.'), 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, showToast]);

  const filteredAttendees = useMemo(() => {
    const term = search.trim().toLowerCase();
    return attendees.filter((entry) => {
      if (statusFilter !== 'all' && entry.status !== statusFilter) return false;
      if (
        term &&
        !entry.attendee_name.toLowerCase().includes(term) &&
        !entry.attendee_email.toLowerCase().includes(term)
      ) {
        return false;
      }
      return true;
    });
  }, [attendees, statusFilter, search]);

  const handleExportCsv = () => {
    const headers = ['Booking ID', 'Name', 'Email', 'Status', 'Booking Date'];
    const rows = filteredAttendees.map((entry) => [
      String(entry.booking_id),
      `"${entry.attendee_name.replace(/"/g, '""')}"`,
      `"${entry.attendee_email.replace(/"/g, '""')}"`,
      entry.status,
      entry.booking_date,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `event-${event?.id ?? id}-attendees.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Attendee list exported as CSV.', 'success');
  };

  if (loading) return <LoadingSpinner label="Loading attendee roster..." />;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/organizer/dashboard"
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Organizer Dashboard
      </Link>

      <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {event ? event.title : 'Event Attendees'}
          </h1>
          {event && (
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {formatEventDate(event.date)} · {event.location} · {event.booked_count} /{' '}
              {event.capacity} seats confirmed
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={filteredAttendees.length === 0}
          className="btn-secondary self-start sm:self-auto"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      <div className="card mt-6 flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search attendees by name or email..."
            aria-label="Search attendees"
            className="input-field pl-10"
          />
        </div>

        <div className="flex items-center gap-1.5">
          {(['all', 'confirmed', 'cancelled'] as const).map((statusOption) => (
            <button
              key={statusOption}
              type="button"
              onClick={() => setStatusFilter(statusOption)}
              className={`rounded-lg px-3 py-2 text-xs font-semibold capitalize transition ${
                statusFilter === statusOption
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {statusOption}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6">
        {filteredAttendees.length > 0 ? (
          <div className="card overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-900/60 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Booking #</th>
                  <th className="px-5 py-3.5">Attendee</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Booked On</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredAttendees.map((entry) => (
                  <tr key={entry.booking_id}>
                    <td className="whitespace-nowrap px-5 py-4 font-mono text-xs text-slate-500">
                      #{entry.booking_id}
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {entry.attendee_name}
                      </p>
                      <p className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                        <Mail className="h-3.5 w-3.5" />
                        {entry.attendee_email}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          entry.status === 'confirmed'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                            : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                        }`}
                      >
                        {entry.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500 dark:text-slate-400">
                      {new Date(entry.booking_date).toLocaleString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No attendees match your filter"
            description={
              attendees.length === 0
                ? 'Nobody has booked this event yet.'
                : 'Try clearing your search or switching the status filter.'
            }
            action={
              <Link to="/organizer/dashboard" className="btn-secondary">
                <Users className="h-4 w-4" />
                Return to Dashboard
              </Link>
            }
          />
        )}
      </div>
    </div>
  );
}
