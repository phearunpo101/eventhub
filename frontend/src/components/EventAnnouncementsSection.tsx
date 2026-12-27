import { type FormEvent, useEffect, useState } from 'react';
import { Megaphone, Send, Trash2 } from 'lucide-react';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../services/api';
import { announcementService } from '../services/announcementService';
import type { AnnouncementItem } from '../types';

interface EventAnnouncementsSectionProps {
  eventId: number;
  isOwner: boolean;
}

export function EventAnnouncementsSection({
  eventId,
  isOwner,
}: EventAnnouncementsSectionProps) {
  const { showToast } = useToast();
  const [items, setItems] = useState<AnnouncementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    announcementService
      .listForEvent(eventId)
      .then((res) => {
        if (active) setItems(res);
      })
      .catch(() => {
        if (active) setItems([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [eventId]);

  const handlePost = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const created = await announcementService.create(eventId, {
        title: title.trim(),
        message: message.trim(),
      });
      setItems((prev) => [created, ...prev]);
      setTitle('');
      setMessage('');
      showToast('Announcement posted and confirmed attendees notified.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to post announcement.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (announcementId: number) => {
    try {
      await announcementService.remove(eventId, announcementId);
      setItems((prev) => prev.filter((item) => item.id !== announcementId));
      showToast('Announcement removed.', 'info');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete announcement.'), 'error');
    }
  };

  if (!loading && items.length === 0 && !isOwner) return null;

  return (
    <section className="card p-6">
      <div className="flex items-center gap-2">
        <Megaphone className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Organizer Updates
        </h2>
      </div>

      {isOwner && (
        <form
          onSubmit={handlePost}
          className="mt-4 space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Post an Update (notifies all confirmed attendees)
          </p>
          <input
            type="text"
            required
            minLength={3}
            maxLength={160}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Headline (e.g., Check-in opens at 8:30 AM)"
            className="input-field"
          />
          <textarea
            rows={3}
            required
            minLength={5}
            maxLength={3000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Share schedule updates, parking info, or livestream links..."
            className="input-field resize-y"
          />
          <div className="flex justify-end">
            <button type="submit" disabled={submitting} className="btn-primary py-2 text-xs">
              <Send className="h-3.5 w-3.5" />
              {submitting ? 'Posting...' : 'Post Update'}
            </button>
          </div>
        </form>
      )}

      <div className="mt-4 space-y-3">
        {loading ? (
          <p className="text-sm text-slate-400">Loading updates...</p>
        ) : items.length > 0 ? (
          items.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4 dark:border-indigo-900/50 dark:bg-indigo-950/20"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">{item.title}</h3>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {item.author_name} ·{' '}
                    {new Date(item.created_at).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
                {isOwner && (
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    aria-label="Delete announcement"
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {item.message}
              </p>
            </div>
          ))
        ) : (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No announcements posted yet.
          </p>
        )}
      </div>
    </section>
  );
}
