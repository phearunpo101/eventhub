import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { EventForm } from '../components/EventForm';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../services/api';
import { eventService } from '../services/eventService';
import type { EventPayload } from '../types';

export function CreateEventPage() {
  useDocumentTitle('Create Event');
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [submitting, setSubmitting] = useState(false);

  const handleCreate = async (payload: EventPayload) => {
    setSubmitting(true);
    try {
      await eventService.create(payload);
      showToast('Event published successfully!', 'success');
      navigate('/organizer/events');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to create event.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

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
        Create New Event
      </h1>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        Fill in the details below to publish your event to EventHub.
      </p>

      <div className="card mt-8 p-6 sm:p-8">
        <EventForm submitLabel="Publish Event" submitting={submitting} onSubmit={handleCreate} />
      </div>
    </div>
  );
}
