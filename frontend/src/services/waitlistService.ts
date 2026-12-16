import { api } from './api';
import type { WaitlistStatus } from '../types';

export const waitlistService = {
  async getStatus(eventId: number): Promise<WaitlistStatus> {
    const { data } = await api.get<WaitlistStatus>(`/events/${eventId}/waitlist/status`);
    return data;
  },

  async join(eventId: number): Promise<WaitlistStatus> {
    const { data } = await api.post<WaitlistStatus>(`/events/${eventId}/waitlist`);
    return data;
  },

  async leave(eventId: number): Promise<WaitlistStatus> {
    const { data } = await api.delete<WaitlistStatus>(`/events/${eventId}/waitlist`);
    return data;
  },
};
