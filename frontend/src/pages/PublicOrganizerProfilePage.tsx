import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Compass, Star } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { EventCard } from '../components/EventCard';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../services/api';
import { organizerService } from '../services/organizerService';
import type { PublicOrganizerProfile } from '../types';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'O';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function PublicOrganizerProfilePage() {
  const { id } = useParams();
  const { showToast } = useToast();
  const [profile, setProfile] = useState<PublicOrganizerProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useDocumentTitle(profile ? `${profile.name} — Organizer` : 'Organizer Profile');

  useEffect(() => {
    const organizerId = Number(id);
    if (!Number.isInteger(organizerId) || organizerId <= 0) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    organizerService
      .getPublicProfile(organizerId)
      .then((res) => {
        if (active) setProfile(res);
      })
      .catch((err) => {
        if (active) {
          setProfile(null);
          showToast(getErrorMessage(err, 'Organizer profile not found.'), 'error');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, showToast]);

  if (loading) return <LoadingSpinner label="Loading organizer profile..." />;

  if (!profile) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <EmptyState
          title="Organizer not found"
          description="This organizer profile could not be found."
          action={
            <Link to="/events" className="btn-primary">
              <Compass className="h-4 w-4" />
              Explore Events
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/events"
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Events
      </Link>

      <div className="card mt-6 flex flex-col items-start justify-between gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
        <div className="flex items-center gap-4">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 font-display text-xl font-extrabold text-white shadow-md shadow-indigo-500/25">
            {getInitials(profile.name)}
          </span>
          <div>
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
              Verified Organizer
            </span>
            <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              {profile.name}
            </h1>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Hosting on EventHub since{' '}
              {new Date(profile.joined_at).toLocaleDateString('en-US', {
                month: 'long',
                year: 'numeric',
              })}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-sm">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-2.5 text-center dark:border-slate-800 dark:bg-slate-950/50">
            <p className="flex items-center justify-center gap-1 text-lg font-extrabold text-slate-900 dark:text-white">
              <Calendar className="h-4 w-4 text-indigo-500" />
              {profile.published_events_count}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Published Events</p>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-2.5 text-center dark:border-slate-800 dark:bg-slate-950/50">
            <p className="flex items-center justify-center gap-1 text-lg font-extrabold text-slate-900 dark:text-white">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              {profile.average_rating !== null ? profile.average_rating.toFixed(1) : '—'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {profile.total_reviews} {profile.total_reviews === 1 ? 'Review' : 'Reviews'}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-10">
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
          Events Hosted by {profile.name}
        </h2>

        {profile.events.length > 0 ? (
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {profile.events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        ) : (
          <div className="mt-6">
            <EmptyState
              title="No published events yet"
              description="This organizer hasn't published any public events yet."
              action={
                <Link to="/events" className="btn-primary">
                  <Compass className="h-4 w-4" />
                  Browse All Events
                </Link>
              }
            />
          </div>
        )}
      </div>
    </div>
  );
}
