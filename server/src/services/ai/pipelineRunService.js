import { prisma } from "../../models/prismaClient.js";

/**
 * @param {Object} input
 * @param {string} input.incidentId
 * @param {string|null} input.mediaId
 * @param {string} [input.stage] Prisma PipelineRunStage value
 * @param {Record<string, unknown>} [input.metadataJson]
 */
export async function createPipelineRun({ incidentId, mediaId, stage = "queued", metadataJson }) {
  return prisma.pipelineRun.create({
    data: {
      incidentId,
      mediaId: mediaId || null,
      stage,
      status: "running",
      metadataJson: metadataJson || undefined,
    },
  });
}

/**
 * @param {string} id
 * @param {string} stage
 * @param {Record<string, unknown>} [metadataPatch]
 */
export async function updatePipelineStage(id, stage, metadataPatch) {
  const existing = await prisma.pipelineRun.findUnique({ where: { id } });
  const merged =
    metadataPatch && existing?.metadataJson
      ? { ...(existing.metadataJson), ...metadataPatch }
      : metadataPatch || existing?.metadataJson;

  return prisma.pipelineRun.update({
    where: { id },
    data: {
      stage,
      ...(merged !== undefined ? { metadataJson: merged } : {}),
    },
  });
}

export async function completePipelineRun(id, metadataJson) {
  return prisma.pipelineRun.update({
    where: { id },
    data: {
      stage: "completed",
      status: "completed",
      completedAt: new Date(),
      ...(metadataJson ? { metadataJson } : {}),
    },
  });
}

export async function failPipelineRun(id, errorMessage) {
  return prisma.pipelineRun.update({
    where: { id },
    data: {
      stage: "failed",
      status: "failed",
      errorMessage: errorMessage?.slice?.(0, 4000) || String(errorMessage),
      completedAt: new Date(),
    },
  });
}
