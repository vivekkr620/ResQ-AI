-- CreateEnum
CREATE TYPE "PipelineRunStage" AS ENUM ('queued', 'processing_media', 'running_models', 'analyzing_severity', 'generating_recommendations', 'completed', 'failed');

-- AlterTable
ALTER TABLE "DisasterPrediction" ADD COLUMN IF NOT EXISTS "modelVersion" TEXT;
ALTER TABLE "DisasterPrediction" ADD COLUMN IF NOT EXISTS "source" TEXT;

-- CreateTable
CREATE TABLE "PipelineRun" (
    "id" TEXT NOT NULL,
    "incidentId" TEXT NOT NULL,
    "mediaId" TEXT,
    "stage" "PipelineRunStage" NOT NULL DEFAULT 'queued',
    "status" TEXT NOT NULL DEFAULT 'running',
    "errorMessage" TEXT,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "metadataJson" JSONB,

    CONSTRAINT "PipelineRun_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PipelineRun_incidentId_startedAt_idx" ON "PipelineRun"("incidentId", "startedAt");
CREATE INDEX "PipelineRun_mediaId_idx" ON "PipelineRun"("mediaId");

-- AddForeignKey
ALTER TABLE "PipelineRun" ADD CONSTRAINT "PipelineRun_incidentId_fkey" FOREIGN KEY ("incidentId") REFERENCES "Incident"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PipelineRun" ADD CONSTRAINT "PipelineRun_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "UploadedMedia"("id") ON DELETE SET NULL ON UPDATE CASCADE;
