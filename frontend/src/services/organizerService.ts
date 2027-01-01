import { api } from './api';
import type {
  BookingStatus,
  EventAttendeeEntry,
  OrganizerDashboard,
  PublicOrganizerProfile,
  WaitlistAttendeeEntry,
} from '../types';

export const organizerService = {
  async getPublicProfile(organizerId: number): Promise<PublicOrganizerProfile> {
    const { data } = await api.get<PublicOrganizerProfile>(`/organizers/${organizerId}`);
    return data;
  },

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

  async toggleAttendeeCheckIn(
    eventId: number,
    bookingId: number
  ): Promise<EventAttendeeEntry> {
    const { data } = await api.post<EventAttendeeEntry>(
      `/organizer/events/${eventId}/attendees/${bookingId}/checkin`
    );
    return data;
  },

  async checkInByCode(eventId: number, ticketCode: string): Promise<EventAttendeeEntry> {
    const { data } = await api.post<EventAttendeeEntry>(
      `/organizer/events/${eventId}/checkin-by-code`,
      { ticket_code: ticketCode }
    );
    return data;
  },

  async getEventWaitlist(eventId: number): Promise<WaitlistAttendeeEntry[]> {
    const { data } = await api.get<WaitlistAttendeeEntry[]>(
      `/organizer/events/${eventId}/waitlist`
    );
    return data;
  },
};
