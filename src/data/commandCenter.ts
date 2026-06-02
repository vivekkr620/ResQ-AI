import type {
  ActivityItem,
  AlertFeedItem,
  AnalyticsSlice,
  ClusterSummary,
  HeatZone,
  IncidentRecord,
  MetricCardData,
  PredictionSignal,
  QuickActionItem,
  ResponseStage,
  TrendPoint,
  VolunteerUnit,
} from "@/types/command-center";

export const commandMetrics: MetricCardData[] = [
  {
    id: "active-incidents",
    label: "Active incidents",
    value: "128",
    delta: "+12%",
    trend: "up",
    tone: "red",
    description: "District-level alerts currently under active response.",
  },
  {
    id: "available-volunteers",
    label: "Volunteers online",
    value: "412",
    delta: "+28",
    trend: "up",
    tone: "cyan",
    description:
      "Verified responders ready for dispatch in the next 15 minutes.",
  },
  {
    id: "priority-alerts",
    label: "Priority alerts",
    value: "19",
    delta: "-4%",
    trend: "down",
    tone: "amber",
    description: "High-severity signals escalated by the AI monitoring engine.",
  },
  {
    id: "resolved-today",
    label: "Resolved today",
    value: "286",
    delta: "+34",
    trend: "up",
    tone: "emerald",
    description:
      "Incidents closed with final verification from field operators.",
  },
];

export const incidents: IncidentRecord[] = [
  {
    id: "inc-101",
    title: "River embankment breach",
    type: "flood",
    severity: "critical",
    position: [28.6078, 77.2331],
    location: "Yamuna East Corridor",
    status: "Evacuation underway",
    affected: 1180,
    responseEta: "08 min",
    confidence: 93,
    zone: "Sector Delta",
  },
  {
    id: "inc-102",
    title: "Refinery perimeter fire",
    type: "fire",
    severity: "high",
    position: [28.6515, 77.2215],
    location: "Industrial Belt 7",
    status: "Containment line active",
    affected: 320,
    responseEta: "05 min",
    confidence: 89,
    zone: "North Grid",
  },
  {
    id: "inc-103",
    title: "Expressway multi-vehicle collision",
    type: "accident",
    severity: "moderate",
    position: [28.5889, 77.2147],
    location: "NH-48 Southbound",
    status: "Traffic diversion deployed",
    affected: 87,
    responseEta: "11 min",
    confidence: 81,
    zone: "Transit Node",
  },
  {
    id: "inc-104",
    title: "Collapsed residential scaffold",
    type: "collapse",
    severity: "high",
    position: [28.6369, 77.2055],
    location: "Old City Redevelopment Block",
    status: "Search team deployed",
    affected: 42,
    responseEta: "09 min",
    confidence: 86,
    zone: "Central Ring",
  },
  {
    id: "inc-105",
    title: "High-rise SOS beacon",
    type: "sos",
    severity: "critical",
    position: [28.6274, 77.2468],
    location: "Skyview Residential Cluster",
    status: "Nearest unit notified",
    affected: 16,
    responseEta: "04 min",
    confidence: 95,
    zone: "East Ridge",
  },
  {
    id: "inc-106",
    title: "Storm-water pump failure",
    type: "flood",
    severity: "moderate",
    position: [28.6144, 77.1871],
    location: "Metro Utility Basin",
    status: "Maintenance convoy dispatched",
    affected: 230,
    responseEta: "13 min",
    confidence: 77,
    zone: "West Basin",
  },
];

export const volunteerUnits: VolunteerUnit[] = [
  {
    id: "vol-01",
    name: "Asha Verma",
    callsign: "Alpha-21",
    specialty: "Flood rescue",
    position: [28.6201, 77.2248],
    status: "assigned",
    availability: "Responding",
    shift: "Day",
  },
  {
    id: "vol-02",
    name: "Kabir Rao",
    callsign: "Echo-14",
    specialty: "Medical triage",
    position: [28.6334, 77.2172],
    status: "available",
    availability: "Immediate",
    shift: "Day",
  },
  {
    id: "vol-03",
    name: "Neha Sen",
    callsign: "Pulse-08",
    specialty: "Urban search",
    position: [28.6134, 77.2408],
    status: "en-route",
    availability: "6 min",
    shift: "Night",
  },
  {
    id: "vol-04",
    name: "Irfan Malik",
    callsign: "Foxtrot-32",
    specialty: "Heavy equipment",
    position: [28.6455, 77.2024],
    status: "available",
    availability: "Immediate",
    shift: "Day",
  },
  {
    id: "vol-05",
    name: "Rhea Das",
    callsign: "Sierra-04",
    specialty: "Communications",
    position: [28.5968, 77.2086],
    status: "available",
    availability: "Immediate",
    shift: "Day",
  },
  {
    id: "vol-06",
    name: "Vikram Gill",
    callsign: "Harbor-19",
    specialty: "Fire support",
    position: [28.6572, 77.2294],
    status: "offline",
    availability: "Off shift",
    shift: "Night",
  },
];

