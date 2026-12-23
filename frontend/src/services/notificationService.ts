import { api } from './api';
import type { NotificationItem, UnreadCountResponse } from '../types';

export const notificationService = {
  async list(limit = 50): Promise<NotificationItem[]> {
    const { data } = await api.get<NotificationItem[]>('/notifications', {
      params: { limit },
    });
    return data;
  },

  async getUnreadCount(): Promise<number> {
    const { data } = await api.get<UnreadCountResponse>('/notifications/unread-count');
    return data.unread_count;
  },

  async markRead(id: number): Promise<NotificationItem> {
    const { data } = await api.post<NotificationItem>(`/notifications/${id}/read`);
    return data;
  },

  async markAllRead(): Promise<number> {
    const { data } = await api.post<UnreadCountResponse>('/notifications/read-all');
    return data.unread_count;
  },
};
