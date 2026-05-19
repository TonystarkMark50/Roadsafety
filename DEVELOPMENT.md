# Road Safety App - Development Setup Guide

## Prerequisites

- **Node.js** v20+ and **pnpm** v9+
- **PostgreSQL** database (local or remote)
- **Git** for version control

## Quick Start (Choose One Option)

### Option 1: Local PostgreSQL with Docker (Recommended)

**Requirements:** Docker & Docker Compose

```bash
# 1. Start PostgreSQL
docker-compose up -d

# 2. Install dependencies
pnpm install

# 3. Run database migrations
cd lib/db
pnpm run migrate:latest
cd ../..

# 4. Start dev server
pnpm dev
```

Then visit:
- **Web App**: http://localhost:5173
- **API Server**: http://localhost:3000

### Option 2: Cloud Database (Supabase, Railway, Neon)

```bash
# 1. Create a PostgreSQL database at your cloud provider
# 2. Copy the connection string

# 3. Update API server config
# Edit: artifacts/api-server/.env.local
DATABASE_URL=postgresql://user:password@host:port/database

# 4. Install dependencies
pnpm install

# 5. Run migrations
cd lib/db
pnpm run migrate:latest
cd ../..

# 6. Start dev server
pnpm dev
```

### Option 3: Local PostgreSQL Installation

**macOS (with Homebrew):**
```bash
brew install postgresql@15
brew services start postgresql@15
createdb roadsafety
```

**Ubuntu/Debian:**
```bash
sudo apt install postgresql postgresql-contrib
sudo -u postgres createdb roadsafety
```

**Windows:**
- Download and install PostgreSQL from https://www.postgresql.org/download/windows/
- Create database during installation or use pgAdmin

Then update `.env.local`:
```
DATABASE_URL=postgresql://postgres:password@localhost:5432/roadsafety
```

## Available Commands

```bash
# Development
pnpm dev          # Start API + Web app (recommended)
pnpm dev:web      # Start only web app
pnpm dev:api      # Start only API server
pnpm dev:all      # Start all services

# Building & Checking
pnpm build        # Build all packages
pnpm typecheck    # Check TypeScript types
pnpm test         # Run tests (if configured)

# Database
cd lib/db
pnpm run migrate:latest   # Run all migrations
pnpm run migrate:fresh    # Reset database
pnpm run generate         # Generate types from schema
```

## Environment Variables

### Web App
**File:** `artifacts/web/.env.local`
```
VITE_API_URL=http://localhost:3000
VITE_BASE_PATH=/
PORT=5173
VITE_CLERK_PUBLISHABLE_KEY=         # Leave empty for dev
```

### API Server
**File:** `artifacts/api-server/.env.local`
```
PORT=3000
NODE_ENV=development
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/roadsafety
JWT_SECRET=dev-secret-key-change-in-production
CORS_ORIGIN=http://localhost:5173
CLERK_SECRET_KEY=                   # Leave empty for dev
OPENAI_API_KEY=                     # Optional, for chatbot
```

## Project Structure

```
road-safety/
├── artifacts/
│   ├── api-server/               # Express.js backend
│   ├── web/                      # React Vite frontend
│   ├── mobile/                   # React Native (Expo)
│   └── mockup-sandbox/           # UI component library
├── lib/
│   ├── db/                       # Database schema & migrations
│   └── api-client-react/         # Generated API types
├── docker-compose.yml            # PostgreSQL setup
└── package.json                  # Workspace root
```

## Features

- **Incident Reporting** - Users report road safety issues
- **Emergency Services** - Directory of nearby services
- **Real-time Notifications** - Push alerts for important updates
- **Admin Dashboard** - Moderation and reporting tools
- **Transparency Reports** - Public statistics and insights
- **Budget Tracking** - Monitor road safety spending

## Authentication

The app uses custom JWT-based authentication:
- Email/password login
- Google OAuth (requires Clerk setup)
- Session management via HTTP-only cookies

**Google OAuth Setup (Optional):**
1. Create Clerk account at https://clerk.com
2. Set up Google OAuth application
3. Add to `artifacts/web/.env.local`:
   ```
   VITE_CLERK_PUBLISHABLE_KEY=your_key_here
   ```
4. Add to `artifacts/api-server/.env.local`:
   ```
   CLERK_SECRET_KEY=your_secret_here
   ```

## Troubleshooting

### ❌ "PORT environment variable is required"
**Fix:** Ensure `PORT=5173` is in `artifacts/web/.env.local`

### ❌ "DATABASE_URL must be set"
**Fix:** 
1. Ensure PostgreSQL is running: `docker-compose ps`
2. Check `DATABASE_URL` in `artifacts/api-server/.env.local`
3. Verify database exists and is accessible

### ❌ "Cannot connect to database"
```bash
# Check PostgreSQL is running
docker-compose ps

# View PostgreSQL logs
docker-compose logs postgres

# Restart database
docker-compose restart postgres
```

### ❌ "Port 5432 already in use"
Edit `docker-compose.yml` and change `"5432:5432"` to `"5433:5432"`, then update:
```
DATABASE_URL=postgresql://postgres:postgres@localhost:5433/roadsafety
```

### ❌ "Migrations failed"
```bash
# Reset database (⚠️ deletes all data)
cd lib/db
pnpm run migrate:fresh
cd ../..

# Re-run migrations
cd lib/db
pnpm run migrate:latest
cd ../..
```

### ❌ "Module not found" errors
```bash
# Clear and reinstall dependencies
rm -rf node_modules
pnpm install
```

### ❌ "TypeScript errors"
```bash
# Check all errors
pnpm typecheck

# Fix common issues
pnpm run typecheck --noEmit
```

## Development Workflow

1. **Start dev server**: `pnpm dev`
2. **Hot reload**: Changes to React/Vue components auto-reload
3. **API changes**: Update files, rebuild automatically
4. **Database schema changes**: Create new migration in `lib/db/src/migrations/`
5. **Type generation**: Run `pnpm -C lib/api-client-react run generate`

## Useful Tips

- Check API logs: Look at terminal running `pnpm dev:api`
- Check frontend errors: Open browser DevTools (F12)
- Debug API calls: Use browser Network tab or API client logs
- Database queries: Use `psql` CLI to inspect database directly

```bash
# Connect to PostgreSQL directly
psql postgresql://postgres:postgres@localhost:5432/roadsafety

# List tables
\dt

# Exit
\q
```

## Performance Optimization

- **API caching**: Configured with React Query
- **Database indexing**: See `lib/db/src/schema/`
- **Build optimization**: Uses Vite for fast builds
- **Code splitting**: Automatic with Vite

## Production Deployment

For deployment instructions, see the project README or Vercel docs.

---

**Need Help?** Check the browser console (F12) or terminal output for specific error messages.

