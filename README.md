# ResQ-AI — Autonomous Disaster Intelligence & Emergency Response Platform

> **From Real-Time Data Ingestion to Closed-Loop Emergency & Drone Response.**

**ResQ-AI** is a full-stack disaster intelligence and emergency coordination platform designed to bridge the gap between passive disaster detection and rapid, life-saving action. Built around a 4-phase closed-loop architecture (**See → Understand → Coordinate → Act**), the repository implements a production-ready Next.js 16 + Node.js/Express + Socket.IO + PostgreSQL/Prisma web platform alongside a multi-model TensorFlow.js AI triage pipeline and drone telemetry dashboard.

---

## System Architecture: The 4-Phase Closed Loop

```text
┌─────────────────────┐     ┌─────────────────────────┐     ┌────────────────────────┐     ┌─────────────────────────┐
│   PHASE 1: SEE      │     │  PHASE 2: UNDERSTAND    │     │  PHASE 3: COORDINATE   │     │     PHASE 4: ACT        │
│    (Ingestion)      │────▶│     (Intelligence)      │────▶│       (Control)        │────▶│ (Autonomous Response)   │
├─────────────────────┤     ├─────────────────────────┤     ├────────────────────────┤     ├─────────────────────────┤
│ • Citizen Reports   │     │ • Multi-Disaster AI     │     │ • Express + Socket.IO  │     │ • Multi-Channel Alerts  │
│ • Image/Video Feeds │     │ • Severity Matrix       │     │ • Live Command Map     │     │   (Email / SMS / Push)  │
│ • FFmpeg Frame      │     │   (Low → Critical)      │     │ • Rescuer GPS Telemetry│     │ • Rescue Team Dispatch  │
│   Extraction        │     │ • Victim & Damage Scan  │     │ • Drone Control UI     │     │ • Autonomous Drone      │
│ • GPS & IoT Streams │     │ • Geo-Tagging & Routing │     │ • RBAC & JWT Auth      │     │   Flight & Feedback Loop│
└─────────────────────┘     └─────────────────────────┘     └────────────────────────┘     └─────────────────────────┘
```

### Phase 1: SEE (Ingestion)
- **Current Codebase Implementation:** Ingests citizen incident reports (`/report`), uploaded disaster images/videos, and live GPS coordinates with offline-ready `clientRef` idempotency. Server-side video ingestion uses `fluent-ffmpeg`, `ffmpeg-static`, and `sharp` to extract keyframes for frame-by-frame inspection.
- **Blueprint Vision:** Unifies edge feeds from drones, CCTV cameras, IoT sensor arrays, and satellite streams via OpenCV, FFmpeg, and WebRTC/RTSP into real-time digital pipelines.

### Phase 2: UNDERSTAND (Intelligence)
- **Current Codebase Implementation:**
  - Multi-model ensemble inference (`server/src/services/ai/` & `src/lib/ai/`) powered by **TensorFlow.js (`@tensorflow/tfjs`)** and **Google Teachable Machine** models across 6 hazard classes: `flood`, `fire`, `wildfire`, `earthquake`, `cyclone`, and `tsunami`.
  - Evaluates **disaster classification**, **severity scaling** (`low`, `medium`, `high`, `critical`), **victim detection**, **infrastructure damage**, and **automated rescue recommendations**, tracking pipeline runs across stages (`queued` → `processing_media` → `running_models` → `analyzing_severity` → `generating_recommendations` → `completed`).
- **Blueprint Vision:** Expands detection with YOLOv8 (Ultralytics) / PyTorch computer vision (smoke, landslide, collapsed structure, road blockage, human detection) paired with GeoPy, Folium/GeoPandas, and PostGIS spatial routing to nearby hospitals and safe corridors.

### Phase 3: COORDINATE (Control)
- **Current Codebase Implementation:**
  - **Command Center & Live Maps (`/dashboard`, `/heatmaps`, `/track`):** Interactive Leaflet + `leaflet.heat` geospatial heatmaps, live incident management, analytics, and `DroneDashboard` monitoring.
  - **Real-Time Telemetry:** Bidirectional **Socket.IO** event bus (`rescuer:location`, `rescuer:location:update`, `incident:created`, `incident:updated`, `incident:deleted`) streaming live responder locations and incident updates.
  - **Security & RBAC:** JWT authentication (`resq_access_token` HTTP-only cookies + Bearer token fallback), OTP email verification, and Role-Based Access Control (`citizen`, `rescuer`, `admin`).
