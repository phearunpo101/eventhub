# EventHub — Event Management Web Application

Full-stack Event Management Web Application built with React, TypeScript, Tailwind CSS, FastAPI, SQLAlchemy, Alembic, and PostgreSQL.

## Development Progress

- [x] **Day 1**: Project setup (frontend & backend), PostgreSQL schema & Alembic migration, JWT + bcrypt authentication (`/register`, `/login`, `/me`)
- [x] **Day 2**: Event CRUD APIs and event management pages
- [x] **Day 3**: Event listing, search, filtering, and details pages
- [ ] **Day 4**: Booking system and attendee dashboard
- [ ] **Day 5**: Organizer dashboard, validation, and role-based access control
- [ ] **Day 6**: UI/UX polish, bug fixes, tests, and optimization
- [ ] **Day 7**: Final documentation, screenshots, full Dockerization, and deployment

## Running Locally (Day 1)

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
