import { api } from './api';
import type { PromoCodeItem, PromoValidation } from '../types';

export interface CreatePromoPayload {
  code: string;
  discount_percent: number;
  max_uses?: number | null;
}

export const promoService = {
  async validate(eventId: number, code: string): Promise<PromoValidation> {
    const { data } = await api.get<PromoValidation>(`/events/${eventId}/promos/validate`, {
      params: { code },
    });
    return data;
  },

  async listForEvent(eventId: number): Promise<PromoCodeItem[]> {
    const { data } = await api.get<PromoCodeItem[]>(`/organizer/events/${eventId}/promos`);
    return data;
  },

  async create(eventId: number, payload: CreatePromoPayload): Promise<PromoCodeItem> {
    const { data } = await api.post<PromoCodeItem>(`/organizer/events/${eventId}/promos`, payload);
    return data;
  },

  async deactivate(eventId: number, promoId: number): Promise<PromoCodeItem> {
    const { data } = await api.delete<PromoCodeItem>(
      `/organizer/events/${eventId}/promos/${promoId}`
    );
    return data;
  },
};
