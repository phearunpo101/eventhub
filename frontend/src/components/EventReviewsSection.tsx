import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { MessageSquare, Send, Star, Trash2 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../services/api';
import { reviewService } from '../services/reviewService';
import type { EventReviewsSummary } from '../types';
import { StarRating } from './StarRating';

interface EventReviewsSectionProps {
  eventId: number;
  canReview: boolean;
}

export function EventReviewsSection({ eventId, canReview }: EventReviewsSectionProps) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [summary, setSummary] = useState<EventReviewsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const loadReviews = useCallback(async () => {
    try {
      const data = await reviewService.listForEvent(eventId);
      setSummary(data);
      if (user) {
        const mine = data.reviews.find((r) => r.user_id === user.id);
        if (mine) {
          setRating(mine.rating);
          setComment(mine.comment ?? '');
        }
      }
    } catch {
      setSummary(null);
    } finally {
      setLoading(false);
    }
  }, [eventId, user]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const myExistingReview = user
    ? summary?.reviews.find((r) => r.user_id === user.id) ?? null
    : null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await reviewService.submit(eventId, {
        rating,
        comment: comment.trim() || undefined,
      });
      await loadReviews();
      showToast(
        myExistingReview ? 'Your review has been updated.' : 'Thanks for your review!',
        'success'
      );
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to submit review.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (reviewId: number) => {
    setDeletingId(reviewId);
    try {
      await reviewService.remove(reviewId);
      setComment('');
      setRating(5);
      await loadReviews();
      showToast('Review deleted.', 'info');
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to delete review.'), 'error');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="card p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Attendee Reviews
          </h2>
        </div>

        {summary && summary.review_count > 0 && summary.average_rating !== null && (
          <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            <span>{summary.average_rating.toFixed(1)}</span>
            <span className="font-medium text-amber-700/80 dark:text-amber-300/80">
              ({summary.review_count} {summary.review_count === 1 ? 'review' : 'reviews'})
            </span>
          </div>
        )}
      </div>

      {canReview && (
        <form
          onSubmit={handleSubmit}
          className="mt-5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {myExistingReview ? 'Update Your Rating' : 'Rate This Event'}
            </span>
            <StarRating value={rating} onChange={setRating} />
          </div>

          <textarea
            rows={3}
            maxLength={1500}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share what you liked about this event (optional)..."
            className="input-field mt-3 resize-y"
          />

          <div className="mt-3 flex justify-end">
            <button type="submit" disabled={submitting} className="btn-primary py-2 text-xs">
              <Send className="h-3.5 w-3.5" />
              {submitting
                ? 'Saving...'
                : myExistingReview
                  ? 'Update Review'
                  : 'Post Review'}
            </button>
          </div>
        </form>
      )}

      <div className="mt-5 space-y-4">
        {loading ? (
          <p className="text-sm text-slate-400">Loading reviews...</p>
        ) : summary && summary.reviews.length > 0 ? (
          summary.reviews.map((review) => (
            <div
              key={review.id}
              className="rounded-xl border border-slate-100 p-4 dark:border-slate-800/80"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {review.author_name}
                  </p>
                  <div className="mt-1 flex items-center gap-2">
                    <StarRating value={review.rating} size="sm" />
                    <span className="text-xs text-slate-400">
                      {new Date(review.created_at).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                </div>

                {user?.id === review.user_id && (
                  <button
                    type="button"
                    disabled={deletingId === review.id}
                    onClick={() => handleDelete(review.id)}
                    title="Delete review"
                    aria-label="Delete review"
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              {review.comment && (
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {review.comment}
                </p>
              )}
            </div>
          ))
        ) : (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No reviews yet.{canReview ? ' Be the first attendee to leave feedback!' : ''}
          </p>
        )}
      </div>
    </section>
  );
}
