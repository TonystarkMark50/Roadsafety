# Road Safety - Development Setup Guide

## Prerequisites

- Node.js 18+ and pnpm
- Docker & Docker Compose (for local PostgreSQL database)

## Quick Start

### 1. Start PostgreSQL Database

```bash
docker-compose up -d
```

This starts a PostgreSQL database on `localhost:5432` with:
- Username: `postgres`
- Password: `postgres`
- Database: `roadsafety`

### 2. Run Migrations

```bash
cd lib/db
pnpm run migrate:latest
cd ../..
```

### 3. Start Development Server

```bash
pnpm dev
```

This runs both the API server (port 3000) and web app (port 5173) concurrently.

- **API Server**: http://localhost:3000
- **Web App**: http://localhost:5173

## Alternative: Individual Development

If you only need to work on one part:

```bash
# Only web frontend
pnpm dev:web

# Only API backend
pnpm dev:api

# All services (web, api, mobile, mockup)
pnpm dev:all
```

## Environment Variables

Environment files are already created in:
- `.env.local` (root)
- `artifacts/api-server/.env.local`
- `artifacts/web/.env.local`

Update them with your actual values if needed.

## Database

The project uses Drizzle ORM with PostgreSQL. Migration files are in:
```
lib/db/src/migrations/
```

Run migrations with:
```bash
cd lib/db
pnpm run migrate:latest
```

## Stopping the Database

```bash
docker-compose down
```

To also remove data:
```bash
docker-compose down -v
```

## Troubleshooting

**Port 5432 already in use?**
- Change in `docker-compose.yml`: `"5433:5432"` and update `.env.local` DATABASE_URL

**Database connection refused?**
- Make sure Docker containers are running: `docker-compose ps`
- Wait a few seconds for database to be ready

**Migrations failed?**
- Check the database is running: `docker-compose logs postgres`
- Verify DATABASE_URL is correct in `.env.local`
