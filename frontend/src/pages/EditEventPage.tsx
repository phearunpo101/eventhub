import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { EventForm } from '../components/EventForm';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../services/api';
import { eventService } from '../services/eventService';
import type { EventItem, EventPayload } from '../types';

export function EditEventPage() {
  useDocumentTitle('Edit Event');
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const eventId = Number(id);

  useEffect(() => {
    if (Number.isNaN(eventId)) {
      setError('Invalid event ID.');
      setLoading(false);
      return;
    }

    let active = true;
    eventService
      .getById(eventId)
      .then((data) => {
        if (!active) return;
        if (user && data.organizer_id !== user.id) {
          setError('You are not authorized to edit this event.');
        } else {
          setEvent(data);
        }
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, 'Event not found.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [eventId, user]);

  const handleUpdate = async (payload: EventPayload) => {
    setSubmitting(true);
    try {
      await eventService.update(eventId, payload);
      showToast('Event updated successfully!', 'success');
      navigate('/organizer/events');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update event.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading event..." />;

  if (error || !event) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-lg font-semibold text-rose-600">{error ?? 'Event not found.'}</p>
        <Link to="/organizer/events" className="btn-secondary mt-4">
          <ArrowLeft className="h-4 w-4" />
          Back to My Events
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/organizer/events"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to My Events
      </Link>

      <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
        Edit Event
      </h1>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        Update event details, schedule, or capacity.
      </p>

      <div className="card mt-8 p-6 sm:p-8">
        <EventForm
          initialValues={{
            title: event.title,
            description: event.description,
            category: event.category,
            location: event.location,
            date: event.date,
            start_time: event.start_time,
            end_time: event.end_time,
            capacity: event.capacity,
            price: Number(event.price),
            image_url: event.image_url,
            status: event.status,
          }}
          submitLabel="Save Changes"
          submitting={submitting}
          onSubmit={handleUpdate}
        />
      </div>
    </div>
  );
}
