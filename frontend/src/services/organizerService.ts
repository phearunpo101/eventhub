import { api } from './api';
import type { BookingStatus, EventAttendeeEntry, OrganizerDashboard } from '../types';

export const organizerService = {
  async getDashboard(): Promise<OrganizerDashboard> {
    const { data } = await api.get<OrganizerDashboard>('/organizer/dashboard');
    return data;
  },

  async getEventAttendees(
    eventId: number,
    status?: BookingStatus
  ): Promise<EventAttendeeEntry[]> {
    const { data } = await api.get<EventAttendeeEntry[]>(
      `/organizer/events/${eventId}/attendees`,
      {
        params: status ? { status } : undefined,
      }
    );
    return data;
  },
};
