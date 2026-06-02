import { prisma } from "../models/prismaClient.js";
import { analyzeVideo } from "../services/ai/videoAnalysisOrchestrator.js";
import { persistIntelligence } from "../services/ai/aiPersistenceService.js";
import { storeFrameImage } from "../services/mediaStorageService.js";
import { isMediaUrlAllowed } from "../services/ai/imageProcessor.js";
import {
  createPipelineRun,
  updatePipelineStage,
  completePipelineRun,
  failPipelineRun,
} from "../services/ai/pipelineRunService.js";
import { incidentDetailInclude, serializeIncident } from "../utils/incidentView.js";

export async function runVideoAnalysis(req, res, next) {
  try {
    const { incidentId, mediaUrl } = req.body || {};
    if (!incidentId || !mediaUrl) {
      res.status(400);
      throw new Error("incidentId and mediaUrl are required");
    }

    const url = String(mediaUrl);
    if (!isMediaUrlAllowed(url)) {
      res.status(400);
      throw new Error("mediaUrl host is not allowlisted for analysis");
    }

    const incident = await prisma.incident.findUnique({ where: { id: incidentId } });
    if (!incident) {
      res.status(404);
      throw new Error("Incident not found");
    }

    const media = await prisma.uploadedMedia.create({
      data: {
        incidentId,
        type: "video",
        url,
        mimeType: "video/mp4",
      },
    });

    res.json({ success: true, data: { status: "queued", mediaId: media.id } });

    setImmediate(async () => {
      let pipelineRun = null;
      const emitPipeline = async (payload) => {
        req.io?.emit("ai:pipeline:status", {
          incidentId,
          pipelineRunId: pipelineRun?.id,
          ...payload,
        });
      };

      try {
        pipelineRun = await createPipelineRun({
          incidentId,
          mediaId: media.id,
          metadataJson: { mediaType: "video", source: "api/video-analysis" },
        });

        await emitPipeline({ stage: "queued", status: "running" });
        await updatePipelineStage(pipelineRun.id, "processing_media", {});
        await emitPipeline({ stage: "processing_media", status: "running" });

        await updatePipelineStage(pipelineRun.id, "running_models", {});
        await emitPipeline({ stage: "running_models", status: "running" });

        const result = await analyzeVideo({
          incidentId,
          videoUrlOrPath: url,
          latitude: incident.latitude,
          longitude: incident.longitude,
          storeFrame: async (framePath) => storeFrameImage(framePath),
        });

        await updatePipelineStage(pipelineRun.id, "analyzing_severity", {
          framesAnalyzed: result.perFrame.length,
        });
        await emitPipeline({ stage: "analyzing_severity", status: "running" });

        if (result.best) {
          await updatePipelineStage(pipelineRun.id, "generating_recommendations", {});
          await emitPipeline({ stage: "generating_recommendations", status: "running" });

          const { analysis } = await persistIntelligence({
            incidentId,
            mediaId: media.id,
            intelligence: result.best.intelligence,
          });
          const updatedIncident = await prisma.incident.findUnique({
            where: { id: incidentId },
            include: incidentDetailInclude,
          });
          req.io?.emit("incident:updated", serializeIncident(updatedIncident));
          req.io?.emit("ai:analysis:created", analysis);
          req.io?.emit("ai:prediction:updated", {
            incidentId,
            pipelineRunId: pipelineRun.id,
            analysisId: analysis.id,
            intelligence: result.best.intelligence,
          });
        }

        req.io?.emit("ai:incident:ready", { incidentId, pipelineRunId: pipelineRun?.id });
        if (pipelineRun?.id) {
          await completePipelineRun(pipelineRun.id, {
            framesAnalyzed: result.perFrame.length,
          });
        }
        await emitPipeline({ stage: "completed", status: "completed" });
      } catch (err) {
        if (pipelineRun?.id) {
          await failPipelineRun(pipelineRun.id, err?.message || String(err));
        }
        await emitPipeline({
          stage: "failed",
          status: "failed",
          error: err?.message || String(err),
        });
      }
    });
  } catch (err) {
    next(err);
  }
}
