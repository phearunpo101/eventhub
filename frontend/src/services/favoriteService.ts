import { api } from './api';
import type { EventItem, FavoriteToggleResponse } from '../types';

export const favoriteService = {
  async listEvents(): Promise<EventItem[]> {
    const { data } = await api.get<EventItem[]>('/favorites');
    return data;
  },

  async listIds(): Promise<number[]> {
    const { data } = await api.get<number[]>('/favorites/ids');
    return data;
  },

  async toggle(eventId: number): Promise<FavoriteToggleResponse> {
    const { data } = await api.post<FavoriteToggleResponse>(`/favorites/${eventId}`);
    return data;
  },
};
