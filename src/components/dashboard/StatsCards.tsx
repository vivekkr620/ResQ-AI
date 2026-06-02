"use client";

import { useEffect, useMemo, useState } from "react";

import { commandMetrics } from "@/data/commandCenter";
import MetricCard from "@/components/dashboard/MetricCard";
import { readAuthSession } from "@/lib/authSession";
import { createRealtimeSocket } from "@/lib/socket-client";
import { fetchIncidents, type IncidentApiRecord } from "@/lib/dms-api";

export default function StatsCards() {
  const [incidents, setIncidents] = useState<IncidentApiRecord[]>([]);

  useEffect(() => {
    let mounted = true;
    fetchIncidents()
      .then((records) => {
        if (mounted) setIncidents(records);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const session = readAuthSession();

    try {
      const socket = createRealtimeSocket(session?.token);

      socket.on("incident:created", (incident: IncidentApiRecord) => {
        setIncidents((previous) =>
          [incident, ...previous.filter((item) => item.id !== incident.id)].slice(0, 50),
        );
      });

      return () => {
        socket.disconnect();
      };
    } catch {
      return undefined;
    }
  }, []);

  const metrics = useMemo(() => {
    if (!incidents.length) return commandMetrics;

    const active = incidents.filter((incident) => incident.status !== "resolved").length;
    const priority = incidents.filter(
      (incident) => incident.severity === "high" || incident.severity === "critical",
    ).length;
    const resolved = incidents.filter((incident) => incident.status === "resolved").length;

    return commandMetrics.map((metric) => {
      if (metric.id === "active-incidents") return { ...metric, value: String(active) };
      if (metric.id === "priority-alerts") return { ...metric, value: String(priority) };
      if (metric.id === "resolved-today") return { ...metric, value: String(resolved) };
      return metric;
    });
  }, [incidents]);

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
      {metrics.map((metric, index) => (
        <MetricCard key={metric.id} metric={metric} index={index} />
      ))}
    </div>
  );
}
