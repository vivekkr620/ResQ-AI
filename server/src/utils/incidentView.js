const INCIDENT_INTELLIGENCE_KIND = "multi_model_intelligence";

export const incidentListInclude = {
  images: true,
  media: true,
  reporter: {
    select: { id: true, name: true, email: true, role: true },
  },
  analyses: {
    where: { kind: INCIDENT_INTELLIGENCE_KIND },
    orderBy: { createdAt: "desc" },
    take: 1,
  },
  missions: {
    orderBy: { createdAt: "desc" },
    take: 5,
    include: {
      team: true,
      assignee: { select: { id: true, name: true, email: true, role: true } },
    },
  },
};

export const incidentDetailInclude = {
  images: true,
  media: true,
  reporter: {
    select: { id: true, name: true, email: true, role: true },
  },
  analyses: {
    orderBy: { createdAt: "desc" },
    take: 20,
  },
  missions: {
    orderBy: { createdAt: "desc" },
    take: 20,
    include: {
      team: true,
      assignee: { select: { id: true, name: true, email: true, role: true } },
    },
  },
};

function normalizeText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function formatStatusLabel(status) {
  switch (status) {
    case "reported":
      return "Pending";
    case "verified":
      return "Accepted";
    case "in_progress":
      return "In Progress";
    case "resolved":
      return "Resolved";
    case "cancelled":
      return "Rejected";
    default:
      return normalizeText(status)
        .replace(/_/g, " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
  }
}

function formatSeverityLabel(severity, fallback) {
  if (typeof fallback === "string" && fallback.trim()) {
    return fallback;
  }

  switch (severity) {
    case "critical":
      return "Critical";
    case "high":
      return "High";
    case "medium":
      return "Medium";
    case "low":
      return "Low";
    default:
      return "Unknown";
  }
}

function uniqueUrls(values) {
  return [...new Set(values.filter((value) => typeof value === "string" && value.trim()))];
}

export function serializeIncident(incident) {
  if (!incident) return null;

  const intelligenceAnalysis =
    incident.analyses?.find((entry) => entry.kind === INCIDENT_INTELLIGENCE_KIND) ||
    incident.analyses?.[0] ||
    null;
  const output =
    intelligenceAnalysis &&
    intelligenceAnalysis.outputJson &&
    typeof intelligenceAnalysis.outputJson === "object"
      ? intelligenceAnalysis.outputJson
      : null;

  const severityBreakdown =
    output?.breakdown &&
    typeof output.breakdown === "object" &&
    output.breakdown.severity &&
    typeof output.breakdown.severity === "object"
      ? output.breakdown.severity
      : null;

  const recommendationBreakdown =
    output?.breakdown &&
    typeof output.breakdown === "object" &&
    output.breakdown.recommendation &&
    typeof output.breakdown.recommendation === "object"
      ? output.breakdown.recommendation
      : null;

  const imageUrls = uniqueUrls([
    ...(incident.images || []).map((image) => image.url),
    ...(incident.media || [])
      .filter((media) => media.type === "image" || media.type === "frame")
      .map((media) => media.url),
  ]);

  const videoUrls = uniqueUrls(
    (incident.media || [])
      .filter((media) => media.type === "video")
      .map((media) => media.url),
  );

  const latestMission = incident.missions?.[0] || null;

  return {
    id: incident.id,
    title: incident.title,
    description: incident.description,
    disasterType: normalizeText(output?.disasterType) || "unknown",
    confidence:
      typeof output?.confidence === "number"
        ? output.confidence <= 1
          ? output.confidence * 100
          : output.confidence
        : null,
    severity: incident.severity,
    severityLabel: formatSeverityLabel(incident.severity, severityBreakdown?.severityLabel),
    riskLevel: normalizeText(output?.riskLevel) || null,
    riskRadiusM:
      typeof severityBreakdown?.riskRadiusM === "number"
        ? severityBreakdown.riskRadiusM
        : null,
    emergencyLevel:
      typeof severityBreakdown?.emergencyLevel === "number"
        ? severityBreakdown.emergencyLevel
        : null,
    status: incident.status,
    statusLabel: formatStatusLabel(incident.status),
    latitude: incident.latitude,
    longitude: incident.longitude,
    address: incident.address,
    createdAt: incident.createdAt,
    updatedAt: incident.updatedAt,
    reporter: incident.reporter || null,
    reporterName: incident.reporter?.name || incident.reporter?.email || "Unknown reporter",
    images: imageUrls.map((url, index) => ({
      id: `${incident.id}-image-${index}`,
      url,
      mimeType: null,
    })),
    imageUrls,
    videos: videoUrls,
    media: (incident.media || []).map((media) => ({
      id: media.id,
      type: media.type,
      url: media.url,
      mimeType: media.mimeType,
      createdAt: media.createdAt,
    })),
    aiAnalysis: output
      ? {
          disasterType: output.disasterType || null,
          confidence:
            typeof output.confidence === "number"
              ? output.confidence <= 1
                ? output.confidence * 100
                : output.confidence
              : null,
          severity: output.severity || incident.severity,
          riskLevel: output.riskLevel || null,
          recommendedAction: output.recommendedAction || null,
          priorityScore: output.priorityScore ?? null,
          breakdown: output.breakdown || null,
          createdAt: intelligenceAnalysis?.createdAt || null,
        }
      : null,
    recommendations: recommendationBreakdown
      ? {
          requiredUnits: recommendationBreakdown.requiredUnits || [],
          rescueVehicles: recommendationBreakdown.rescueVehicles || [],
          medicalUrgency: recommendationBreakdown.medicalUrgency || null,
          evacuationPriority: recommendationBreakdown.evacuationPriority || null,
          responseStrategy: recommendationBreakdown.responseStrategy || null,
          summary: recommendationBreakdown.summary || null,
        }
      : null,
    latestMission: latestMission
      ? {
          id: latestMission.id,
          status: latestMission.status,
          notes: latestMission.notes,
          team: latestMission.team || null,
          assignee: latestMission.assignee || null,
          createdAt: latestMission.createdAt,
          updatedAt: latestMission.updatedAt,
        }
      : null,
    missions: (incident.missions || []).map((mission) => ({
      id: mission.id,
      status: mission.status,
      notes: mission.notes,
      createdAt: mission.createdAt,
      updatedAt: mission.updatedAt,
      team: mission.team || null,
      assignee: mission.assignee || null,
    })),
    timeline: [
      {
        key: "reported",
        label: "Report created",
        status: "completed",
        timestamp: incident.createdAt,
      },
      {
        key: "accepted",
        label: "Admin review",
        status:
          incident.status === "verified" ||
          incident.status === "in_progress" ||
          incident.status === "resolved"
            ? "completed"
            : incident.status === "cancelled"
              ? "skipped"
              : "pending",
        timestamp:
          incident.status === "verified" ||
          incident.status === "in_progress" ||
          incident.status === "resolved"
            ? incident.updatedAt
            : null,
      },
      {
        key: "dispatched",
        label: "Rescue dispatched",
        status: latestMission ? "completed" : "pending",
        timestamp: latestMission?.createdAt || null,
      },
      {
        key: "resolved",
        label: "Incident resolved",
        status: incident.status === "resolved" ? "completed" : "pending",
        timestamp: incident.status === "resolved" ? incident.updatedAt : null,
      },
    ],
  };
}
