export type UserRole = 'attendee' | 'organizer';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface OrganizerSummary {
  id: number;
  name: string;
  email: string;
}

export interface EventItem {
  id: number;
  title: string;
  description: string;
  category: string;
  location: string;
  date: string;
  start_time: string;
  end_time: string;
  capacity: number;
  price: string;
  image_url: string | null;
  organizer_id: number;
  organizer: OrganizerSummary | null;
  booked_count: number;
  available_seats: number;
  created_at: string;
}

export interface PaginatedEvents {
  items: EventItem[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface EventPayload {
  title: string;
  description: string;
  category: string;
  location: string;
  date: string;
  start_time: string;
  end_time: string;
  capacity: number;
  price: number;
  image_url?: string | null;
}

export const EVENT_CATEGORIES = [
  'Conference',
  'Workshop',
  'Music',
  'Tech',
  'Networking',
  'Sports',
  'Arts & Culture',
  'Food & Drink',
] as const;
