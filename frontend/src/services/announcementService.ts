import { api } from './api';
import type { AnnouncementItem } from '../types';

export interface CreateAnnouncementPayload {
  title: string;
  message: string;
}

export const announcementService = {
  async listForEvent(eventId: number): Promise<AnnouncementItem[]> {
    const { data } = await api.get<AnnouncementItem[]>(`/events/${eventId}/announcements`);
    return data;
  },

  async create(eventId: number, payload: CreateAnnouncementPayload): Promise<AnnouncementItem> {
    const { data } = await api.post<AnnouncementItem>(
      `/events/${eventId}/announcements`,
      payload
    );
    return data;
  },

  async remove(eventId: number, announcementId: number): Promise<void> {
    await api.delete(`/events/${eventId}/announcements/${announcementId}`);
  },
};