- **Blueprint Vision:** High-throughput FastAPI + Celery/Redis orchestration with `aiortc` low-latency WebRTC video streaming.

### Phase 4: ACT (Autonomous Response & Continuous Feedback Loop)
- **Current Codebase Implementation:**
  - **One-Tap SOS (`/api/emergency`):** Captures high-accuracy GPS coordinates, device metadata, IP context, and Google Maps links, persisting `EmergencyAlert` records and dispatching automated SMTP email alerts via Nodemailer.
  - **Mission Lifecycle (`/api/rescue`):** Assigns rescue teams and tracks mission states (`assigned` → `en_route` → `on_site` → `completed`) until the zone is marked safe.
- **Blueprint Vision:** Synchronizes Twilio/FCM alerts with autonomous UAV deployment (`MAVSDK`, `DroneKit`, `PX4 / ArduPilot`) for auto-flight to incident coordinates, thermal/RGB survivor surveillance, and continuous post-mission model improvement.

---

## Tech Stack (Implemented Codebase vs. Target Architecture)

| Layer | Current Repository Stack | Target Blueprint Stack (Roadmap) |
| :--- | :--- | :--- |
| **Frontend & PWA** | Next.js 16 (App Router), React 19, TypeScript 5, Tailwind CSS 4, Framer Motion, `next-pwa` | Next.js, Tailwind CSS, Mapbox / Leaflet |
| **Maps & Visualization** | Leaflet, React-Leaflet, `leaflet.heat` | Folium, GeoPandas, Mapbox / Leaflet |
| **Backend & Real-Time** | Node.js (ESM), Express 5, Socket.IO 4, Zod, Helmet | FastAPI, Uvicorn, WebSockets, `aiortc`, Celery / Redis |
| **Database** | PostgreSQL + Prisma ORM (17 models, 9 enums) | PostgreSQL + PostGIS, Redis |
| **AI & Media** | TensorFlow.js (`@tensorflow/tfjs`), `@teachablemachine/image`, Sharp, FFmpeg | PyTorch, YOLOv8 (Ultralytics), OpenCV, FFmpeg |
| **Notifications & Storage** | Nodemailer (Mailtrap / SMTP), Cloudinary / Local `/uploads` | Twilio (SMS), Firebase Cloud Messaging (FCM) |
| **Robotics & Edge** | `DroneDashboard` UI & Telemetry Simulation | MAVSDK, DroneKit, PX4 / ArduPilot, Paho-MQTT |

---

## Repository Structure

```text
ResQ-AI/
├── docs/                          # AI deployment & testing documentation
│   ├── AI_DEPLOYMENT.md
│   └── AI_TESTING.md
├── public/
│   └── models/                    # TensorFlow.js / Teachable Machine model weights
│       ├── flood/
│       ├── fire/
│       ├── wildfire/
│       ├── earthquake/
│       ├── cyclone/
│       └── tsunami/
├── server/                        # Express + Socket.IO + Prisma backend
│   ├── prisma/
│   │   └── schema.prisma          # Database schema (User, Incident, AIAnalysis, RescueMission, etc.)
│   └── src/
│       ├── config/                # Database & Socket.IO configuration
│       ├── controllers/           # REST API route handlers
│       ├── middleware/            # Auth, RBAC, Multer uploads & error handling
│       ├── routes/                # /api/* route definitions
│       ├── services/
│       │   ├── ai/                # Ensemble inference, video frame extraction & severity scoring
│       │   ├── emailService.js    # OTP & SOS email notifications
│       │   ├── geoService.js      # Spatial & distance calculations
│       │   ├── mediaStorageService.js
│       │   └── rescuePlanService.js
│       ├── app.js
│       └── server.js
├── src/                           # Next.js 16 App Router frontend
│   ├── app/                       # Pages: dashboard, analyze, heatmaps, report, track, admin, etc.
│   ├── components/                # Modular UI (ai, analytics, dashboard, incidents, map, sos, pwa)
│   ├── hooks/                     # useWebSocket, useLiveIncidents
│   └── lib/
│       ├── ai/                    # Client-side TF.js predictor & image/video processors
│       ├── api-client.ts
│       ├── authSession.ts
│       └── socket-client.ts
├── next.config.ts                 # PWA config & /api, /uploads, /socket.io proxy rewrites
└── package.json
```

