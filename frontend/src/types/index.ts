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

export type EventStatus = 'draft' | 'published' | 'cancelled';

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
  status: EventStatus;
  organizer_id: number;
  organizer: OrganizerSummary | null;
  booked_count: number;
  available_seats: number;
  average_rating: number | null;
  review_count: number;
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
  status?: EventStatus;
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

export type BookingStatus = 'confirmed' | 'cancelled';

export interface BookingEventSummary {
  id: number;
  title: string;
  category: string;
  location: string;
  date: string;
  start_time: string;
  end_time: string;
  price: string;
  image_url: string | null;
}

export interface BookingItem {
  id: number;
  user_id: number;
  event_id: number;
  quantity: number;
  ticket_code: string | null;
  promo_code_used: string | null;
  total_paid: string;
  booking_date: string;
  checked_in_at: string | null;
  status: BookingStatus;
  event: BookingEventSummary | null;
  user: OrganizerSummary | null;
}

export interface AttendeeStats {
  total_bookings: number;
  upcoming_confirmed: number;
  past_attended: number;
  cancelled_bookings: number;
}

export interface CategoryBreakdownItem {
  category: string;
  event_count: number;
  confirmed_bookings: number;
  revenue: string;
}

export interface OrganizerEventMetrics {
  id: number;
  title: string;
  category: string;
  location: string;
  date: string;
  status: EventStatus;
  capacity: number;
  price: string;
  booked_count: number;
  checked_in_count: number;
  waitlist_count: number;
  available_seats: number;
  revenue: string;
  occupancy_rate: number;
  average_rating: number | null;
}

export interface OrganizerDashboard {
  total_events: number;
  upcoming_events: number;
  total_confirmed_bookings: number;
  total_checked_in: number;
  check_in_rate: number;
  total_waitlisted: number;
  total_revenue: string;
  average_occupancy_rate: number;
  average_rating: number | null;
  category_breakdown: CategoryBreakdownItem[];
  events: OrganizerEventMetrics[];
}

export interface EventAttendeeEntry {
  booking_id: number;
  attendee_id: number;
  attendee_name: string;
  attendee_email: string;
  quantity: number;
  ticket_code: string | null;
  status: BookingStatus;
  booking_date: string;
  checked_in_at: string | null;
}

export interface WaitlistStatus {
  event_id: number;
  on_waitlist: boolean;
  position: number | null;
  total_waitlisted: number;
}

export interface FavoriteToggleResponse {
  event_id: number;
  is_favorited: boolean;
}

export interface ReviewItem {
  id: number;
  event_id: number;
  user_id: number;
  author_name: string;
  rating: number;
  comment: string | null;
  created_at: string;
}

export interface EventReviewsSummary {
  event_id: number;
  average_rating: number | null;
  review_count: number;
  reviews: ReviewItem[];
}

export interface ReviewPayload {
  rating: number;
  comment?: string;
}

export interface NotificationItem {
  id: number;
  user_id: number;
  title: string;
  message: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

export interface UnreadCountResponse {
  unread_count: number;
}

export interface PromoCodeItem {
  id: number;
  event_id: number;
  code: string;
  discount_percent: number;
  max_uses: number | null;
  used_count: number;
  is_active: boolean;
  created_at: string;
}

export interface PromoValidation {
  valid: boolean;
  code: string;
  discount_percent: number;
  message: string;
}

export interface AnnouncementItem {
  id: number;
  event_id: number;
  author_id: number;
  author_name: string;
  title: string;
  message: string;
  created_at: string;
}

export interface PublicOrganizerProfile {
  id: number;
  name: string;
  joined_at: string;
  published_events_count: number;
  total_reviews: number;
  average_rating: number | null;
  events: EventItem[];
}

export interface QuestionItem {
  id: number;
  event_id: number;
  user_id: number;
  author_name: string;
  question: string;
  answer: string | null;
  answered_at: string | null;
  created_at: string;
}

export interface EventSessionItem {
  id: number;
  event_id: number;
  title: string;
  speaker: string | null;
  description: string | null;
  start_time: string;
  end_time: string;
  sort_order: number;
}

export interface WaitlistAttendeeEntry {
  id: number;
  position: number;
  user_id: number;
  attendee_name: string;
  attendee_email: string;
  joined_at: string;
}
