import { api } from './api';
import type { EventReviewsSummary, ReviewItem, ReviewPayload } from '../types';

export const reviewService = {
  async listForEvent(eventId: number): Promise<EventReviewsSummary> {
    const { data } = await api.get<EventReviewsSummary>(`/events/${eventId}/reviews`);
    return data;
  },

  async submit(eventId: number, payload: ReviewPayload): Promise<ReviewItem> {
    const { data } = await api.post<ReviewItem>(`/events/${eventId}/reviews`, payload);
    return data;
  },

  async remove(reviewId: number): Promise<void> {
    await api.delete(`/reviews/${reviewId}`);
  },
};