---

## API & Real-Time Endpoints

### REST API (`/api`)
- `GET /api/health` — Backend health check
- `/api/auth` — User registration, login, JWT cookies, OTP verification, password reset
- `/api/incidents` — Disaster reporting, verification, lifecycle updates, and media attachments
- `/api/ai` & `/api/video-analysis` — Multi-model image/video inference, victim detection, and pipeline stage logs
- `/api/rescue` — Rescue team assignment and mission status tracking
- `/api/emergency` — One-tap SOS geolocation alerts and email dispatch
- `/api/alerts` & `/api/reports` — Public alerts, analytics, and incident reports

### WebSocket Events (`/socket.io`)
- `rescuer:location` *(Client → Server)* — Streams live GPS telemetry from `rescuer`/`admin` accounts
- `rescuer:location:update` *(Server → Client)* — Broadcasts responder positions to active command maps
- `incident:created` / `incident:updated` / `incident:deleted` *(Server → Client)* — Real-time incident synchronization

---

## Local Setup

### Prerequisites
- **Node.js** `>= 18.18.0`
- **pnpm** (frontend) and **npm** (backend)
- **PostgreSQL** database

### 1. Clone & Install Dependencies
```bash
git clone [https://github.com/vivek-kr011/ResQ-AI.git](https://github.com/vivek-kr011/ResQ-AI.git)
cd ResQ-AI

# Install frontend dependencies
pnpm install

# Install backend dependencies
cd server && npm install
```

### 2. Configure Environment Variables
Create `.env.local` in the root directory and `.env` inside `server/`:

**Root (`.env.local`)**
```env
BACKEND_INTERNAL_URL=http://localhost:5000
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000
NEXT_PUBLIC_SOCKET_URL=http://localhost:5000
```

**Backend (`server/.env`)**
```env
PORT=5000
NODE_ENV=development
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/resq_ai?schema=public
JWT_SECRET=your_super_secret_jwt_key
CORS_ORIGIN=http://localhost:3000

# SMTP / Email Notifications (defaults to Mailtrap if omitted)
EMAIL_PROVIDER=mailtrap
SMTP_HOST=live.smtp.mailtrap.io
SMTP_PORT=587
SMTP_USER=your_smtp_user
SMTP_PASS=your_smtp_password

# Optional: Cloudinary (falls back to local server/uploads if unset)
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

# Optional: AI Pipeline Configuration
DISASTER_MODELS_ROOT=../public/models
AI_MODEL_INPUT_SIZE=224
AI_MODEL_PARALLELISM=3
AI_VIDEO_FRAME_EVERY_SEC=2
AI_VIDEO_MAX_FRAMES=12
```

### 3. Run Database Migrations
```bash
cd server
npx prisma generate
npx prisma migrate dev
```

### 4. Start Development Servers
```bash
# Terminal 1 — Backend API & Socket.IO server (http://localhost:5000)
cd server && npm run dev

# Terminal 2 — Next.js frontend (http://localhost:3000)
pnpm dev
```

`next.config.ts` automatically proxies `/api/*`, `/uploads/*`, and `/socket.io/*` to `BACKEND_INTERNAL_URL`.

---

## Deployment

### Vercel (Frontend) + Render / Railway (Backend)
1. **Backend (`server/`):** Deploy as a Node web service with `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN=https://<your-frontend-domain>`, and SMTP variables set. Run `npx prisma migrate deploy` during build/release.
2. **Frontend (root):** Deploy on Vercel with:
   - `BACKEND_INTERNAL_URL=https://<your-backend-domain>`
   - `NEXT_PUBLIC_API_BASE_URL=https://<your-backend-domain>`
   - `NEXT_PUBLIC_SOCKET_URL=https://<your-backend-domain>`

For model weight placement, ensemble calibration, and AI verification steps, refer to [docs/AI_DEPLOYMENT.md](docs/AI_DEPLOYMENT.md) and [docs/AI_TESTING.md](docs/AI_TESTING.md).

---

## Team & Hackathon Background

Built for a hackathon (May 2026) by **Team Algo Master** (Team Lead: **Vivek Kumar**). Initial disaster image classifiers were trained via Google Teachable Machine and integrated into a custom TensorFlow.js ensemble pipeline, with a full autonomous drone and microservices blueprint designed for scalable disaster response.
````[cite: 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]
