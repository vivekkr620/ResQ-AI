import { apiClient } from "@/lib/api-client";
import type { HeatZone } from "@/types/command-center";

export type IncidentSeverity = "low" | "medium" | "high" | "critical";
export type IncidentStatus =
  | "reported"
  | "verified"
  | "in_progress"
  | "resolved"
  | "cancelled";

export type MissionStatus =
  | "assigned"
  | "en_route"
  | "on_site"
  | "completed"
  | "cancelled";

export type IncidentMediaRecord = {
  id: string;
  type: "image" | "video" | "frame";
  url: string;
  mimeType?: string | null;
  createdAt?: string;
};

export type IncidentMissionRecord = {
  id: string;
  status: MissionStatus;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  team?: {
    id: string;
    name: string;
    description?: string | null;
    active?: boolean;
  } | null;
  assignee?: {
    id: string;
    name?: string | null;
    email?: string | null;
    role?: string;
  } | null;
};

export type RescueTeamRecord = {
  id: string;
  name: string;
  description?: string | null;
  active: boolean;
  members: Array<{
    id: string;
    isLead: boolean;
    user: {
      id: string;
      name?: string | null;
      role?: string;
    };
  }>;
};

export type NearbyResponderRecord = {
  id: string;
  latitude: number;
  longitude: number;
  recordedAt: string;
  distanceKm: number;
  user: {
    id: string;
    name?: string | null;
    role?: string;
  };
};

export type IncidentApiRecord = {
  id: string;
  title: string;
  description?: string | null;
  disasterType?: string | null;
  confidence?: number | null;
  severity: IncidentSeverity;
  severityLabel?: string | null;
  riskLevel?: string | null;
  riskRadiusM?: number | null;
  emergencyLevel?: number | null;
  status: IncidentStatus;
  statusLabel?: string | null;
  latitude: number;
  longitude: number;
  address?: string | null;
  createdAt: string;
  updatedAt: string;
  reporterName?: string | null;
  reporter?: {
    id: string;
    name?: string | null;
    email?: string | null;
    role?: string;
  } | null;
  images?: Array<{
    id: string;
    url: string;
    mimeType?: string | null;
  }>;
  imageUrls?: string[];
  videos?: string[];
  media?: IncidentMediaRecord[];
  aiAnalysis?: {
    disasterType?: string | null;
    confidence?: number | null;
    severity?: string | null;
    riskLevel?: string | null;
    recommendedAction?: string | null;
    priorityScore?: number | null;
    breakdown?: unknown;
    createdAt?: string | null;
  } | null;
  recommendations?: {
    requiredUnits: string[];
    rescueVehicles: string[];
    medicalUrgency?: string | null;
    evacuationPriority?: string | null;
    responseStrategy?: string | null;
    summary?: string | null;
  } | null;
  latestMission?: IncidentMissionRecord | null;
  missions?: IncidentMissionRecord[];
  timeline?: Array<{
    key: string;
    label: string;
    status: "completed" | "pending" | "skipped";
    timestamp?: string | null;
  }>;
};

export type EmergencyAlertRecord = {
  id: string;
  title: string;
  message: string;
  incidentId?: string | null;
  severity?: IncidentSeverity | null;
  latitude?: number | null;
  longitude?: number | null;
  mapsLink?: string | null;
  payloadJson?: unknown;
  priorityScore?: number | null;
  createdAt: string;
  emailStatus?: string | null;
};

export async function fetchIncidents(params?: {
  status?: IncidentStatus;
  severity?: IncidentSeverity;
  q?: string;
}): Promise<IncidentApiRecord[]> {
  const query = new URLSearchParams();
  if (params?.status) query.set("status", params.status);
  if (params?.severity) query.set("severity", params.severity);
  if (params?.q) query.set("q", params.q);
  const url = query.toString() ? `/api/incidents?${query.toString()}` : "/api/incidents";

  const response = await apiClient<{ success: boolean; data: IncidentApiRecord[] }>(url);
  return response.data ?? [];
}

export async function fetchIncidentById(id: string): Promise<IncidentApiRecord> {
  const response = await apiClient<{ success: boolean; data: IncidentApiRecord }>(
    `/api/incidents/${id}`,
  );
  return response.data;
}

export async function fetchMyIncidents(): Promise<IncidentApiRecord[]> {
  const response = await apiClient<{ success: boolean; data: IncidentApiRecord[] }>(
    "/api/incidents/mine",
  );
  return response.data ?? [];
}

export async function updateIncident(
  id: string,
  payload: Partial<Pick<IncidentApiRecord, "title" | "description" | "severity" | "status" | "latitude" | "longitude" | "address">>,
): Promise<IncidentApiRecord> {
  const response = await apiClient<{ success: boolean; data: IncidentApiRecord }>(
    `/api/incidents/${id}`,
    {
      method: "PUT",
      body: JSON.stringify(payload),
    },
  );
  return response.data;
}

export async function fetchEmergencyAlerts(): Promise<EmergencyAlertRecord[]> {
  const response = await apiClient<{ success: boolean; data: EmergencyAlertRecord[] }>(
    "/api/alerts/emergency",
  );
  return response.data ?? [];
}

export async function fetchRescueTeams(): Promise<RescueTeamRecord[]> {
  const response = await apiClient<{ success: boolean; data: RescueTeamRecord[] }>(
    "/api/rescue/teams",
  );
  return response.data ?? [];
}

export async function fetchNearbyRescuers(params: {
  latitude: number;
  longitude: number;
  radiusKm?: number;
  sinceMinutes?: number;
}): Promise<NearbyResponderRecord[]> {
  const query = new URLSearchParams({
    latitude: String(params.latitude),
    longitude: String(params.longitude),
  });
  if (params.radiusKm != null) query.set("radiusKm", String(params.radiusKm));
  if (params.sinceMinutes != null) query.set("sinceMinutes", String(params.sinceMinutes));

  const response = await apiClient<{ success: boolean; data: NearbyResponderRecord[] }>(
    `/api/rescue/nearby?${query.toString()}`,
  );
  return response.data ?? [];
}

export async function assignMission(payload: {
  incidentId: string;
  teamId?: string | null;
  assigneeId?: string | null;
  notes?: string | null;
}) {
  const response = await apiClient<{ success: boolean; data: IncidentMissionRecord }>(
    "/api/rescue/assign",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
  return response.data;
}

export async function updateMissionStatus(payload: {
  missionId: string;
  status: MissionStatus;
  notes?: string | null;
}) {
  const response = await apiClient<{ success: boolean; data: IncidentMissionRecord }>(
    "/api/rescue/status",
    {
      method: "PUT",
      body: JSON.stringify(payload),
    },
  );
  return response.data;
}

export function incidentsToHeatZones(
  incidents: IncidentApiRecord[],
  scale: "incidents" | "volunteers" | "resources",
): HeatZone[] {
  const multiplier = scale === "incidents" ? 1 : scale === "volunteers" ? 0.75 : 0.6;
  return incidents.map((incident) => {
    const base =
      incident.severity === "critical"
        ? 0.95
        : incident.severity === "high"
          ? 0.8
          : incident.severity === "medium"
            ? 0.6
            : 0.45;
    return {
      id: incident.id,
      position: [incident.latitude, incident.longitude],
      intensity: Math.max(0.2, Math.min(1, base * multiplier)),
    };
  });
}
