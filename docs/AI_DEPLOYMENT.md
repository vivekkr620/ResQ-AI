# AI Disaster Intelligence — Deployment

## Requirements

- Node.js 18+
- PostgreSQL (e.g. Neon) with Prisma migrations applied
- Optional: FFmpeg (bundled via `ffmpeg-static` on the server) for video frame extraction

## Environment variables

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `DISASTER_MODELS_ROOT` | Optional absolute path to model folders (default: `<repo>/public/models`) |
| `PUBLIC_ROOT` | Optional absolute path to `public/` for static assets |
| `AI_MODEL_INPUT_SIZE` | Override input square size (default from `metadata.json` or 224) |
| `AI_MODEL_PARALLELISM` | Max parallel TF models per request (default 2, max 4) |
| `AI_VIDEO_FRAME_EVERY_SEC` | Seconds between extracted frames (default 2) |
| `AI_VIDEO_MAX_FRAMES` | Cap on frames per video (default 24, max 60) |
| `AI_VIDEO_FRAME_CONCURRENCY` | Parallel frame analyses (default 2, max 3) |
| `AI_ENSEMBLE_WEIGHTS` | Optional JSON per-class weights, e.g. `{"tsunami":1.05}` |
| `AI_MEDIA_FETCH_ALLOWED_HOSTS` | Comma-separated hostnames allowed for remote media fetch (SSRF guard) |
| `BACKEND_INTERNAL_URL` | Next.js rewrite target (default `http://localhost:5000`) |

## Deploy steps

1. **Install server dependencies** (from `server/`):

   ```bash
   npm install
   ```

2. **Apply database migrations**:

   ```bash
   npx prisma migrate deploy
   npx prisma generate
   ```

   On Windows, stop other processes using the Prisma query engine if `prisma generate` hits `EPERM` during rename.

3. **Add model artifacts** under `public/models/{flood,fire,wildfire,earthquake,cyclone,tsunami}/` as exported from Teachable Machine.

4. **Start API** (`server/`):

   ```bash
   npm run start
   ```

5. **Start Next.js** (repo root):

   ```bash
   pnpm build && pnpm start
   ```

## Production notes

- Configure `AI_MEDIA_FETCH_ALLOWED_HOSTS` to include your Cloudinary delivery hostname and app origin.
- Tune rate limits on `/api/reports` and `/api/video-analysis/run` as needed.
- For GPU or ONNX/TensorRT, keep the same HTTP contracts and swap implementations under `server/src/services/ai/`.
