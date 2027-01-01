# Changelog

All notable changes to **EventHub** are documented in this file.

## [2.4.0] — 2027-01-01

### Added & Improved
- **Event Schedule & Agenda Timeline**: Organizers can build chronological multi-session agendas (`POST /events/{id}/agenda`) with speaker badges and notes, rendered as a timeline on `EventDetailPage`.
- **Organizer Waitlist Roster**: New `GET /organizer/events/{id}/waitlist` endpoint and `OrganizerWaitlistPanel` on `EventAttendeesPage` showing FIFO queue positions.
- **Self-Service Account Data Export**: `GET /me/export` JSON export and "Privacy & Data Export" + "Appearance" cards on `ProfilePage`.
- **Alembic Migration `0009`**: Idempotent migration for `event_sessions`.

## [2.3.0] — 2026-12-30

### Added & Improved
- **Event Q&A Board**: Public event questions (`POST /events/{id}/questions`) with official organizer replies (`PUT /events/{id}/questions/{qid}/answer`) and automatic notifications to organizers and askers.
- **Door Check-In by Ticket Code**: Fast ticket verification endpoint (`POST /organizer/events/{id}/checkin-by-code`) and quick scan/code bar on `EventAttendeesPage`.
- **Dashboard & Ticket UX**: Search bookings by event/ticket code on `AttendeeDashboardPage`, status filter tabs with counts on `MyEventsPage`, one-click copy buttons for ticket & promo codes, and `Escape` to clear search in `EventFilterBar`.
- **Alembic Migration `0008`**: Idempotent migration for `event_questions`.

## [2.2.0] — 2026-12-28

### Added & Improved
- **Auth UI Polish**: Ambient gradient backdrops and show/hide password toggles on `LoginPage` and `RegisterPage`.
- **Filter UX**: Removable active filter chips and `/` keyboard shortcut to focus search in `EventFilterBar`.
- **Related Events**: "More in Category" recommendations section on `EventDetailPage`.
- **Booking & Layout Polish**: Promo code & checked-in pills with net `total_paid` on `BookingCard`, multi-column `Footer` with category quick links, dashed `EmptyState` cards, accessible `LoadingSpinner`, and floating `BackToTopButton`.

## [2.1.0] — 2026-12-27

### Added
- **Event Announcements**: Organizers can post event updates (`POST /events/{id}/announcements`) that automatically fan out in-app notifications to every confirmed attendee.
- **Public Organizer Profiles**: Public `/organizers/:id` pages (`GET /organizers/{id}`) showcasing organizer stats, average rating, and published events.
- **Live Event Rating Badges**: Grouped `average_rating` and `review_count` returned on event listings and displayed as star pills on `EventCard`.
- **Alembic Migration `0007`**: Idempotent migration for `event_announcements`.

## [2.0.0] — 2026-12-24

### Added
- **Event Lifecycle**: `draft`, `published`, and `cancelled` event statuses with public discovery filtering and 1-click event duplication (`POST /events/{id}/duplicate`).
- **Multi-Ticket Booking & Promo Codes**: Reserve 1–10 tickets per booking with server-generated unique ticket codes, percentage-off event promo codes, live discount validation, and net discounted revenue tracking.
- **Attendee Check-In**: Organizer door check-in toggle (`POST /organizer/events/{id}/attendees/{booking_id}/checkin`) with live check-in counts, ticket search, and CSV export.
- **Sold-Out Waitlist & Saved Events**: Automatic waitlist queue ordering (`#1 of N`) for sold-out events plus bookmarking (`POST /favorites/{event_id}`) and `/saved` page.
- **Verified Reviews & Ratings**: 1–5 star ratings and comments for confirmed attendees with average scores.
- **Banner Image Uploads**: Direct JPEG/PNG/WebP/GIF upload (`POST /uploads/banner`) served statically.
- **Activity Notifications**: Real-time booking, cancellation, and waitlist alerts with unread Navbar badge and `/notifications` inbox.
- **Rich Organizer Analytics**: Check-in rate, waitlist demand, average rating, and per-category performance breakdown.
- **Security & Auth**: Purpose-scoped JWT password reset (`/password-reset/request`, `/password-reset/confirm`), `PUT /me/password`, sliding-window auth rate limiting, and `X-Process-Time` request timing headers.
- **UI/UX & Deployment**: Plus Jakarta Sans display typography, redesigned hero and event cards, Railway/Render/Vercel/Docker deployment configs, and idempotent Alembic migrations `0001`–`0006`.

## [1.0.0] — 2026-12-13

### Added
- Initial full-stack release with React, TypeScript, Tailwind CSS, FastAPI, SQLAlchemy, Alembic, and PostgreSQL.
- JWT + bcrypt authentication, Event CRUD, search/filter/sort/pagination, single-seat booking, Attendee Dashboard, Organizer Dashboard, dark mode, and Docker Compose setup.
