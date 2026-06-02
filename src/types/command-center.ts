export type LatLngTuple = [number, number];

export type AlertSeverity = "critical" | "high" | "moderate" | "resolved";
export type IncidentType =
  | "fire"
  | "flood"
  | "accident"
  | "sos"
  | "collapse";
export type VolunteerStatus = "available" | "assigned" | "en-route" | "offline";
export type MapLayerId = "street" | "satellite";

export interface MetricCardData {
  id: string;
  label: string;
  value: string;
  delta: string;
  trend: "up" | "down";
  tone: "red" | "cyan" | "amber" | "emerald";
  description: string;
}

export interface IncidentRecord {
  id: string;
  title: string;
  type: IncidentType;
  severity: AlertSeverity;
  position: LatLngTuple;
  location: string;
  status: string;
  affected: number;
  responseEta: string;
  confidence: number;
  zone: string;
}

export interface VolunteerUnit {
  id: string;
  name: string;
  callsign: string;
  specialty: string;
  position: LatLngTuple;
  status: VolunteerStatus;
  availability: string;
  shift: string;
}

export interface AlertFeedItem {
  id: string;
  title: string;
  type: IncidentType;
  severity: AlertSeverity;
  timestamp: string;
  location: string;
  district: string;
  summary: string;
}

export interface PredictionSignal {
  id: string;
  label: string;
  value: number;
  confidence: number;
  severity: AlertSeverity;
  description: string;
}

export interface AnalyticsSlice {
  label: string;
  value: number;
  color: string;
}

export interface TrendPoint {
  label: string;
  value: number;
}

export interface ResponseStage {
  label: string;
  value: number;
  target: number;
  tone: "red" | "amber" | "cyan" | "emerald";
}

export interface QuickActionItem {
  id: string;
  title: string;
  description: string;
  href: string;
  tone: "red" | "cyan" | "amber";
}

export interface ActivityItem {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
}

export interface ClusterSummary {
  id: string;
  label: string;
  count: number;
  position: LatLngTuple;
  severity: AlertSeverity;
}

export interface HeatZone {
  id: string;
  position: LatLngTuple;
  intensity: number;
}
