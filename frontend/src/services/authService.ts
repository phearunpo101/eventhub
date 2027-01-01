import { api } from './api';
import type { AuthResponse, User, UserRole } from '../types';

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface UpdateProfilePayload {
  name?: string;
  email?: string;
}

export interface ChangePasswordPayload {
  current_password: string;
  new_password: string;
}

export const authService = {
  async register(payload: RegisterPayload): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>('/register', payload);
    return data;
  },

  async login(payload: LoginPayload): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>('/login', payload);
    return data;
  },

  async getMe(): Promise<User> {
    const { data } = await api.get<User>('/me');
    return data;
  },

  async updateMe(payload: UpdateProfilePayload): Promise<User> {
    const { data } = await api.put<User>('/me', payload);
    return data;
  },

  async changePassword(payload: ChangePasswordPayload): Promise<{ message: string }> {
    const { data } = await api.put<{ message: string }>('/me/password', payload);
    return data;
  },

  async requestPasswordReset(email: string): Promise<{ message: string; reset_token?: string | null }> {
    const { data } = await api.post<{ message: string; reset_token?: string | null }>(
      '/password-reset/request',
      { email }
    );
    return data;
  },

  async confirmPasswordReset(token: string, newPassword: string): Promise<{ message: string }> {
    const { data } = await api.post<{ message: string }>('/password-reset/confirm', {
      token,
      new_password: newPassword,
    });
    return data;
  },

  async exportMyData(): Promise<Record<string, unknown>> {
    const { data } = await api.get<Record<string, unknown>>('/me/export');
    return data;
  },
};

