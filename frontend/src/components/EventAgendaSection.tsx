import { type FormEvent, useEffect, useState } from 'react';
import { Clock, ListOrdered, Plus, Trash2, User as UserIcon } from 'lucide-react';
import { useToast } from '../hooks/useToast';
import { agendaService } from '../services/agendaService';
import { getErrorMessage } from '../services/api';
import type { EventSessionItem } from '../types';
import { formatEventTime } from '../utils/formatters';

interface EventAgendaSectionProps {
  eventId: number;
  isOwner: boolean;
}

export function EventAgendaSection({ eventId, isOwner }: EventAgendaSectionProps) {
  const { showToast } = useToast();
  const [sessions, setSessions] = useState<EventSessionItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState('');
  const [speaker, setSpeaker] = useState('');
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:00');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    agendaService
      .listForEvent(eventId)
      .then((res) => {
        if (active) setSessions(res);
      })
      .catch(() => {
        if (active) setSessions([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [eventId]);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (endTime <= startTime) {
      showToast('Session end time must be after start time.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const created = await agendaService.create(eventId, {
        title: title.trim(),
        speaker: speaker.trim() || undefined,
        description: description.trim() || undefined,
        start_time: `${startTime}:00`,
        end_time: `${endTime}:00`,
      });
      setSessions((prev) =>
        [...prev, created].sort((a, b) => a.start_time.localeCompare(b.start_time))
      );
      setTitle('');
      setSpeaker('');
      setDescription('');
      showToast('Session added to event agenda.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to add session.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (sessionId: number) => {
    try {
      await agendaService.remove(eventId, sessionId);
      setSessions((prev) => prev.filter((item) => item.id !== sessionId));
      showToast('Session removed from agenda.', 'info');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to remove session.'), 'error');
    }
  };

  if (!loading && sessions.length === 0 && !isOwner) return null;

  return (
    <section className="card p-6">
      <div className="flex items-center gap-2">
        <ListOrdered className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Schedule &amp; Agenda
        </h2>
      </div>

      {isOwner && (
        <form
          onSubmit={handleAdd}
          className="mt-4 space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Add Agenda Session
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              minLength={3}
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Session title (e.g., Opening Keynote)"
              className="input-field"
            />
            <input
              type="text"
              maxLength={120}
              value={speaker}
              onChange={(e) => setSpeaker(e.target.value)}
              placeholder="Speaker name (optional)"
              className="input-field"
            />
            <input
              type="time"
              required
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              aria-label="Session start time"
              className="input-field"
            />
            <input
              type="time"
              required
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              aria-label="Session end time"
              className="input-field"
            />
          </div>
          <input
            type="text"
            maxLength={1500}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief session notes (optional)"
            className="input-field"
          />
          <div className="flex justify-end">
            <button type="submit" disabled={submitting} className="btn-primary py-2 text-xs">
              <Plus className="h-3.5 w-3.5" />
              {submitting ? 'Adding...' : 'Add Session'}
            </button>
          </div>
        </form>
      )}

      <div className="mt-5">
        {loading ? (
          <p className="text-sm text-slate-400">Loading agenda...</p>
        ) : sessions.length > 0 ? (
          <ol className="relative space-y-4 border-l-2 border-indigo-100 pl-5 dark:border-indigo-950">
            {sessions.map((session) => (
              <li key={session.id} className="relative">
                <span className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-white bg-indigo-600 dark:border-slate-900 dark:bg-indigo-400" />
                <div className="flex items-start justify-between gap-3 rounded-xl border border-slate-100 p-3.5 dark:border-slate-800/80">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {formatEventTime(session.start_time)} – {formatEventTime(session.end_time)}
                      </span>
                      {session.speaker && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          <UserIcon className="h-3 w-3" />
                          {session.speaker}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                      {session.title}
                    </h3>
                    {session.description && (
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        {session.description}
                      </p>
                    )}
                  </div>

                  {isOwner && (
                    <button
                      type="button"
                      onClick={() => handleDelete(session.id)}
                      aria-label="Delete session"
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No agenda sessions added yet.
          </p>
        )}
      </div>
    </section>
  );
}
