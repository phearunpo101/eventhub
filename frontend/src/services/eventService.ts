import { api } from './api';
import type { EventItem, EventPayload, PaginatedEvents } from '../types';

export interface EventQueryParams {
  search?: string;
  category?: string;
  location?: string;
  organizer_id?: number;
  upcoming_only?: boolean;
  page?: number;
  limit?: number;
}

export const eventService = {
  async list(params: EventQueryParams = {}): Promise<PaginatedEvents> {
    const { data } = await api.get<PaginatedEvents>('/events', { params });
    return data;
  },

  async getById(id: number): Promise<EventItem> {
    const { data } = await api.get<EventItem>(`/events/${id}`);
    return data;
  },

  async create(payload: EventPayload): Promise<EventItem> {
    const { data } = await api.post<EventItem>('/events', payload);
    return data;
  },

  async update(id: number, payload: Partial<EventPayload>): Promise<EventItem> {
    const { data } = await api.put<EventItem>(`/events/${id}`, payload);
    return data;
  },

  async remove(id: number): Promise<void> {
    await api.delete(`/events/${id}`);
  },
};
