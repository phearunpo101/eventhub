import { api } from './api';
import type { EventItem, EventPayload, EventStatus, PaginatedEvents } from '../types';

export type EventSortOption = 'date_asc' | 'date_desc' | 'price_asc' | 'price_desc' | 'newest';

export interface EventQueryParams {
  search?: string;
  category?: string;
  location?: string;
  organizer_id?: number;
  upcoming_only?: boolean;
  free_only?: boolean;
  date_from?: string;
  date_to?: string;
  status?: EventStatus;
  sort_by?: EventSortOption;
  page?: number;
  limit?: number;
}

export const eventService = {
  async list(params: EventQueryParams = {}): Promise<PaginatedEvents> {
    const { data } = await api.get<PaginatedEvents>('/events', { params });
    return data;
  },

  async getCategories(): Promise<string[]> {
    const { data } = await api.get<string[]>('/events/categories');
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

  async duplicate(id: number): Promise<EventItem> {
    const { data } = await api.post<EventItem>(`/events/${id}/duplicate`);
    return data;
  },

  async uploadBanner(file: File): Promise<string> {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await api.post<{ url: string }>('/uploads/banner', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.url;
  },
};
