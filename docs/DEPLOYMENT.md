# EventHub Deployment Guide

## 1. Environment Configuration

Copy the template and replace secrets before running in production:

```bash
cp .env.example .env
```

Required production overrides:
- `SECRET_KEY`: Generate a strong 32+ byte random string (`openssl rand -hex 32`).
- `POSTGRES_PASSWORD`: Replace the default database password.
- `CORS_ORIGINS`: Set to your deployed frontend origin(s), comma-separated.
- `VITE_API_URL`: Set to your deployed backend base URL.

## 2. Full-Stack Docker Deployment

Build and launch PostgreSQL, FastAPI backend, and Nginx-served React frontend:

```bash
docker compose up -d --build
```

Services exposed by default:
- **Frontend**: `http://localhost:3000`
- **Backend API**: `http://localhost:8000`
- **Swagger UI**: `http://localhost:8000/docs`
- **PostgreSQL**: `localhost:5432`

## 3. Running Database Migrations

When deploying schema updates with Alembic:

```bash
docker compose exec backend alembic upgrade head
```

## 4. Stopping & Cleanup

```bash
docker compose down
# Include -v only if you want to wipe the PostgreSQL volume:
# docker compose down -v
```

## 5. Production Checklist

- Terminate TLS/HTTPS at a reverse proxy (Caddy, Nginx, Cloudflare, or cloud load balancer).
- Run `pytest` in `backend/` and `npm run build` in `frontend/` in CI before deploying.
- Monitor `/health` for container readiness and liveness probes.
