"use client";

import { useEffect, useState } from "react";

import { readAuthSession } from "@/lib/authSession";
import { createRealtimeSocket } from "@/lib/socket-client";
import {
  fetchIncidents,
  fetchMyIncidents,
  type IncidentApiRecord,
  type IncidentSeverity,
  type IncidentStatus,
} from "@/lib/dms-api";

type IncidentFilters = {
  status?: IncidentStatus;
  severity?: IncidentSeverity;
  q?: string;
  mine?: boolean;
};

export function useLiveIncidents(filters: IncidentFilters = {}) {
  const { mine = false, q = "", severity, status } = filters;
  const [incidents, setIncidents] = useState<IncidentApiRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);

      try {
        const rows = mine ? await fetchMyIncidents() : await fetchIncidents({ status, severity, q });
        if (!active) return;
        setIncidents(rows);
      } catch (loadError: unknown) {
        if (!active) return;
        setError(loadError instanceof Error ? loadError.message : "Unable to load incidents.");
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, [mine, q, severity, status]);

  useEffect(() => {
    const session = readAuthSession();
    const matchesFilters = (incident: IncidentApiRecord) => {
      if (mine && session?.userId && incident.reporter?.id !== session.userId) {
        return false;
      }
      if (status && incident.status !== status) return false;
      if (severity && incident.severity !== severity) return false;
      if (q) {
        const query = q.toLowerCase();
        const haystack = [
          incident.title,
          incident.description,
          incident.address,
          incident.disasterType,
          incident.reporterName,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    };

    try {
      const socket = createRealtimeSocket(session?.token);

      const upsertIncident = (incident: IncidentApiRecord) => {
        setIncidents((previous) => {
          const withoutCurrent = previous.filter((entry) => entry.id !== incident.id);
          if (!matchesFilters(incident)) {
            return withoutCurrent;
          }

          const next = [incident, ...withoutCurrent];
          return next.sort(
            (left, right) =>
              new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime(),
          );
        });
      };

      socket.on("incident:created", upsertIncident);
      socket.on("incident:updated", upsertIncident);
      socket.on("incident:deleted", ({ id }: { id: string }) => {
        setIncidents((previous) => previous.filter((entry) => entry.id !== id));
      });

      return () => {
        socket.off("incident:created", upsertIncident);
        socket.off("incident:updated", upsertIncident);
        socket.disconnect();
      };
    } catch {
      return undefined;
    }
  }, [mine, q, severity, status]);

  return { incidents, loading, error, setIncidents };
}
