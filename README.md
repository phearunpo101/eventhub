# EventHub — Event Management Web Application

Full-stack Event Management Web Application built with **React**, **TypeScript**, **Tailwind CSS**, **FastAPI**, **SQLAlchemy**, **Alembic**, and **PostgreSQL**.

## Development Progress

- [x] **Day 1**: Project setup (frontend & backend), PostgreSQL schema & Alembic migration, JWT + bcrypt authentication (`/register`, `/login`, `/me`)
- [x] **Day 2**: Event CRUD APIs and event management pages
- [x] **Day 3**: Event listing, search, filtering, and details pages
- [x] **Day 4**: Booking system and attendee dashboard
- [x] **Day 5**: Organizer dashboard, validation, and role-based access control
- [x] **Day 6**: UI/UX polish, bug fixes, tests, and optimization
- [x] **Day 7**: Final documentation, full Dockerization, and deployment guides
- [ ] **Day 30**:
## Key Features

- **Authentication & RBAC**: JWT + bcrypt auth with `attendee` and `organizer` roles, password change support, protected routes, and dedicated access-denied handling.
- **Event Discovery**: URL-synced keyword search, category/location/free/upcoming filters, sorting, pagination, `.ics` Add-to-Calendar export, and full event detail pages.
- **Booking System**: Real-time seat availability, duplicate & capacity enforcement, self-booking prevention, booking cancellation, printable digital tickets, and an Attendee Dashboard with status tabs.
- **Organizer Studio**: Event CRUD, Organizer Analytics Dashboard (KPIs, revenue, occupancy bars), and per-event Attendee Roster with search, status filters, and CSV export.
- **Production-Ready UX**: Dark mode, skeleton loaders, accessible confirmation modals, error boundary, route-level code splitting, and full Docker Compose stack.

## Quick Start with Docker

```bash
cp .env.example .env
docker compose up -d --build
```

- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:8000` (Swagger UI at `/docs`)

## Running Locally (Development)

### 1. Start PostgreSQL (optional — SQLite is used by default if `DATABASE_URL` is unset)
```bash
docker compose up -d db
```

### 2. Backend
```bash
cd backend
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```

### 3. Frontend
```bash
cd frontend
npm run dev
```

## Testing & Verification

```bash
# Backend tests (23 integration tests)
cd backend
.\.venv\Scripts\python.exe -m pytest -q

# Frontend TypeScript check & production build
cd frontend
npm run build
```

GitHub Actions CI (`.github/workflows/ci.yml`) automatically runs both backend `pytest` and frontend `npm run build` on every push and pull request to `main`.

## Seed Demo Data

Populate sample events, bookings, and demo accounts idempotently:

```bash
cd backend
.\.venv\Scripts\python.exe -m app.database.seed
```

Demo accounts created by the seed script:
- **Organizer**: `organizer@eventhub.dev` / `Organizer123!`
- **Attendee**: `attendee@eventhub.dev` / `Attendee123!`

## Documentation

- [REST API Reference](docs/API_REFERENCE.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [3-Week v2.0 Roadmap](docs/ROADMAP.md)
- [Changelog](CHANGELOG.md)
