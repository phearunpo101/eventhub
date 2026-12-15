# EventHub REST API Reference

Base URL (local): `http://localhost:8000`
Interactive OpenAPI docs: `http://localhost:8000/docs`

All protected routes expect an `Authorization: Bearer <access_token>` header.

## Health

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Service health check |

## Authentication & Profile

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/register` | Public | Register a new `attendee` or `organizer` account and return a JWT |
| `POST` | `/login` | Public | Authenticate with email/password and return a JWT |
| `GET` | `/me` | Authenticated | Return current user's profile |
| `PUT` | `/me` | Authenticated | Update current user's name or email |
| `PUT` | `/me/password` | Authenticated | Update current user's password (requires current password) |

## Events

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/events/categories` | Public | List supported event categories |
| `GET` | `/events` | Public | Paginated list with `search`, `category`, `location`, `organizer_id`, `upcoming_only`, `free_only`, `date_from`, `date_to`, `status`, `sort_by`, `page`, `limit` (defaults to `published` publicly) |
| `GET` | `/events/{event_id}` | Public | Fetch full event details and live seat availability |
| `POST` | `/events` | Organizer | Create a new event |
| `PUT` | `/events/{event_id}` | Organizer (Owner) | Update an existing event (enforces capacity >= confirmed bookings) |
| `DELETE` | `/events/{event_id}` | Organizer (Owner) | Delete an event and cascade its bookings |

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
| `GET` | `/organizer/dashboard` | Organizer | Aggregate KPIs (events, bookings, revenue, occupancy) and per-event metrics |
| `GET` | `/organizer/events/{event_id}/attendees` | Organizer (Owner) | List event attendees with quantity, ticket code, check-in timestamp, and optional `status` filter |
| `POST` | `/organizer/events/{event_id}/attendees/{booking_id}/checkin` | Organizer (Owner) | Toggle attendee check-in status (`checked_in_at`) for a confirmed booking |
