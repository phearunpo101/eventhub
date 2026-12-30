import { api } from './api';
import type { QuestionItem } from '../types';

export const questionService = {
  async listForEvent(eventId: number): Promise<QuestionItem[]> {
    const { data } = await api.get<QuestionItem[]>(`/events/${eventId}/questions`);
    return data;
  },

  async ask(eventId: number, question: string): Promise<QuestionItem> {
    const { data } = await api.post<QuestionItem>(`/events/${eventId}/questions`, { question });
    return data;
  },

  async answer(eventId: number, questionId: number, answer: string): Promise<QuestionItem> {
    const { data } = await api.put<QuestionItem>(
      `/events/${eventId}/questions/${questionId}/answer`,
      { answer }
    );
    return data;
  },

  async remove(eventId: number, questionId: number): Promise<void> {
    await api.delete(`/events/${eventId}/questions/${questionId}`);
  },
};
