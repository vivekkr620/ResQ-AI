import { prisma } from "../models/prismaClient.js";
import { analyzeDisasterImage, generateRescuePlan } from "../services/aiService.js";

export async function analyze(req, res, next) {
  try {
    const { incidentId, imageUrl } = req.body;

    const incident = incidentId
      ? await prisma.incident.findUnique({ where: { id: incidentId }, include: { images: true } })
      : null;

    const resolvedImageUrl =
      imageUrl || incident?.images?.[0]?.url || null;

    if (!resolvedImageUrl) {
      res.status(400);
      throw new Error("imageUrl or incidentId with an image is required");
    }

    const result = await analyzeDisasterImage({ imageUrl: resolvedImageUrl, incident });

    const analysis = await prisma.aIAnalysis.create({
      data: {
        kind: "image_analysis",
        provider: result.provider || null,
        inputRef: resolvedImageUrl,
        outputJson: result.output,
        confidence: result.confidence ?? null,
        incidentId: incident?.id || null,
      },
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

    req.io?.emit("ai:analysis:created", analysis);
    res.json({ success: true, data: analysis });
  } catch (err) {
    next(err);
  }
}

export async function generatePlan(req, res, next) {
  try {
    const { incidentId, resources } = req.body;
    if (!incidentId) {
      res.status(400);
      throw new Error("incidentId is required");
    }

    const incident = await prisma.incident.findUnique({
      where: { id: incidentId },
      include: { images: true },
    });
    if (!incident) {
      res.status(404);
      throw new Error("Incident not found");
    }

    const result = await generateRescuePlan({ incident, resources });

    const plan = await prisma.aIAnalysis.create({
      data: {
        kind: "rescue_plan",
        provider: result.provider || null,
        inputRef: incidentId,
        outputJson: result.output,
        confidence: result.confidence ?? null,
        incidentId,
      },
    });

    req.io?.emit("ai:plan:created", plan);
    res.json({ success: true, data: plan });
  } catch (err) {
    next(err);
  }
}
