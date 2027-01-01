import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  Heart,
  Hourglass,
  Mail,
  MapPin,
  Share2,
  Tag,
  Ticket,
  User as UserIcon,
  Users,
  XCircle,
} from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { EmptyState } from '../components/EmptyState';
import { EventAgendaSection } from '../components/EventAgendaSection';
import { EventAnnouncementsSection } from '../components/EventAnnouncementsSection';
import { EventQuestionsSection } from '../components/EventQuestionsSection';
import { EventReviewsSection } from '../components/EventReviewsSection';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { RelatedEventsSection } from '../components/RelatedEventsSection';
import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../services/api';
import { bookingService } from '../services/bookingService';
import { eventService } from '../services/eventService';
import { favoriteService } from '../services/favoriteService';
import { promoService } from '../services/promoService';
import { waitlistService } from '../services/waitlistService';
import type { BookingItem, EventItem, PromoValidation, WaitlistStatus } from '../types';
import { downloadEventIcs } from '../utils/calendar';
import {
  formatEventDate,
  formatEventTime,
  formatPrice,
  getSeatStatusLabel,
  isPastEvent,
} from '../utils/formatters';

export function EventDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [existingBooking, setExistingBooking] = useState<BookingItem | null>(null);
  const [waitlistStatus, setWaitlistStatus] = useState<WaitlistStatus | null>(null);
  const [isFavorited, setIsFavorited] = useState(false);
  const [favoriteBusy, setFavoriteBusy] = useState(false);
  const [waitlistBusy, setWaitlistBusy] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<PromoValidation | null>(null);
  const [promoBusy, setPromoBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [bookingBusy, setBookingBusy] = useState(false);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [copied, setCopied] = useState(false);

  useDocumentTitle(event?.title ?? 'Event Details');

  useEffect(() => {
    const eventId = Number(id);
    if (!Number.isInteger(eventId) || eventId <= 0) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setNotFound(false);

    const fetchEventAndBooking = async () => {
      try {
        const eventRes = await eventService.getById(eventId);
        if (!active) return;
        setEvent(eventRes);

        if (isAuthenticated) {
          try {
            const [myBookings, favIds, wlStatus] = await Promise.all([
              bookingService.listMine('confirmed'),
              favoriteService.listIds(),
              waitlistService.getStatus(eventId),
            ]);
            if (active) {
              const matched = myBookings.find((item) => item.event_id === eventId) ?? null;
              setExistingBooking(matched);
              setIsFavorited(favIds.includes(eventId));
              setWaitlistStatus(wlStatus);
            }
          } catch {
            if (active) {
              setExistingBooking(null);
              setWaitlistStatus(null);
            }
          }
        } else {
          setExistingBooking(null);
          setIsFavorited(false);
          setWaitlistStatus(null);
        }
      } catch (err) {
        if (!active) return;
        setNotFound(true);
        showToast(getErrorMessage(err, 'Could not load event details.'), 'error');
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchEventAndBooking();

    return () => {
      active = false;
    };
  }, [id, isAuthenticated, showToast]);

  const handleBookSeat = async () => {
    if (!event) return;
    if (!isAuthenticated) {
      showToast('Please log in to book a seat for this event.', 'info');
      navigate('/login', { state: { from: `/events/${event.id}` } });
      return;
    }

    setBookingBusy(true);
    try {
      const created = await bookingService.create(
        event.id,
        quantity,
        appliedPromo?.valid ? appliedPromo.code : undefined
      );
      setExistingBooking(created);
      setAppliedPromo(null);
      setPromoInput('');
      setEvent((prev) =>
        prev
          ? {
              ...prev,
              booked_count: prev.booked_count + created.quantity,
              available_seats: Math.max(prev.available_seats - created.quantity, 0),
            }
          : prev
      );
      showToast(
        `${created.quantity} seat${created.quantity > 1 ? 's' : ''} reserved! Your booking is confirmed.`,
        'success'
      );
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to reserve a seat.'), 'error');
    } finally {
      setBookingBusy(false);
    }
  };

  const handleCancelBooking = async () => {
    if (!existingBooking || !event) return;

    setBookingBusy(true);
    try {
      const releasedQty = existingBooking.quantity ?? 1;
      await bookingService.cancel(existingBooking.id);
      setExistingBooking(null);
      setEvent((prev) =>
        prev
          ? {
              ...prev,
              booked_count: Math.max(prev.booked_count - releasedQty, 0),
              available_seats: Math.min(prev.available_seats + releasedQty, prev.capacity),
            }
          : prev
      );
      setConfirmCancelOpen(false);
      showToast('Your booking has been cancelled.', 'info');
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to cancel booking.'), 'error');
    } finally {
      setBookingBusy(false);
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      showToast('Event link copied to clipboard.', 'success');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Unable to copy link from this browser.', 'error');
    }
  };

  const handleToggleFavorite = async () => {
    if (!event) return;
    if (!isAuthenticated) {
      showToast('Please log in to save events.', 'info');
      navigate('/login', { state: { from: `/events/${event.id}` } });
      return;
    }
    setFavoriteBusy(true);
    try {
      const res = await favoriteService.toggle(event.id);
      setIsFavorited(res.is_favorited);
      showToast(
        res.is_favorited ? 'Saved to your favorites.' : 'Removed from saved events.',
        'info'
      );
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to update saved status.'), 'error');
    } finally {
      setFavoriteBusy(false);
    }
  };

  const handleApplyPromo = async () => {
    if (!event || !promoInput.trim()) return;
    setPromoBusy(true);
    try {
      const res = await promoService.validate(event.id, promoInput.trim());
      setAppliedPromo(res);
      showToast(res.message, res.valid ? 'success' : 'error');
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not validate promo code.'), 'error');
    } finally {
      setPromoBusy(false);
    }
  };

  const handleWaitlistToggle = async () => {
    if (!event) return;
    if (!isAuthenticated) {
      showToast('Please log in to join the waitlist.', 'info');
      navigate('/login', { state: { from: `/events/${event.id}` } });
      return;
    }
    setWaitlistBusy(true);
    try {
      const res = waitlistStatus?.on_waitlist
        ? await waitlistService.leave(event.id)
        : await waitlistService.join(event.id);
      setWaitlistStatus(res);
      showToast(
        res.on_waitlist
          ? `Added to waitlist (#${res.position} of ${res.total_waitlisted}).`
          : 'Removed from waitlist.',
        res.on_waitlist ? 'success' : 'info'
      );
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to update waitlist status.'), 'error');
    } finally {
      setWaitlistBusy(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading event details..." />;

  if (notFound || !event) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <EmptyState
          title="Event not found"
          description="This event may have been removed or the link is invalid."
          action={
            <Link to="/events" className="btn-primary">
              <ArrowLeft className="h-4 w-4" />
              Back to Events
            </Link>
          }
        />
      </div>
    );
  }

  const isOwner = user?.id === event.organizer_id;
  const soldOut = event.available_seats <= 0;
  const past = isPastEvent(event.date);
  const notPublished = event.status !== 'published';
  const maxSelectableQty = Math.max(1, Math.min(10, event.available_seats));
  const unitPrice = Number(event.price) || 0;
  const selectedQty = Math.min(quantity, maxSelectableQty);
  const discountMultiplier = appliedPromo?.valid ? (100 - appliedPromo.discount_percent) / 100 : 1;
  const computedTotal = unitPrice * selectedQty * discountMultiplier;
  const bookedPercent =
    event.capacity > 0 ? Math.min(100, Math.round((event.booked_count / event.capacity) * 100)) : 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/events"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to all events
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={favoriteBusy}
            onClick={handleToggleFavorite}
            className={`btn-secondary py-2 text-xs ${
              isFavorited
                ? 'border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-400'
                : ''
            }`}
          >
            <Heart className={`h-4 w-4 ${isFavorited ? 'fill-current' : ''}`} />
            {isFavorited ? 'Saved' : 'Save'}
          </button>
          <button
            type="button"
            onClick={() => {
              downloadEventIcs(event);
              showToast('Calendar invite (.ics) downloaded.', 'success');
            }}
            className="btn-secondary py-2 text-xs"
          >
            <CalendarPlus className="h-4 w-4" />
            Add to Calendar
          </button>
          <button type="button" onClick={handleShare} className="btn-secondary py-2 text-xs">
            {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Share2 className="h-4 w-4" />}
            {copied ? 'Copied' : 'Share'}
          </button>
          {isOwner && (
            <Link to={`/organizer/events/${event.id}/edit`} className="btn-primary py-2 text-xs">
              <Edit3 className="h-4 w-4" />
              Edit Event
            </Link>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-indigo-600 via-indigo-500 to-sky-500 shadow-sm dark:border-slate-800">
        {event.image_url ? (
          <img
            src={event.image_url}
            alt={event.title}
            className="h-64 w-full object-cover sm:h-80 lg:h-96"
          />
        ) : (
          <div className="flex h-64 w-full items-center justify-center text-white/80 sm:h-80">
            <Calendar className="h-20 w-20 opacity-50" />
          </div>
        )}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                {event.category}
              </span>
              {past && (
                <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  Past Event
                </span>
              )}
              {soldOut && (
                <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                  Sold Out
                </span>
              )}
            </div>

            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              {event.title}
            </h1>
          </div>

          <div className="card grid grid-cols-1 gap-4 p-5 sm:grid-cols-3">
            <div className="flex items-start gap-3">
              <span className="rounded-lg bg-indigo-50 p-2 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                <Calendar className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Date</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                  {formatEventDate(event.date)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="rounded-lg bg-indigo-50 p-2 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                <Clock className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Time</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                  {formatEventTime(event.start_time)} – {formatEventTime(event.end_time)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="rounded-lg bg-indigo-50 p-2 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                <MapPin className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Location
                </p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                  {event.location}
                </p>
              </div>
            </div>
          </div>

          <section className="card p-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">About this event</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {event.description}
            </p>
          </section>

          <EventAgendaSection eventId={event.id} isOwner={isOwner} />

          <EventAnnouncementsSection eventId={event.id} isOwner={isOwner} />

          <EventQuestionsSection eventId={event.id} isOwner={isOwner} />

          <EventReviewsSection
            eventId={event.id}
            canReview={Boolean(existingBooking) && !isOwner}
          />
        </div>

        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <div className="card p-6">
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
                Ticket Price
              </span>
              <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
                {formatPrice(event.price)}
              </span>
            </div>

            <div className="mt-5">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                  <Users className="h-4 w-4 text-indigo-500" />
                  {getSeatStatusLabel(event.available_seats, event.capacity)}
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  {event.booked_count} / {event.capacity}
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all ${
                    soldOut ? 'bg-rose-500' : 'bg-indigo-600'
                  }`}
                  style={{ width: `${bookedPercent}%` }}
                />
              </div>
            </div>

            <div className="mt-6 space-y-2.5">
              {isOwner ? (
                <Link to={`/organizer/events/${event.id}/edit`} className="btn-primary w-full">
                  <Edit3 className="h-4 w-4" />
                  Manage This Event
                </Link>
              ) : existingBooking ? (
                <>
                  <div className="flex items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm font-semibold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" />
                    Seat Confirmed (#{existingBooking.id})
                  </div>
                  <Link to="/bookings" className="btn-primary w-full">
                    <Ticket className="h-4 w-4" />
                    View My Bookings
                  </Link>
                  {!past && (
                    <button
                      type="button"
                      disabled={bookingBusy}
                      onClick={() => setConfirmCancelOpen(true)}
                      className="btn-secondary w-full border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/40"
                    >
                      <XCircle className="h-4 w-4" />
                      {bookingBusy ? 'Cancelling...' : 'Cancel Booking'}
                    </button>
                  )}
                </>
              ) : (
                <>
                  {!soldOut && !past && !notPublished && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-900/60">
                        <label
                          htmlFor="ticket-qty"
                          className="font-semibold text-slate-700 dark:text-slate-300"
                        >
                          Tickets
                        </label>
                        <div className="flex items-center gap-2">
                          <select
                            id="ticket-qty"
                            value={selectedQty}
                            onChange={(e) => setQuantity(Number(e.target.value))}
                            className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          >
                            {Array.from({ length: maxSelectableQty }, (_, idx) => idx + 1).map(
                              (num) => (
                                <option key={num} value={num}>
                                  {num}
                                </option>
                              )
                            )}
                          </select>
                          {unitPrice > 0 && (
                            <span className="font-bold text-slate-900 dark:text-white">
                              {formatPrice(computedTotal)}
                            </span>
                          )}
                        </div>
                      </div>

                      {unitPrice > 0 && (
                        <div className="flex gap-1.5">
                          <div className="relative flex-1">
                            <Tag className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                            <input
                              type="text"
                              value={promoInput}
                              onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                              placeholder="Promo code"
                              aria-label="Promo code"
                              className="input-field py-1.5 pl-8 text-xs uppercase"
                            />
                          </div>
                          <button
                            type="button"
                            disabled={promoBusy || !promoInput.trim()}
                            onClick={handleApplyPromo}
                            className="btn-secondary px-3 py-1.5 text-xs"
                          >
                            {promoBusy ? '...' : 'Apply'}
                          </button>
                        </div>
                      )}

                      {appliedPromo?.valid && (
                        <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                          Code {appliedPromo.code} applied ({appliedPromo.discount_percent}% off)
                        </p>
                      )}
                    </div>
                  )}
                  {soldOut && !past && !notPublished ? (
                    <div className="space-y-2">
                      {waitlistStatus?.on_waitlist && (
                        <div className="flex items-center justify-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
                          <Hourglass className="h-3.5 w-3.5" />
                          Waitlist position #{waitlistStatus.position} of{' '}
                          {waitlistStatus.total_waitlisted}
                        </div>
                      )}
                      <button
                        type="button"
                        disabled={waitlistBusy}
                        onClick={handleWaitlistToggle}
                        className={
                          waitlistStatus?.on_waitlist
                            ? 'btn-secondary w-full'
                            : 'btn-primary w-full'
                        }
                      >
                        <Hourglass className="h-4 w-4" />
                        {waitlistBusy
                          ? 'Updating...'
                          : waitlistStatus?.on_waitlist
                            ? 'Leave Waitlist'
                            : 'Join Sold-Out Waitlist'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={soldOut || past || notPublished || bookingBusy}
                      onClick={handleBookSeat}
                      className="btn-primary w-full"
                    >
                      <Ticket className="h-4 w-4" />
                      {bookingBusy
                        ? 'Reserving...'
                        : notPublished
                          ? event.status === 'cancelled'
                            ? 'Event Cancelled'
                            : 'Draft Event'
                          : past
                            ? 'Event Ended'
                            : `Reserve ${quantity} ${quantity === 1 ? 'Seat' : 'Seats'}`}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {event.organizer && (
            <div className="card p-6">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Organized By
              </h3>
              <div className="mt-3 flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                  <UserIcon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <Link
                    to={`/organizers/${event.organizer.id}`}
                    className="block truncate font-bold text-slate-900 transition hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400"
                  >
                    {event.organizer.name}
                  </Link>
                  <p className="flex items-center gap-1 truncate text-xs text-slate-500 dark:text-slate-400">
                    <Mail className="h-3.5 w-3.5 shrink-0" />
                    {event.organizer.email}
                  </p>
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>

      <RelatedEventsSection currentEventId={event.id} category={event.category} />

      <ConfirmModal
        open={confirmCancelOpen}
        title="Cancel Booking"
        description={`Cancel your reservation for "${event.title}"? Your seat will be released immediately.`}
        confirmLabel="Cancel Booking"
        busy={bookingBusy}
        onConfirm={handleCancelBooking}
        onClose={() => setConfirmCancelOpen(false)}
      />
    </div>
  );
}
