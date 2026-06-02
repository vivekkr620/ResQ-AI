# AI Disaster Intelligence — Testing

## 1. Database

Apply migrations so `PipelineRun` and prediction metadata columns exist:

```bash
cd server
npx prisma migrate dev
```

## 2. Without model files (fallback mode)

1. Start server and Next dev servers.
2. Log in, open `/report`.
3. Attach a JPEG/PNG, set GPS, submit.
4. Observe:
   - Socket stages: `queued` → `processing_media` → … → `completed`
   - `AIAnalysisPanel` shows ranked predictions (hash-based fallback).
   - Dashboard `/dashboard` shows **Recent AI disaster classifications** after refresh (or revisit page).

## 3. With Teachable Machine exports

1. Copy `model.json`, `metadata.json`, and weights into `public/models/<disaster>/`.
2. Restart the server (model cache is in-process).
3. Submit again; logs should show `[mail]` / TF load messages. Rankings should reflect real softmax outputs.

## 4. Video pipeline

1. Submit a short MP4 from `/report`.
2. Confirm pipeline completes and `video_frame_summary` row exists (optional: Prisma Studio).

## 5. API: AI feed

```http
GET /api/reports/ai-feed
Authorization: Bearer <token>
```

Expect `{ success: true, data: [...] }` with latest `multi_model_intelligence` analyses.

## 6. Security checks

- Attempt upload with disallowed MIME → expect 400 / multer error.
- Attempt `POST /api/video-analysis/run` with a non-allowlisted `mediaUrl` → 400.
