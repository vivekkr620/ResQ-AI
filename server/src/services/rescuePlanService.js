import { generateRescuePlan } from "./aiService.js";

export async function buildRescuePlan({ incident, teams }) {
  const resources = (teams || []).map((t) => ({
    teamId: t.id,
    name: t.name,
    active: t.active,
    memberCount: t.members?.length ?? undefined,
  }));

  return generateRescuePlan({ incident, resources });
}

