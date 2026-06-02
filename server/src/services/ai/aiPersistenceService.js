import { prisma } from "../../models/prismaClient.js";

function providerFromSource(source) {
  if (!source) return "resq-ai";
  if (String(source).includes("tfjs")) return "tfjs";
  if (String(source).includes("fallback")) return "fallback";
  return "resq-ai";
}

function normalizeIncidentSeverity(severity) {
  if (severity === "critical" || severity === "high" || severity === "medium" || severity === "low") {
    return severity;
  }
  return null;
}

function toPredictionTasks(intel) {
  const disaster = intel.breakdown?.disaster ?? {};
  const severity = intel.breakdown?.severity ?? {};
  const victims = intel.breakdown?.victims ?? {};
  const infrastructure = intel.breakdown?.infrastructure ?? {};
  const risk = intel.breakdown?.risk ?? {};

  const disasterProvider = providerFromSource(disaster.source);
  const modelVer = disaster.modelVersion || "tm-multi-v1";

  return {
    disaster: {
      task: "disaster_type",
      modelKey: `tm:${modelVer}`,
      provider: disasterProvider,
      resultJson: disaster,
      confidence: disaster.confidence ?? null,
      modelVersion: disaster.modelVersion ?? null,
      source: disaster.source ?? null,
    },
    severity: {
      task: "severity",
      modelKey: `severity:${modelVer}`,
      provider: "resq-ai",
      resultJson: severity,
      confidence: severity.confidence ?? null,
      severityScore: severity.severityScore ?? null,
      modelVersion: modelVer,
      source: "rules_engine",
    },
    victims: {
      task: "victim_detection",
      modelKey: `victim:heuristic:v1`,
      provider: "resq-ai",
      resultJson: victims,
      confidence: victims.confidence ?? null,
      modelVersion: null,
      source: "heuristic",
    },
    infrastructure: {
      task: "infrastructure_damage",
      modelKey: `infra:heuristic:v1`,
      provider: "resq-ai",
      resultJson: infrastructure,
      confidence: infrastructure.confidence ?? null,
      modelVersion: null,
      source: "heuristic",
    },
    risk: {
      task: "risk_assessment",
      modelKey: `risk:heuristic:v1`,
      provider: "resq-ai",
      resultJson: risk,
      confidence: risk.confidence ?? null,
      modelVersion: null,
      source: "heuristic",
    },
  };
}

/**
 * Persist aggregated intelligence + per-task predictions + victim record.
 *
 * @param {Object} input
 * @param {string} input.incidentId
 * @param {string|null} input.mediaId
 * @param {import("./types.js").AggregatedIntelligence} input.intelligence
 */
export async function persistIntelligence({ incidentId, mediaId, intelligence }) {
  const tasks = toPredictionTasks(intelligence);

  await prisma.disasterPrediction.createMany({
    data: [
      {
        incidentId,
        inputMediaId: mediaId,
        task: tasks.disaster.task,
        modelKey: tasks.disaster.modelKey,
        provider: tasks.disaster.provider,
        resultJson: tasks.disaster.resultJson,
        confidence: tasks.disaster.confidence,
        modelVersion: tasks.disaster.modelVersion,
        source: tasks.disaster.source,
      },
      {
        incidentId,
        inputMediaId: mediaId,
        task: tasks.severity.task,
        modelKey: tasks.severity.modelKey,
        provider: tasks.severity.provider,
        resultJson: tasks.severity.resultJson,
        confidence: tasks.severity.confidence,
        severityScore: tasks.severity.severityScore,
        modelVersion: tasks.severity.modelVersion,
        source: tasks.severity.source,
      },
      {
        incidentId,
        inputMediaId: mediaId,
        task: tasks.victims.task,
        modelKey: tasks.victims.modelKey,
        provider: tasks.victims.provider,
        resultJson: tasks.victims.resultJson,
        confidence: tasks.victims.confidence,
        modelVersion: tasks.victims.modelVersion,
        source: tasks.victims.source,
      },
      {
        incidentId,
        inputMediaId: mediaId,
        task: tasks.infrastructure.task,
        modelKey: tasks.infrastructure.modelKey,
        provider: tasks.infrastructure.provider,
        resultJson: tasks.infrastructure.resultJson,
        confidence: tasks.infrastructure.confidence,
        modelVersion: tasks.infrastructure.modelVersion,
        source: tasks.infrastructure.source,
      },
      {
        incidentId,
        inputMediaId: mediaId,
        task: tasks.risk.task,
        modelKey: tasks.risk.modelKey,
        provider: tasks.risk.provider,
        resultJson: tasks.risk.resultJson,
        confidence: tasks.risk.confidence,
        modelVersion: tasks.risk.modelVersion,
        source: tasks.risk.source,
      },
    ],
  });

  const victims = intelligence.breakdown?.victims;
  if (victims) {
    await prisma.victimDetection.create({
      data: {
        incidentId,
        inputMediaId: mediaId,
        victimsDetected: !!victims.victimsDetected,
        victimCount: victims.victimCount ?? null,
        injuredCount: victims.injuredCount ?? null,
        trappedCount: victims.trappedCount ?? null,
        crowdDetected: victims.crowdDetected ?? null,
        confidence: victims.confidence ?? null,
        boxesJson: victims.boxes?.length ? victims.boxes : undefined,
      },
    });
  }

  const disasterSrc = intelligence.breakdown?.disaster?.source;
  const analysisProvider = providerFromSource(disasterSrc);
  const incidentSeverity = normalizeIncidentSeverity(intelligence.severity);

  if (incidentSeverity) {
    await prisma.incident.update({
      where: { id: incidentId },
      data: { severity: incidentSeverity },
    });
  }

  const analysis = await prisma.aIAnalysis.create({
    data: {
      kind: "multi_model_intelligence",
      provider: analysisProvider,
      inputRef: mediaId || null,
      outputJson: {
        disasterType: intelligence.disasterType,
        severity: intelligence.severity,
        confidence: intelligence.confidence,
        victimsDetected: intelligence.victimsDetected,
        riskLevel: intelligence.riskLevel,
        recommendedAction: intelligence.recommendedAction,
        priorityScore: intelligence.priorityScore,
        reviewRequired:
          intelligence.breakdown?.disaster?.reviewRequired === true ||
          intelligence.breakdown?.severity?.manualReviewRequired === true,
        breakdown: intelligence.breakdown,
        rankedTopK: intelligence.breakdown?.disaster?.rankedTopK,
      },
      confidence: intelligence.confidence ?? null,
      incidentId,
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

  return { analysis };
}
