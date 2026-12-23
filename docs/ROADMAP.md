# EventHub — 3-Week Update Roadmap (v2.0)

## Week 1 — Core Event & Ticketing Upgrades
- [x] **Event Status & Lifecycle**: `draft`, `published`, and `cancelled` states for events, with public discovery filtering and organizer status controls.
- [x] **Multi-Ticket Booking (`quantity`)**: Allow attendees to reserve multiple seats per booking (up to 10) with quantity-aware capacity and revenue math.
- [x] **Ticket Codes & Organizer Check-In**: Generate unique server-side ticket codes (`EH-XXXX-XXXX`) and add live attendee check-in (`checked_in_at`) on `EventAttendeesPage`.
- [x] **Sold-Out Waitlist Queue**: Allow attendees to join/leave a waitlist when an event sells out with live queue position tracking.
- [x] **Banner Image Uploads & Event Duplication**: Direct event banner image upload (`POST /uploads/banner`) and 1-click event duplication as draft (`POST /events/{id}/duplicate`).

## Week 2 — Engagement, Notifications & Search Polish
- [x] **Activity Notifications**: Automatic in-app notifications on booking confirmation, cancellation, and waitlist join with Navbar unread badge and `/notifications` inbox.
- [x] **Event Reviews & Ratings**: Verified-attendee 1–5 star ratings and comments displayed with average scores on event detail pages.
- [x] **Saved / Favorite Events**: Bookmarking (`POST /favorites/{event_id}`) and dedicated `/saved` page for quick access to bookmarked events.
- [x] **Rich Organizer Analytics**: Check-in rate, waitlist demand, average event ratings, and category breakdown visualizations on `OrganizerDashboardPage`.

## Week 3 — Payments, Security & Production Hardening
- [ ] **Stripe Checkout Integration**: Paid ticket checkout, webhook confirmation (`pending` -> `confirmed`), and automated refunds.
- [ ] **Auth & Security Hardening**: Password reset via email token, refresh tokens, rate limiting, and structured request logging.
- [ ] **Automated Testing & Monitoring**: Frontend Vitest component tests, Playwright smoke tests, and error monitoring.
- [ ] **Final Release & Docs**: Finalize `docs/API_REFERENCE.md`, verify Railway migrations, and tag `v2.0.0`.
