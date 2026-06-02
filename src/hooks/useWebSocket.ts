"use client";

import { useMemo } from "react";

import { useLiveIncidents } from "@/hooks/useLiveIncidents";

type Incident = {
  id: string;
  title: string;
  location: string;
  severity?: string;
  status?: string;
};

export function useWebSocket() {
  const { incidents } = useLiveIncidents();

  return useMemo<Incident[]>(
    () =>
      incidents.slice(0, 12).map((incident) => ({
        id: incident.id,
        title: incident.title,
        location:
          incident.address ||
          `${Number(incident.latitude).toFixed(3)}, ${Number(incident.longitude).toFixed(3)}`,
        severity: incident.severityLabel || incident.severity,
        status: incident.statusLabel || incident.status,
      })),
    [incidents],
  );
}
