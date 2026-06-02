import { prisma } from "../models/prismaClient.js";
import { normalizeUploadedFile } from "../middleware/uploadMiddleware.js";
import { runMultiModelPipeline } from "../services/ai/multiModelPipeline.js";
import { analyzeVideo } from "../services/ai/videoAnalysisOrchestrator.js";
import { persistIntelligence } from "../services/ai/aiPersistenceService.js";
import { storeFrameImage } from "../services/mediaStorageService.js";
import { sendEmail } from "../services/notificationService.js";
import {
  createPipelineRun,
  updatePipelineStage,
  completePipelineRun,
  failPipelineRun,
} from "../services/ai/pipelineRunService.js";
import { incidentDetailInclude, incidentListInclude, serializeIncident } from "../utils/incidentView.js";

function normalizeNumber(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function isVideoMime(mime) {
  return !!mime && String(mime).startsWith("video/");
}

async function hydrateIncident(incidentId, include = incidentDetailInclude) {
  const incident = await prisma.incident.findUnique({
    where: { id: incidentId },
    include,
  });

  return serializeIncident(incident);
}

async function createIncidentAlert({ incidentId, title, message, severity, latitude, longitude, payloadJson }) {
  return prisma.emergencyAlert.create({
    data: {
      incidentId,
      title,
      message,
      severity: severity || null,
      latitude: latitude ?? null,
      longitude: longitude ?? null,
      mapsLink:
        latitude != null && longitude != null
          ? `https://www.google.com/maps?q=${latitude},${longitude}`
          : null,
      payloadJson: payloadJson || null,
    },
  });
}

export async function createReport(req, res, next) {
  try {
    const {
      title,
      description,
      latitude,
      longitude,
      address,
      clientRef,
      lastClientAt,
    } = req.body || {};

    const lat = normalizeNumber(latitude);
    const lng = normalizeNumber(longitude);
    if (lat == null || lng == null) {
      res.status(400);
      throw new Error("latitude and longitude are required");
    }

    if (!title || String(title).trim().length < 3) {
      res.status(400);
      throw new Error("title is required");
    }

    const incident = await prisma.incident.create({
      data: {
        title: String(title).trim(),
        description: description ? String(description) : null,
        latitude: lat,
        longitude: lng,
        address: address ? String(address) : null,
        reporterId: req.user.id,
        clientRef: clientRef || null,
        lastClientAt: lastClientAt ? new Date(lastClientAt) : null,
      },
    });

    const uploaded = normalizeUploadedFile(req.file);
    let mediaRecord = null;

    if (uploaded?.url) {
      const mime = uploaded.mimeType || null;
      const mediaType = isVideoMime(mime) ? "video" : "image";

      mediaRecord = await prisma.uploadedMedia.create({
        data: {
          incidentId: incident.id,
          type: mediaType,
          url: uploaded.url,
          publicId: uploaded.publicId || null,
          mimeType: mime,
        },
      });

      // Keep existing UI working by also writing to IncidentImage when it's an image.
      if (mediaType === "image") {
        await prisma.incidentImage.create({
          data: {
            incidentId: incident.id,
            url: uploaded.url,
            publicId: uploaded.publicId || null,
            mimeType: mime,
          },
        });
      }
    }

    const full = await prisma.incident.findUnique({
      where: { id: incident.id },
      include: incidentListInclude,
    });
    const serializedIncident = serializeIncident(full);

    req.io?.emit("incident:created", serializedIncident);

    const intakeAlert = await createIncidentAlert({
      incidentId: incident.id,
      title: `New incident reported: ${incident.title}`,
      message:
        incident.description ||
        `Fresh field report received at ${incident.address || `${lat.toFixed(4)}, ${lng.toFixed(4)}`}.`,
      severity: incident.severity,
      latitude: lat,
      longitude: lng,
      payloadJson: { source: "report_intake" },
    });
    req.io?.emit("alert:emergency", intakeAlert);

    if (process.env.ADMIN_EMAIL || process.env.ALERT_EMAIL_TO) {
      setImmediate(() => {
        sendEmail({
          to: process.env.ADMIN_EMAIL || process.env.ALERT_EMAIL_TO,
          subject: `New incident reported: ${incident.title}`,
          text: `Incident ${incident.id}\n${incident.title}\n${incident.address || `${lat}, ${lng}`}`,
          html: `
            <h2>New Incident Reported</h2>
            <p><strong>ID:</strong> ${incident.id}</p>
            <p><strong>Title:</strong> ${incident.title}</p>
            <p><strong>Location:</strong> ${incident.address || `${lat}, ${lng}`}</p>
            <p><strong>Description:</strong> ${incident.description || "No description provided"}</p>
          `,
        }).catch((err) =>
          console.error("Admin incident email failed:", err.message),
        );
      });
    }

    // Send incident confirmation email to reporter
    setImmediate(() => {
      sendEmail({
        to: req.user.email,
        subject: `Incident Report Received - #${incident.id.substring(0, 8)}`,
        html: `
          <h2>Your Incident Report Has Been Received</h2>
          <p>Thank you for reporting this incident. Our team is processing your report.</p>
          <p><strong>Incident ID:</strong> ${incident.id}</p>
          <p><strong>Title:</strong> ${incident.title}</p>
          <p><strong>Location:</strong> ${incident.address || `Lat: ${lat}, Lng: ${lng}`}</p>
          <p><strong>Description:</strong> ${incident.description || "No description provided"}</p>
          <p>You will receive updates as emergency responders are dispatched and the situation develops.</p>
          <p>Best regards,<br>ResQ-AI Command Center</p>
        `,
      }).catch((err) =>
        console.error("Incident confirmation email failed:", err.message),
      );
    });

    // Respond immediately; analysis runs async.
    res.status(201).json({
      success: true,
      data: {
        incident: serializedIncident,
        media: mediaRecord,
        analysisStatus: uploaded?.url ? "queued" : "skipped",
      },
    });

    if (!uploaded?.url || !mediaRecord) return;

    setImmediate(async () => {
      let pipelineRun = null;
      const emitPipeline = async (payload) => {
        req.io?.emit("ai:pipeline:status", {
          incidentId: incident.id,
          pipelineRunId: pipelineRun?.id,
          ...payload,
        });
      };

      try {
        pipelineRun = await createPipelineRun({
          incidentId: incident.id,
          mediaId: mediaRecord.id,
          metadataJson: { mediaType: mediaRecord.type },
        });

        await emitPipeline({ stage: "queued", status: "running" });
        await updatePipelineStage(pipelineRun.id, "processing_media", {
          startedAt: new Date().toISOString(),
        });
        await emitPipeline({ stage: "processing_media", status: "running" });

        if (mediaRecord.type === "video") {
          await updatePipelineStage(pipelineRun.id, "running_models", {});
          await emitPipeline({ stage: "running_models", status: "running" });

          const result = await analyzeVideo({
            incidentId: incident.id,
            videoUrlOrPath: uploaded.url,
            latitude: lat,
            longitude: lng,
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
              incidentId: incident.id,
              mediaId: mediaRecord.id,
              intelligence: result.best.intelligence,
            });
            const updatedIncident = await hydrateIncident(incident.id);
            req.io?.emit("incident:updated", updatedIncident);
            req.io?.emit("ai:analysis:created", analysis);
            req.io?.emit("ai:prediction:updated", {
              incidentId: incident.id,
              pipelineRunId: pipelineRun.id,
              analysisId: analysis.id,
              intelligence: result.best.intelligence,
            });

            await prisma.aIAnalysis.create({
              data: {
                kind: "video_frame_summary",
                provider: "resq-ai",
                inputRef: mediaRecord.id,
                outputJson: {
                  bestFrame: {
                    frameIndex: result.best.frameIndex,
                    frameTimestampMs: result.best.frameTimestampMs,
                    frameUrl: result.best.frameUrl,
                    intelligence: result.best.intelligence,
                  },
                  framesAnalyzed: result.perFrame.length,
                  perFrameConfidence: result.perFrame.map((f) => ({
                    frameIndex: f.frameIndex,
                    confidence: f.intelligence?.confidence,
                    disasterType: f.intelligence?.disasterType,
                  })),
                },
                confidence: result.best.intelligence.confidence ?? null,
                incidentId: incident.id,
              },
            });

            const pri = result.best.intelligence.priorityScore ?? 0;
            if (pri >= 80) {
              const alert = await createIncidentAlert({
                incidentId: incident.id,
                title: `High priority incident: ${result.best.intelligence.disasterType}`,
                message: result.best.intelligence.recommendedAction,
                severity: result.best.intelligence.severity,
                latitude: lat,
                longitude: lng,
                payloadJson: {
                  ...result.best.intelligence,
                  priorityScore: pri,
                },
              });
              req.io?.emit("alert:emergency", alert);
            }
          }

          req.io?.emit("ai:incident:ready", {
            incidentId: incident.id,
            pipelineRunId: pipelineRun.id,
          });
          if (pipelineRun?.id) {
            await completePipelineRun(pipelineRun.id, {
              mediaType: "video",
              framesAnalyzed: result.perFrame.length,
            });
          }
        } else {
          await updatePipelineStage(pipelineRun.id, "running_models", {});
          await emitPipeline({ stage: "running_models", status: "running" });

          const intelligence = await runMultiModelPipeline({
            incidentId: incident.id,
            mediaUrl: uploaded.url,
            mediaType: "image",
            latitude: lat,
            longitude: lng,
          });

          await updatePipelineStage(pipelineRun.id, "analyzing_severity", {});
          await emitPipeline({ stage: "analyzing_severity", status: "running" });

          await updatePipelineStage(pipelineRun.id, "generating_recommendations", {});
          await emitPipeline({ stage: "generating_recommendations", status: "running" });

          const { analysis } = await persistIntelligence({
            incidentId: incident.id,
            mediaId: mediaRecord.id,
            intelligence,
          });
          const updatedIncident = await hydrateIncident(incident.id);
          req.io?.emit("incident:updated", updatedIncident);
          req.io?.emit("ai:analysis:created", analysis);
          req.io?.emit("ai:prediction:updated", {
            incidentId: incident.id,
            pipelineRunId: pipelineRun.id,
            analysisId: analysis.id,
            intelligence,
          });

          const pri = intelligence.priorityScore ?? 0;
          if (pri >= 80) {
            const alert = await createIncidentAlert({
              incidentId: incident.id,
              title: `High priority incident: ${intelligence.disasterType}`,
              message: intelligence.recommendedAction,
              severity: intelligence.severity,
              latitude: lat,
              longitude: lng,
              payloadJson: {
                ...intelligence,
                priorityScore: pri,
              },
            });
            req.io?.emit("alert:emergency", alert);
          }

          req.io?.emit("ai:incident:ready", {
            incidentId: incident.id,
            pipelineRunId: pipelineRun.id,
          });
          if (pipelineRun?.id) {
            await completePipelineRun(pipelineRun.id, { mediaType: "image" });
          }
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

export async function getRecentAiIntelligence(req, res, next) {
  try {
    const rows = await prisma.aIAnalysis.findMany({
      where: { kind: "multi_model_intelligence" },
      orderBy: { createdAt: "desc" },
      take: 15,
      include: {
        incident: {
          select: {
            id: true,
            title: true,
            latitude: true,
            longitude: true,
            severity: true,
            status: true,
          },
        },
      },
    });
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
}

export async function getEmergencyAlerts(req, res, next) {
  try {
    const alerts = await prisma.emergencyAlert.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    res.json({ success: true, data: alerts });
  } catch (err) {
    next(err);
  }
}
