# Road Safety App - Quick Reference

## Getting Started (3 Steps)

### Step 1: Install
```bash
pnpm install
```

### Step 2: Database Setup

**Choose one:**

**With Docker:**
```bash
docker-compose up -d
cd lib/db && pnpm run migrate:latest && cd ../..
```

**Cloud Database (Supabase/Railway/Neon):**
- Create PostgreSQL database
- Update `artifacts/api-server/.env.local` with connection string
- Run: `cd lib/db && pnpm run migrate:latest && cd ../..`

### Step 3: Start
```bash
pnpm dev
```

**Visit:**
- Frontend: http://localhost:5173
- Backend API: http://localhost:3000

---

## Key Fixes Made

✅ All TypeScript errors fixed
✅ Clerk dependencies removed for development
✅ Google OAuth disabled (use email/password login)
✅ Environment variables configured
✅ Development scripts added

---

## Commands

| Command | What it does |
|---------|-------------|
| `pnpm dev` | Start API + Web (recommended) |
| `pnpm dev:web` | Web app only |
| `pnpm dev:api` | API server only |
| `pnpm typecheck` | Check for TypeScript errors |
| `pnpm build` | Build all packages |

---

## Environment Files

| File | Location |
|------|----------|
| Web config | `artifacts/web/.env.local` |
| API config | `artifacts/api-server/.env.local` |
| Root config | `.env.local` |

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| Port already in use | Change port in `docker-compose.yml` or `.env` |
| Database won't connect | Ensure PostgreSQL is running, check credentials |
| TypeScript errors | Run `pnpm typecheck` to see all errors |
| "Sandbox unreachable" | This is a preview issue, not your code. Database needs to be provisioned. |

---

## Next Steps

1. ✅ Fixes applied → TypeScript clean
2. ⏭️ Set up database (choose Docker or cloud)
3. ⏭️ Run dev server
4. ⏭️ Start building!

**Full guide**: See `DEVELOPMENT.md` in the root directory