export const alertFeed: AlertFeedItem[] = [
  {
    id: "alert-01",
    title: "Critical flood surge warning",
    type: "flood",
    severity: "critical",
    timestamp: "22:14 IST",
    location: "Yamuna East Corridor",
    district: "Sector Delta",
    summary:
      "Water level prediction crossed the evacuation threshold by 18 cm.",
  },
  {
    id: "alert-02",
    title: "Industrial fire flare-up",
    type: "fire",
    severity: "high",
    timestamp: "22:09 IST",
    location: "Industrial Belt 7",
    district: "North Grid",
    summary: "Thermal camera sweep shows renewed activity near tank row C.",
  },
  {
    id: "alert-03",
    title: "Citizen SOS activation",
    type: "sos",
    severity: "critical",
    timestamp: "22:03 IST",
    location: "Skyview Residential Cluster",
    district: "East Ridge",
    summary:
      "Wearable distress beacon forwarded live floor and stairwell coordinates.",
  },
  {
    id: "alert-04",
    title: "Infrastructure collapse update",
    type: "collapse",
    severity: "high",
    timestamp: "21:58 IST",
    location: "Old City Redevelopment Block",
    district: "Central Ring",
    summary:
      "Secondary collapse risk remains elevated within the northern lane.",
  },
  {
    id: "alert-05",
    title: "Traffic corridor cleared",
    type: "accident",
    severity: "resolved",
    timestamp: "21:44 IST",
    location: "NH-48 Southbound",
    district: "Transit Node",
    summary:
      "Response lane reopened after medical extraction and debris removal.",
  },
];

export const predictionSignals: PredictionSignal[] = [
  {
    id: "pred-01",
    label: "Flood risk escalation",
    value: 91,
    confidence: 96,
    severity: "critical",
    description:
      "Rainfall + drainage telemetry indicates overflow in 32 minutes.",
  },
  {
    id: "pred-02",
    label: "Wildfire spread probability",
    value: 54,
    confidence: 81,
    severity: "moderate",
    description:
      "Dry wind pockets may spread outer perimeter embers to scrub zones.",
  },
  {
    id: "pred-03",
    label: "Storm surge escalation",
    value: 68,
    confidence: 84,
    severity: "high",
    description:
      "Low-pressure system intensifying across the western utility basin.",
  },
];

export const incidentCategories: AnalyticsSlice[] = [
  { label: "Flood", value: 34, color: "#38bdf8" },
  { label: "Fire", value: 26, color: "#fb7185" },
  { label: "Accident", value: 18, color: "#fbbf24" },
  { label: "SOS", value: 12, color: "#818cf8" },
  { label: "Collapse", value: 10, color: "#34d399" },
];

export const responseDistribution: AnalyticsSlice[] = [
  { label: "Resolved < 15m", value: 41, color: "#34d399" },
  { label: "Resolved 15-30m", value: 29, color: "#38bdf8" },
  { label: "Escalated", value: 18, color: "#fbbf24" },
  { label: "Pending", value: 12, color: "#fb7185" },
];

export const incidentTrend: TrendPoint[] = [
  { label: "18:00", value: 46 },
  { label: "19:00", value: 59 },
  { label: "20:00", value: 71 },
  { label: "21:00", value: 68 },
  { label: "22:00", value: 83 },
  { label: "23:00", value: 75 },
];

export const responseStages: ResponseStage[] = [
  { label: "Dispatch confirmation", value: 31, target: 36, tone: "cyan" },
  { label: "On-site stabilization", value: 23, target: 28, tone: "red" },
  { label: "Medical extraction", value: 17, target: 20, tone: "amber" },
  { label: "Closure verification", value: 44, target: 48, tone: "emerald" },
];

export const quickActions: QuickActionItem[] = [
  {
    id: "report",
    title: "Report incident",
    description: "Launch the rapid incident intake flow with offline backup.",
    href: "/report",
    tone: "red",
  },
  {
    id: "dispatch",
    title: "Dispatch volunteers",
    description: "Match the nearest qualified responders to active incidents.",
    href: "/requests",
    tone: "cyan",
  },
  {
    id: "map",
    title: "Open heatmaps",
    description: "Review the spatial risk layer in fullscreen mode.",
    href: "/heatmaps",
    tone: "amber",
  },
];

export const activityFeed: ActivityItem[] = [
  {
    id: "act-01",
    title: "Drone corridor recalibrated",
    detail: "Sector Delta altitude lane shifted to support evac choppers.",
    timestamp: "2 min ago",
  },
  {
    id: "act-02",
    title: "Volunteer wave activated",
    detail: "12 community responders acknowledged dispatch in North Grid.",
    timestamp: "6 min ago",
  },
  {
    id: "act-03",
    title: "AI triage recommendation updated",
    detail: "Storm-water pump failure deprioritized after field inspection.",
    timestamp: "11 min ago",
  },
];

export const clusteredAlerts: ClusterSummary[] = [
  {
    id: "cluster-01",
    label: "North grid cluster",
    count: 3,
    position: [28.6443, 77.2212],
    severity: "high",
  },
  {
    id: "cluster-02",
    label: "River corridor cluster",
    count: 2,
    position: [28.6121, 77.2352],
    severity: "critical",
  },
];

export const heatZones: HeatZone[] = [
  { id: "heat-01", position: [28.6078, 77.2331], intensity: 0.92 },
  { id: "heat-02", position: [28.6515, 77.2215], intensity: 0.71 },
  { id: "heat-03", position: [28.6369, 77.2055], intensity: 0.64 },
  { id: "heat-04", position: [28.6274, 77.2468], intensity: 0.88 },
  { id: "heat-05", position: [28.6144, 77.1871], intensity: 0.53 },
];

export const cachedOfflineReports = [
  {
    title: "Bridge approach waterlogging",
    status: "Pending sync",
    timestamp: "Saved 8 min ago",
  },
  {
    title: "Citizen SOS audio note",
    status: "Queued offline",
    timestamp: "Saved 14 min ago",
  },
];
