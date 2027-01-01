import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Circle, Download, Mail, QrCode, Search, Users } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { OrganizerPromoPanel } from '../components/OrganizerPromoPanel';
import { OrganizerWaitlistPanel } from '../components/OrganizerWaitlistPanel';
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
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [scanCode, setScanCode] = useState('');
  const [scanning, setScanning] = useState(false);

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
        !entry.attendee_email.toLowerCase().includes(term) &&
        !(entry.ticket_code ?? '').toLowerCase().includes(term)
      ) {
        return false;
      }
      return true;
    });
  }, [attendees, statusFilter, search]);

  const checkedInSeats = useMemo(
    () =>
      attendees
        .filter((a) => a.status === 'confirmed' && a.checked_in_at !== null)
        .reduce((sum, a) => sum + (a.quantity || 1), 0),
    [attendees]
  );

  const handleToggleCheckIn = async (entry: EventAttendeeEntry) => {
    if (!event) return;
    setTogglingId(entry.booking_id);
    try {
      const updated = await organizerService.toggleAttendeeCheckIn(event.id, entry.booking_id);
      setAttendees((prev) =>
        prev.map((item) => (item.booking_id === updated.booking_id ? updated : item))
      );
      showToast(
        updated.checked_in_at
          ? `${updated.attendee_name} checked in.`
          : `Check-in undone for ${updated.attendee_name}.`,
        'success'
      );
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update check-in status.'), 'error');
    } finally {
      setTogglingId(null);
    }
  };

  const handleCheckInByCode = async (e: FormEvent) => {
    e.preventDefault();
    if (!event || !scanCode.trim()) return;
    setScanning(true);
    try {
      const updated = await organizerService.checkInByCode(event.id, scanCode.trim());
      setAttendees((prev) =>
        prev.map((item) => (item.booking_id === updated.booking_id ? updated : item))
      );
      setScanCode('');
      showToast(
        `Verified & checked in ${updated.attendee_name} (${updated.quantity} ${updated.quantity === 1 ? 'seat' : 'seats'}).`,
        'success'
      );
    } catch (err) {
      showToast(getErrorMessage(err, 'Ticket verification failed.'), 'error');
    } finally {
      setScanning(false);
    }
  };

  const handleExportCsv = () => {
    const headers = ['Booking ID', 'Ticket Code', 'Name', 'Email', 'Quantity', 'Status', 'Checked In', 'Booking Date'];
    const rows = filteredAttendees.map((entry) => [
      String(entry.booking_id),
      entry.ticket_code ?? '',
      `"${entry.attendee_name.replace(/"/g, '""')}"`,
      `"${entry.attendee_email.replace(/"/g, '""')}"`,
      String(entry.quantity || 1),
      entry.status,
      entry.checked_in_at ?? '',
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
              {event.capacity} seats confirmed ·{' '}
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                {checkedInSeats} checked in
              </span>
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

      <form
        onSubmit={handleCheckInByCode}
        className="card mt-6 flex flex-col gap-3 border-indigo-200/80 bg-indigo-50/40 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/20 sm:flex-row sm:items-center"
      >
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-indigo-700 dark:text-indigo-300">
          <QrCode className="h-4 w-4 shrink-0" />
          <span>Door Check-In</span>
        </div>
        <input
          type="text"
          value={scanCode}
          onChange={(e) => setScanCode(e.target.value.toUpperCase().replace(/\s+/g, ''))}
          placeholder="Paste or scan ticket code (e.g. EH-0001-A1B2C3) and press Enter"
          aria-label="Verify and check in by ticket code"
          className="input-field flex-1 font-mono text-xs uppercase"
        />
        <button
          type="submit"
          disabled={scanning || !scanCode.trim()}
          className="btn-primary shrink-0 py-2 text-xs"
        >
          <CheckCircle2 className="h-4 w-4" />
          {scanning ? 'Verifying...' : 'Verify & Check In'}
        </button>
      </form>

      <div className="card mt-4 flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by attendee name, email, or ticket code..."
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
                  <th className="px-5 py-3.5">Ticket</th>
                  <th className="px-5 py-3.5">Attendee</th>
                  <th className="px-5 py-3.5">Qty</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Check-In</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredAttendees.map((entry) => {
                  const isCheckedIn = entry.checked_in_at !== null;
                  return (
                    <tr key={entry.booking_id}>
                      <td className="whitespace-nowrap px-5 py-4 font-mono text-xs text-slate-600 dark:text-slate-300">
                        {entry.ticket_code ?? `#${entry.booking_id}`}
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
                      <td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-700 dark:text-slate-200">
                        {entry.quantity || 1}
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
                      <td className="whitespace-nowrap px-5 py-4 text-right">
                        {entry.status === 'confirmed' ? (
                          <button
                            type="button"
                            disabled={togglingId === entry.booking_id}
                            onClick={() => handleToggleCheckIn(entry)}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                              isCheckedIn
                                ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300'
                                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                            }`}
                          >
                            {isCheckedIn ? (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            ) : (
                              <Circle className="h-3.5 w-3.5" />
                            )}
                            {togglingId === entry.booking_id
                              ? 'Saving...'
                              : isCheckedIn
                                ? 'Checked In'
                                : 'Check In'}
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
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

      {event && <OrganizerWaitlistPanel eventId={event.id} />}
      {event && <OrganizerPromoPanel eventId={event.id} />}
    </div>
  );
}
