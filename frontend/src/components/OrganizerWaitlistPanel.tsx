import { useEffect, useState } from 'react';
import { Hourglass, Mail } from 'lucide-react';
import { organizerService } from '../services/organizerService';
import type { WaitlistAttendeeEntry } from '../types';

interface OrganizerWaitlistPanelProps {
  eventId: number;
}

export function OrganizerWaitlistPanel({ eventId }: OrganizerWaitlistPanelProps) {
  const [entries, setEntries] = useState<WaitlistAttendeeEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    organizerService
      .getEventWaitlist(eventId)
      .then((res) => {
        if (active) setEntries(res);
      })
      .catch(() => {
        if (active) setEntries([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [eventId]);

  if (!loading && entries.length === 0) return null;

  return (
    <section className="card mt-8 p-6">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Hourglass className="h-5 w-5 text-amber-600 dark:text-amber-400" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Waitlist Queue
          </h2>
        </div>
        <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
          {entries.length} waiting
        </span>
      </div>

      {loading ? (
        <p className="mt-4 text-sm text-slate-400">Loading waitlist...</p>
      ) : (
        <div className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200/80 dark:divide-slate-800 dark:border-slate-800">
          {entries.map((entry) => (
            <div
              key={entry.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 font-mono text-xs font-bold text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                  #{entry.position}
                </span>
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {entry.attendee_name}
                  </p>
                  <p className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                    <Mail className="h-3 w-3" />
                    {entry.attendee_email}
                  </p>
                </div>
              </div>
              <span className="text-xs text-slate-400">
                Joined{' '}
                {new Date(entry.joined_at).toLocaleString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  hour: 'numeric',
                  minute: '2-digit',
                })}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
