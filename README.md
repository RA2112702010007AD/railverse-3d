# RAILVERSE 3D

An immersive, spatial-first Indian Railway 3D booking platform built with **React Three Fiber**, **Three.js**, **GSAP**, **Express**, **TypeScript**, **Prisma ORM**, and **PostgreSQL**.

> **Disclaimer:** All train schedules, seat layouts, fares, payment flows, and `RV-DEMO-*` booking references are **simulated demo data** and are **not valid Indian Railways / IRCTC travel documents**.

---

## Walkthrough Video

https://github.com/RA2112702010007AD/railverse-3d/raw/main/docs/railverse-3d-walkthrough.webm

- [Download / View `docs/railverse-3d-walkthrough.webm`](./docs/railverse-3d-walkthrough.webm) (`1280×720`, 18 MB)

---

## Architecture & Monorepo Layout

```text
railverse-3d/
├── apps/
│   ├── web/                 # React 19 + Vite + Tailwind CSS + R3F + GSAP + Zustand + React Router
│   └── api/                 # Node.js + Express + TypeScript + Prisma + PostgreSQL + Zod + Pino
├── packages/
│   └── shared/              # Shared TypeScript DTOs, Zod schemas, Indian rail metrics, provider interfaces
├── docs/
│   ├── REFERENCE_ANALYSIS.md
│   └── PRODUCTION_AUDIT_REPORT.md
├── docker-compose.yml       # PostgreSQL 16 + API + Nginx Frontend stack
└── references/              # Visual & 3D methodology authority
```

---

## Local Development Setup

1. **Copy environment template:**
   ```bash
   cp .env.example .env
   ```
   *(When PostgreSQL is not running locally, `ALLOW_DEMO_DB_FALLBACK=true` automatically activates the serialized in-memory fallback repository.)*

2. **Install dependencies & generate Prisma Client:**
   ```bash
   npm install
   npm --workspace=@railverse/shared run build
   npm --workspace=@railverse/api run prisma:generate
   ```

3. **Run PostgreSQL migrations & seed (when PostgreSQL is available):**
   ```bash
   npx --workspace=@railverse/api prisma migrate dev
   npm --workspace=@railverse/api run prisma:seed
   ```

4. **Start Frontend & Backend together:**
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API v1: `http://localhost:4000/api/v1/health`

5. **Typecheck, Production Build & Automated Tests:**
   ```bash
   npm run typecheck
   npm run build
   npm run test
   ```

---

## Production Deployment

### Option A: Docker Compose (PostgreSQL + API + Web)

1. Set strong production secrets (`32+` characters) in `.env` or shell environment:
   ```bash
   export JWT_ACCESS_SECRET="replace-with-strong-32-char-random-secret"
   export JWT_REFRESH_SECRET="replace-with-strong-32-char-random-refresh"
   export CORS_ORIGIN="https://your-domain.example"
   ```
2. Launch all services:
   ```bash
   docker compose up --build -d
   ```
   - PostgreSQL 16 runs on `:5432` with healthchecks.
   - `api` runs `prisma migrate deploy` automatically on startup and serves `/api/v1/health`, `/api/v1/health/live`, and `/api/v1/health/ready` on `:4000`.
   - `web` serves the optimized Vite static bundle via Nginx on `:8080` and proxies `/api/*` to `api:4000`.
3. Seed initial demo stations & trains (first deploy):
   ```bash
   docker compose exec api npm run prisma:seed
   ```

### Option B: Managed Cloud Deployment (Vercel/Cloudflare Pages + Render/Fly + Managed PostgreSQL)
- **PostgreSQL**: Provision Neon / Supabase / RDS PostgreSQL 16 and set `DATABASE_URL`. Run `npx --workspace=@railverse/api prisma migrate deploy` and `npm --workspace=@railverse/api run prisma:seed`.
- **Backend (`apps/api`)**: Deploy `apps/api/Dockerfile` with `NODE_ENV=production`, `ALLOW_DEMO_DB_FALLBACK=false`, `CORS_ORIGIN`, `DATABASE_URL`, and unique `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` (default dev secrets are blocked in production). Configure health probe on `/api/v1/health/ready`.
- **Frontend (`apps/web`)**: Build with `npm --workspace=@railverse/shared run build && npm --workspace=@railverse/web run build` (`dist/`), setting `VITE_API_BASE_URL` to your deployed `/api/v1` origin and configuring SPA fallback to `index.html`.
