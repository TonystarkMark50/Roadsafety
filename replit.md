# RoadSoS AI

A civic-tech road safety platform that connects citizens, government authorities, and emergency responders through AI-powered road hazard reporting, real-time SOS, and infrastructure transparency.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Auth: Custom JWT (jsonwebtoken + bcryptjs) — no Clerk
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Web: React + Vite, Wouter routing, TailwindCSS
- Mobile: Expo (React Native)

## Where things live

- `lib/db/src/schema/` — DB schema (source of truth)
  - `users.ts` — users table (no clerkId; uses passwordHash)
  - `sessions.ts` — JWT refresh token sessions
  - `audit_logs.ts` — auth audit trail
- `artifacts/api-server/src/lib/auth.ts` — JWT auth utilities (hash, verify, middleware)
- `artifacts/api-server/src/routes/auth.ts` — auth routes (/register, /login, /guest, /refresh, /me, /logout)
- `artifacts/web/src/contexts/AuthContext.tsx` — web auth (localStorage + setAuthTokenGetter)
- `artifacts/mobile/contexts/AuthContext.tsx` — mobile auth (SecureStore)

## Architecture decisions

- **Custom JWT auth** instead of Clerk: bcryptjs (12 rounds) for passwords, jsonwebtoken for access tokens (7d) and refresh tokens (30d stored hashed in sessions table).
- **Stateless access tokens** stored in localStorage (web) / SecureStore (mobile); refresh token in httpOnly cookie (web).
- **setAuthTokenGetter** used for all generated React Query hooks to include Authorization header automatically.
- **Authority role** is invite-code gated: code `ROAD_AUTH_2026` (env: `AUTHORITY_INVITE_CODE`) or first 4 slots free.
- **Guest login** creates a real DB user (role: citizen) with auto-generated email, giving full platform access.

## Product

- **Citizens** — report road hazards, track complaint status, earn civic scores
- **Government Authorities** — manage zones, resolve reports, access transparency dashboard
- **Emergency Services** — receive SOS alerts, coordinate field response
- **All roles** — live map, budget transparency, AI chatbot (RoadBot)

## User preferences

- Futuristic glassmorphism dark UI throughout (background ~#0b1426, dark blue panels)
- No Clerk — custom JWT auth only
- Guest login supported

## Gotchas

- Authority invite code: `ROAD_AUTH_2026` (set `AUTHORITY_INVITE_CODE` env var to override)
- JWT secret: set `JWT_SECRET` env var in production (falls back to dev default)
- After DB schema changes, always run `pnpm --filter @workspace/db run push`
- The `conversations.userId` is now integer (migrated from Clerk string IDs)
- Mobile dev script no longer needs `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
