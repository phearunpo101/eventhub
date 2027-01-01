import { api } from './api';
import type { EventSessionItem } from '../types';

export interface CreateSessionPayload {
  title: string;
  speaker?: string;
  description?: string;
  start_time: string;
  end_time: string;
  sort_order?: number;
}

export const agendaService = {
  async listForEvent(eventId: number): Promise<EventSessionItem[]> {
    const { data } = await api.get<EventSessionItem[]>(`/events/${eventId}/agenda`);
    return data;
  },

  async create(eventId: number, payload: CreateSessionPayload): Promise<EventSessionItem> {
    const { data } = await api.post<EventSessionItem>(`/events/${eventId}/agenda`, payload);
    return data;
  },

  async remove(eventId: number, sessionId: number): Promise<void> {
    await api.delete(`/events/${eventId}/agenda/${sessionId}`);
  },
};
