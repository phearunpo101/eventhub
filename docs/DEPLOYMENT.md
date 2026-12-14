# EventHub Deployment Guide

EventHub supports three production deployment paths: **Render (one-click Blueprint)**, **Vercel + managed FastAPI/Postgres**, and **Docker Compose (VPS / self-hosted)**.

## 1. Environment Configuration

Copy the template and replace secrets before deploying:

```bash
cp .env.example .env
```

Required production overrides:
- `ENVIRONMENT=production`
- `RUN_MIGRATIONS=true` (automatically runs `alembic upgrade head` on backend container boot)
- `SECRET_KEY`: Generate a strong 32+ byte random string (`openssl rand -hex 32`)
- `POSTGRES_PASSWORD`: Replace the default database password
- `CORS_ORIGINS`: Comma-separated list of your deployed frontend URL(s) (e.g., `https://eventhub.vercel.app`)
- `VITE_API_URL`: Your deployed backend base URL (e.g., `https://eventhub-api.onrender.com`)

## 2. Option A — One-Click Render Blueprint (`render.yaml`)

1. Push this repository to GitHub.
2. In the Render dashboard, choose **New + -> Blueprint** and select this repo.
3. Render reads [`render.yaml`](../render.yaml) and provisions:
   - `eventhub-db` (Managed PostgreSQL)
   - `eventhub-api` (Dockerized FastAPI service with `/health` check and auto-migrations)
   - `eventhub-web` (Static Vite React build with SPA rewrites)
4. Set `CORS_ORIGINS` on `eventhub-api` to your `eventhub-web` URL, and `VITE_API_URL` on `eventhub-web` to your `eventhub-api` URL.

## 3. Option B — Frontend on Vercel (`frontend/vercel.json`)

1. Import the repository into Vercel and set **Root Directory** to `frontend`.
2. Add environment variable `VITE_API_URL=https://<your-backend-url>`.
3. Deploy — `frontend/vercel.json` automatically handles React Router SPA rewrites and security headers.

## 4. Option C — Full-Stack Docker Compose (VPS / Local)

Build and launch PostgreSQL, FastAPI backend, and Nginx-served React frontend:

```bash
docker compose up -d --build
```

Services exposed by default:
- **Frontend**: `http://localhost:3000`
- **Backend API**: `http://localhost:8000`
- **Swagger UI**: `http://localhost:8000/docs`
- **Health / Readiness**: `http://localhost:8000/health`
- **PostgreSQL**: `localhost:5432`

Optional: Seed demo accounts and sample events into the running container:

```bash
docker compose exec backend python -m app.database.seed
```

## 5. Production Checklist

- Terminate TLS/HTTPS at your cloud platform or reverse proxy (Caddy, Nginx, Cloudflare).
- Confirm `/health` returns `{"status": "ok", "database": "connected", ...}`.
- Verify `pytest -q` (backend) and `npm run build` (frontend) pass in GitHub Actions CI before releasing.
