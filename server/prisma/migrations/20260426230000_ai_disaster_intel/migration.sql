-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('citizen', 'rescuer', 'admin');

-- CreateEnum
CREATE TYPE "IncidentSeverity" AS ENUM ('low', 'medium', 'high', 'critical');

-- CreateEnum
CREATE TYPE "IncidentStatus" AS ENUM ('reported', 'verified', 'in_progress', 'resolved', 'cancelled');

-- CreateEnum
CREATE TYPE "MissionStatus" AS ENUM ('assigned', 'en_route', 'on_site', 'completed', 'cancelled');

-- CreateEnum
CREATE TYPE "AlertType" AS ENUM ('incident', 'weather', 'evacuation', 'general');

-- CreateEnum
CREATE TYPE "MediaType" AS ENUM ('image', 'video', 'frame');

-- CreateEnum
CREATE TYPE "PredictionTask" AS ENUM ('disaster_type', 'severity', 'victim_detection', 'infrastructure_damage', 'risk_assessment');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "passwordHash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'citizen',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Incident" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "severity" "IncidentSeverity" NOT NULL DEFAULT 'medium',
    "status" "IncidentStatus" NOT NULL DEFAULT 'reported',
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "address" TEXT,
    "reporterId" TEXT NOT NULL,
    "clientRef" TEXT,
    "lastClientAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Incident_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IncidentImage" (
    "id" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "publicId" TEXT,
    "mimeType" TEXT,
    "incidentId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "IncidentImage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UploadedMedia" (
    "id" TEXT NOT NULL,
    "type" "MediaType" NOT NULL,
    "url" TEXT NOT NULL,
    "publicId" TEXT,
    "mimeType" TEXT,
    "sizeBytes" INTEGER,
    "width" INTEGER,
    "height" INTEGER,
    "durationMs" INTEGER,
    "parentMediaId" TEXT,
    "frameIndex" INTEGER,
    "frameTimestampMs" INTEGER,
    "incidentId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UploadedMedia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RescueTeam" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RescueTeam_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RescueTeamMember" (
    "id" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "isLead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RescueTeamMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Alert" (
    "id" TEXT NOT NULL,
    "type" "AlertType" NOT NULL DEFAULT 'incident',
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "incidentId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Alert_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EmergencyAlert" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "severity" "IncidentSeverity",
    "priorityScore" INTEGER,
    "payloadJson" JSONB,
    "incidentId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EmergencyAlert_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RescueMission" (
    "id" TEXT NOT NULL,
    "status" "MissionStatus" NOT NULL DEFAULT 'assigned',
    "notes" TEXT,
    "incidentId" TEXT NOT NULL,
    "teamId" TEXT,
    "assigneeId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RescueMission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AIAnalysis" (
    "id" TEXT NOT NULL,
    "provider" TEXT,
    "kind" TEXT NOT NULL,
    "inputRef" TEXT,
    "outputJson" JSONB NOT NULL,
    "confidence" DOUBLE PRECISION,
    "incidentId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AIAnalysis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DisasterPrediction" (
    "id" TEXT NOT NULL,
    "task" "PredictionTask" NOT NULL,
    "modelKey" TEXT NOT NULL,
    "provider" TEXT,
    "inputMediaId" TEXT,
    "resultJson" JSONB NOT NULL,
    "confidence" DOUBLE PRECISION,
    "severityScore" INTEGER,
    "incidentId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DisasterPrediction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VictimDetection" (
    "id" TEXT NOT NULL,
    "victimsDetected" BOOLEAN NOT NULL DEFAULT false,
    "victimCount" INTEGER,
    "injuredCount" INTEGER,
    "trappedCount" INTEGER,
    "crowdDetected" BOOLEAN,
    "confidence" DOUBLE PRECISION,
    "boxesJson" JSONB,
    "incidentId" TEXT NOT NULL,
    "inputMediaId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VictimDetection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RescuerLocation" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "heading" DOUBLE PRECISION,
    "speed" DOUBLE PRECISION,
    "accuracy" DOUBLE PRECISION,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RescuerLocation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Incident_clientRef_key" ON "Incident"("clientRef");

-- CreateIndex
CREATE INDEX "Incident_severity_status_idx" ON "Incident"("severity", "status");

-- CreateIndex
CREATE INDEX "Incident_latitude_longitude_idx" ON "Incident"("latitude", "longitude");

-- CreateIndex
CREATE INDEX "UploadedMedia_incidentId_type_idx" ON "UploadedMedia"("incidentId", "type");

-- CreateIndex
CREATE INDEX "UploadedMedia_parentMediaId_idx" ON "UploadedMedia"("parentMediaId");

-- CreateIndex
CREATE INDEX "RescueTeamMember_userId_idx" ON "RescueTeamMember"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "RescueTeamMember_teamId_userId_key" ON "RescueTeamMember"("teamId", "userId");

-- CreateIndex
CREATE INDEX "EmergencyAlert_incidentId_idx" ON "EmergencyAlert"("incidentId");

-- CreateIndex
CREATE INDEX "EmergencyAlert_createdAt_idx" ON "EmergencyAlert"("createdAt");

-- CreateIndex
CREATE INDEX "RescueMission_status_idx" ON "RescueMission"("status");

-- CreateIndex
CREATE INDEX "RescueMission_incidentId_idx" ON "RescueMission"("incidentId");

-- CreateIndex
CREATE INDEX "AIAnalysis_kind_idx" ON "AIAnalysis"("kind");

-- CreateIndex
CREATE INDEX "AIAnalysis_incidentId_idx" ON "AIAnalysis"("incidentId");

-- CreateIndex
CREATE INDEX "DisasterPrediction_incidentId_task_idx" ON "DisasterPrediction"("incidentId", "task");

-- CreateIndex
CREATE INDEX "DisasterPrediction_inputMediaId_idx" ON "DisasterPrediction"("inputMediaId");

-- CreateIndex
CREATE INDEX "DisasterPrediction_createdAt_idx" ON "DisasterPrediction"("createdAt");

-- CreateIndex
CREATE INDEX "VictimDetection_incidentId_idx" ON "VictimDetection"("incidentId");

-- CreateIndex
CREATE INDEX "VictimDetection_inputMediaId_idx" ON "VictimDetection"("inputMediaId");

-- CreateIndex
CREATE INDEX "VictimDetection_createdAt_idx" ON "VictimDetection"("createdAt");

-- CreateIndex
CREATE INDEX "RescuerLocation_userId_recordedAt_idx" ON "RescuerLocation"("userId", "recordedAt");

-- CreateIndex
CREATE INDEX "RescuerLocation_latitude_longitude_idx" ON "RescuerLocation"("latitude", "longitude");

-- AddForeignKey
ALTER TABLE "Incident" ADD CONSTRAINT "Incident_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IncidentImage" ADD CONSTRAINT "IncidentImage_incidentId_fkey" FOREIGN KEY ("incidentId") REFERENCES "Incident"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UploadedMedia" ADD CONSTRAINT "UploadedMedia_parentMediaId_fkey" FOREIGN KEY ("parentMediaId") REFERENCES "UploadedMedia"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UploadedMedia" ADD CONSTRAINT "UploadedMedia_incidentId_fkey" FOREIGN KEY ("incidentId") REFERENCES "Incident"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RescueTeamMember" ADD CONSTRAINT "RescueTeamMember_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "RescueTeam"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RescueTeamMember" ADD CONSTRAINT "RescueTeamMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Alert" ADD CONSTRAINT "Alert_incidentId_fkey" FOREIGN KEY ("incidentId") REFERENCES "Incident"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EmergencyAlert" ADD CONSTRAINT "EmergencyAlert_incidentId_fkey" FOREIGN KEY ("incidentId") REFERENCES "Incident"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RescueMission" ADD CONSTRAINT "RescueMission_incidentId_fkey" FOREIGN KEY ("incidentId") REFERENCES "Incident"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RescueMission" ADD CONSTRAINT "RescueMission_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "RescueTeam"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RescueMission" ADD CONSTRAINT "RescueMission_assigneeId_fkey" FOREIGN KEY ("assigneeId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AIAnalysis" ADD CONSTRAINT "AIAnalysis_incidentId_fkey" FOREIGN KEY ("incidentId") REFERENCES "Incident"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DisasterPrediction" ADD CONSTRAINT "DisasterPrediction_inputMediaId_fkey" FOREIGN KEY ("inputMediaId") REFERENCES "UploadedMedia"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DisasterPrediction" ADD CONSTRAINT "DisasterPrediction_incidentId_fkey" FOREIGN KEY ("incidentId") REFERENCES "Incident"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VictimDetection" ADD CONSTRAINT "VictimDetection_incidentId_fkey" FOREIGN KEY ("incidentId") REFERENCES "Incident"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VictimDetection" ADD CONSTRAINT "VictimDetection_inputMediaId_fkey" FOREIGN KEY ("inputMediaId") REFERENCES "UploadedMedia"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RescuerLocation" ADD CONSTRAINT "RescuerLocation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

