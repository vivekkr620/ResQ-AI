## ResQ AI Disaster Management System

Production-ready Next.js + Node.js + Prisma platform for disaster reporting, SOS alerts, command-center monitoring, and emergency notifications.

## Hackathon note

This project was built for a hackathon (May 2026) by Team Algo Master.
Team lead: Vivek Kumar. The ML model was trained using Google Teachable Machine due to limited in-house training experience at the time.

## Local setup

### 1) Install dependencies

```bash
pnpm install
cd server && npm install
```

### 2) Configure environment

Use `.env.example` as your template and fill actual values in `.env.local` (frontend) and backend `.env` (`server/`):

- `DATABASE_URL`
- `JWT_SECRET`
- `CORS_ORIGIN`
- `NEXT_PUBLIC_APP_URL`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`
- `ADMIN_EMAIL`

### 3) Prisma migration

From `server/`:

```bash
npm run prisma:generate
npm run prisma:migrate
```

### 4) Run services

```bash
pnpm dev
cd server && npm run dev
```

Frontend: `http://localhost:3000`  
Backend: `http://localhost:5000`

## Frontend-backend integration

- Next.js rewrites in `next.config.ts` proxy `/api`, `/uploads`, and `/socket.io` to backend.
- Auth supports secure cookie (`resq_access_token`) and bearer fallback.
- Protected app routes are enforced in `src/proxy.ts`.
- Dashboard, reports, requests, and heatmaps consume live backend APIs.

## Deployment guide

### Vercel + Railway/Render

1. Deploy backend from `server/`
2. Set backend env vars (`DATABASE_URL`, SMTP, JWT, CORS)
3. Deploy frontend from project root
4. Set frontend env vars:
   - `BACKEND_INTERNAL_URL=https://<backend-domain>`
   - `NEXT_PUBLIC_API_BASE_URL=https://<backend-domain>`
   - `NEXT_PUBLIC_APP_URL=https://<frontend-domain>`
5. Set backend `CORS_ORIGIN=https://<frontend-domain>`

### Docker

Run frontend and backend separately; keep shared auth/cors values consistent.

### Ubuntu VPS

Use PM2/systemd for both apps with Nginx reverse proxy:

- `/` -> Next.js
- `/api`, `/uploads`, `/socket.io` -> Node backend
