import type { IncidentSeverity, IncidentStatus } from "@/lib/dms-api";

export function getIncidentStatusLabel(status: IncidentStatus) {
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
      return status;
  }
}

export function getIncidentStatusTone(status: IncidentStatus) {
  switch (status) {
    case "reported":
      return "amber";
    case "verified":
      return "cyan";
    case "in_progress":
      return "cyan";
    case "resolved":
      return "emerald";
    case "cancelled":
      return "red";
    default:
      return "cyan";
  }
}

export function getIncidentSeverityTone(severity?: IncidentSeverity | null) {
  switch (severity) {
    case "critical":
      return "critical";
    case "high":
      return "high";
    case "medium":
    case "low":
      return "moderate";
    default:
      return "moderate";
  }
}
