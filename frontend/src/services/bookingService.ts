import { api } from './api';
import type { AttendeeStats, BookingItem, BookingStatus } from '../types';

export const bookingService = {
  async create(eventId: number, quantity = 1, promoCode?: string): Promise<BookingItem> {
    const { data } = await api.post<BookingItem>('/bookings', {
      event_id: eventId,
      quantity,
      promo_code: promoCode?.trim() || undefined,
    });
    return data;
  },

  async listMine(status?: BookingStatus): Promise<BookingItem[]> {
    const { data } = await api.get<BookingItem[]>('/bookings/me', {
      params: status ? { status } : undefined,
    });
    return data;
  },

  async getMyStats(): Promise<AttendeeStats> {
    const { data } = await api.get<AttendeeStats>('/bookings/me/stats');
    return data;
  },

  async getById(id: number): Promise<BookingItem> {
    const { data } = await api.get<BookingItem>(`/bookings/${id}`);
    return data;
  },

  async cancel(id: number): Promise<BookingItem> {
    const { data } = await api.delete<BookingItem>(`/bookings/${id}`);
    return data;
  },
};
