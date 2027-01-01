# EventHub REST API Reference

Base URL (local): `http://localhost:8000`
Interactive OpenAPI docs: `http://localhost:8000/docs`

All protected routes expect an `Authorization: Bearer <access_token>` header. Every response includes an `X-Process-Time` latency header, and `POST /login` / `POST /register` are protected by sliding-window per-IP rate limiting.

## Health

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Service health check |

## Authentication & Profile

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/register` | Public | Register a new `attendee` or `organizer` account and return a JWT |
| `POST` | `/login` | Public | Authenticate with email/password and return a JWT |
| `POST` | `/password-reset/request` | Public | Request a 15-minute purpose-scoped password reset token |
| `POST` | `/password-reset/confirm` | Public | Reset account password using a valid reset token |
| `GET` | `/me` | Authenticated | Return current user's profile |
| `PUT` | `/me` | Authenticated | Update current user's name or email |
| `PUT` | `/me/password` | Authenticated | Update current user's password (requires current password) |
| `GET` | `/me/export` | Authenticated | Export user's profile, bookings, reviews, saved events, and notifications as JSON |

## Events

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/events/categories` | Public | List supported event categories |
| `GET` | `/events` | Public | Paginated list with `search`, `category`, `location`, `organizer_id`, `upcoming_only`, `free_only`, `date_from`, `date_to`, `status`, `sort_by`, `page`, `limit` (defaults to `published` publicly) |
| `GET` | `/events/{event_id}` | Public | Fetch full event details and live seat availability |
| `POST` | `/events` | Organizer | Create a new event |
| `PUT` | `/events/{event_id}` | Organizer (Owner) | Update an existing event (enforces capacity >= confirmed bookings) |
| `DELETE` | `/events/{event_id}` | Organizer (Owner) | Delete an event and cascade its bookings |
| `POST` | `/events/{event_id}/duplicate` | Organizer (Owner) | Clone an existing event as a new `draft` |
| `POST` | `/uploads/banner` | Organizer | Upload a JPEG/PNG/WebP/GIF banner image (max 5 MB) and return its static URL |

## Bookings

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/bookings` | Authenticated | Reserve `1–10` seats (`quantity`) for a published event, generating a unique `ticket_code` |
| `GET` | `/bookings/me` | Authenticated | List current user's bookings (optional `status=confirmed\|cancelled`) |
| `GET` | `/bookings/me/stats` | Authenticated | Attendee dashboard stats (total, upcoming, past, cancelled) |
| `GET` | `/bookings/{booking_id}` | Authenticated (Owner) | Fetch a single booking |
| `DELETE` | `/bookings/{booking_id}` | Authenticated (Owner) | Cancel a booking and release the seat |

## Organizer Analytics & Roster

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/organizer/dashboard` | Organizer | Aggregate KPIs (events, bookings, revenue, occupancy, check-in rate, waitlist demand, average rating), category breakdown, and per-event metrics |
| `GET` | `/organizer/events/{event_id}/attendees` | Organizer (Owner) | List event attendees with quantity, ticket code, check-in timestamp, and optional `status` filter |
| `POST` | `/organizer/events/{event_id}/attendees/{booking_id}/checkin` | Organizer (Owner) | Toggle attendee check-in status (`checked_in_at`) for a confirmed booking |
| `POST` | `/organizer/events/{event_id}/checkin-by-code` | Organizer (Owner) | Verify and check in an attendee at the door using their `ticket_code` |
| `GET` | `/organizer/events/{event_id}/waitlist` | Organizer (Owner) | List FIFO waitlist queue entries for a sold-out event |
| `GET` | `/organizers/{organizer_id}` | Public | Public organizer profile with stats, average rating, and published events |

## Waitlist

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/events/{event_id}/waitlist/status` | Authenticated | Check if the current user is on the waitlist and their queue position |
| `POST` | `/events/{event_id}/waitlist` | Authenticated | Join the waitlist for a sold-out published event |
| `DELETE` | `/events/{event_id}/waitlist` | Authenticated | Leave the waitlist for an event |

## Saved / Favorite Events

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/favorites` | Authenticated | List all bookmarked events for the current user |
| `GET` | `/favorites/ids` | Authenticated | List bookmarked event IDs for fast UI state lookup |
| `POST` | `/favorites/{event_id}` | Authenticated | Toggle bookmark status for an event |

## Event Reviews & Ratings

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/events/{event_id}/reviews` | Public | Fetch event reviews, review count, and average star rating |
| `POST` | `/events/{event_id}/reviews` | Authenticated (Booked) | Create or update a 1–5 star rating and comment (confirmed attendees only) |
| `DELETE` | `/reviews/{review_id}` | Authenticated (Author) | Delete your own event review |

## Notifications

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/notifications` | Authenticated | List recent activity notifications for the current user |
| `GET` | `/notifications/unread-count` | Authenticated | Return unread notification count for Navbar badge |
| `POST` | `/notifications/{notification_id}/read` | Authenticated (Owner) | Mark a single notification as read |
| `POST` | `/notifications/read-all` | Authenticated | Mark all unread notifications as read |

## Promo Codes

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/events/{event_id}/promos/validate?code=...` | Public | Validate a promo code and preview its percentage discount |
| `POST` | `/organizer/events/{event_id}/promos` | Organizer (Owner) | Create a percentage-off promo code with optional `max_uses` |
| `GET` | `/organizer/events/{event_id}/promos` | Organizer (Owner) | List all promo codes and redemption counts for an event |
| `DELETE` | `/organizer/events/{event_id}/promos/{promo_id}` | Organizer (Owner) | Deactivate an existing promo code |

## Event Announcements

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/events/{event_id}/announcements` | Public | List organizer announcements for an event (newest first) |
| `POST` | `/events/{event_id}/announcements` | Organizer (Owner) | Post an event announcement and notify all confirmed attendees |
| `DELETE` | `/events/{event_id}/announcements/{announcement_id}` | Organizer (Owner) | Delete an event announcement |

## Event Q&A

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/events/{event_id}/questions` | Public | List public event questions and official organizer replies |
| `POST` | `/events/{event_id}/questions` | Authenticated | Ask a question about an event (notifies the organizer) |
| `PUT` | `/events/{event_id}/questions/{question_id}/answer` | Organizer (Owner) | Post or edit an official answer (notifies the asker) |
| `DELETE` | `/events/{event_id}/questions/{question_id}` | Author or Owner | Delete a question |

## Event Schedule & Agenda

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/events/{event_id}/agenda` | Public | List chronological agenda sessions for an event |
| `POST` | `/events/{event_id}/agenda` | Organizer (Owner) | Add a session slot (title, speaker, start/end time, notes) |
| `DELETE` | `/events/{event_id}/agenda/{session_id}` | Organizer (Owner) | Remove an agenda session |
