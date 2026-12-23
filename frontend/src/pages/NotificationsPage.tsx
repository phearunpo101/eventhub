import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Check, CheckCheck, Compass, ExternalLink } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../services/api';
import { notificationService } from '../services/notificationService';
import type { NotificationItem } from '../types';

export function NotificationsPage() {
  useDocumentTitle('Notifications');
  const { showToast } = useToast();

  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);

  useEffect(() => {
    let active = true;
    notificationService
      .list()
      .then((res) => {
        if (active) setItems(res);
      })
      .catch((err) => {
        if (active) showToast(getErrorMessage(err, 'Failed to load notifications.'), 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  const unreadCount = items.filter((n) => !n.is_read).length;

  const handleMarkRead = async (id: number) => {
    try {
      const updated = await notificationService.markRead(id);
      setItems((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to update notification.'), 'error');
    }
  };

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      await notificationService.markAllRead();
      setItems((prev) => prev.map((item) => ({ ...item, is_read: true })));
      showToast('All notifications marked as read.', 'info');
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to mark notifications as read.'), 'error');
    } finally {
      setMarkingAll(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading notifications..." />;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
            <Bell className="h-3.5 w-3.5" />
            Activity Inbox
          </span>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {unreadCount > 0
              ? `You have ${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}.`
              : 'You are all caught up.'}
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            disabled={markingAll}
            onClick={handleMarkAllRead}
            className="btn-secondary self-start sm:self-auto"
          >
            <CheckCheck className="h-4 w-4" />
            {markingAll ? 'Marking...' : 'Mark all as read'}
          </button>
        )}
      </div>

      <div className="mt-8 space-y-3">
        {items.length > 0 ? (
          items.map((item) => (
            <div
              key={item.id}
              className={`card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center ${
                !item.is_read
                  ? 'border-indigo-200 bg-indigo-50/40 dark:border-indigo-900/70 dark:bg-indigo-950/20'
                  : ''
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  {!item.is_read && (
                    <span className="h-2 w-2 shrink-0 rounded-full bg-indigo-600 dark:bg-indigo-400" />
                  )}
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">{item.title}</h2>
                  <span className="text-xs text-slate-400">
                    {new Date(item.created_at).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{item.message}</p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {item.link && (
                  <Link
                    to={item.link}
                    onClick={() => {
                      if (!item.is_read) handleMarkRead(item.id);
                    }}
                    className="btn-secondary py-1.5 text-xs"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open
                  </Link>
                )}
                {!item.is_read && (
                  <button
                    type="button"
                    onClick={() => handleMarkRead(item.id)}
                    className="btn-secondary py-1.5 text-xs"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Mark read
                  </button>
                )}
              </div>
            </div>
          ))
        ) : (
          <EmptyState
            title="No notifications yet"
            description="Booking confirmations, cancellations, and waitlist updates will appear here."
            action={
              <Link to="/events" className="btn-primary">
                <Compass className="h-4 w-4" />
                Explore Events
              </Link>
            }
          />
        )}
      </div>
    </div>
  );
}
