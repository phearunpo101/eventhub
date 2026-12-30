import { useEffect, useState } from 'react';
import { Calendar, Check, CheckCircle2, Clock, Copy, MapPin, Printer, Ticket, X } from 'lucide-react';
import type { BookingItem } from '../types';
import { formatEventDate, formatEventTime, formatPrice } from '../utils/formatters';

interface TicketModalProps {
  booking: BookingItem | null;
  onClose: () => void;
}

export function TicketModal({ booking, onClose }: TicketModalProps) {
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    if (!booking) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [booking, onClose]);

  if (!booking || !booking.event) return null;

  const { event } = booking;
  const ticketCode =
    booking.ticket_code ??
    `EH-${String(event.id).padStart(4, '0')}-${String(booking.id).padStart(5, '0')}`;
  const totalPrice =
    booking.total_paid !== undefined && booking.total_paid !== null
      ? Number(booking.total_paid)
      : (Number(event.price) || 0) * (booking.quantity || 1);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ticket-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="card w-full max-w-md overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-r from-indigo-600 to-sky-500 px-6 py-5 text-white">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-100">
              <Ticket className="h-4 w-4" />
              EventHub Digital Pass
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close ticket modal"
              className="rounded-lg p-1 text-white/80 transition hover:bg-white/15 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <h2 id="ticket-modal-title" className="mt-2 text-xl font-extrabold leading-snug">
            {event.title}
          </h2>
          <p className="mt-1 text-xs text-indigo-100">{event.category}</p>
        </div>

        <div className="space-y-4 p-6">
          <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4" />
              Confirmed Admission
            </span>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(ticketCode);
                  setCopiedCode(true);
                  window.setTimeout(() => setCopiedCode(false), 1800);
                } catch {
                  // Clipboard unavailable
                }
              }}
              title="Copy ticket code"
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono transition hover:bg-emerald-100 dark:hover:bg-emerald-900/50"
            >
              <span>{ticketCode}</span>
              {copiedCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5 opacity-75" />}
            </button>
          </div>

          <div className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
            <div className="flex items-center gap-2.5">
              <Calendar className="h-4 w-4 shrink-0 text-indigo-500" />
              <span>{formatEventDate(event.date)}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Clock className="h-4 w-4 shrink-0 text-indigo-500" />
              <span>
                {formatEventTime(event.start_time)} – {formatEventTime(event.end_time)}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <MapPin className="h-4 w-4 shrink-0 text-indigo-500" />
              <span>{event.location}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-dashed border-slate-200 pt-4 text-xs dark:border-slate-700">
            <div>
              <p className="font-semibold uppercase tracking-wide text-slate-400">Attendee</p>
              <p className="mt-0.5 font-semibold text-slate-900 dark:text-white">
                {booking.user?.name ?? 'Registered Guest'}
              </p>
            </div>
            <div className="text-right">
              <p className="font-semibold uppercase tracking-wide text-slate-400">
                {booking.quantity > 1 ? `${booking.quantity} Tickets` : 'Price Paid'}
              </p>
              <p className="mt-0.5 font-semibold text-slate-900 dark:text-white">
                {formatPrice(totalPrice)}
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary py-2 text-xs">
              Close
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-primary py-2 text-xs"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Ticket
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
