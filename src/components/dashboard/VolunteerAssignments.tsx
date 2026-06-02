"use client";

import { useEffect, useMemo, useState } from "react";

import GlassPanel from "@/components/ui/GlassPanel";
import SectionHeading from "@/components/ui/SectionHeading";
import StatusBadge from "@/components/ui/StatusBadge";
import { volunteerUnits } from "@/data/commandCenter";
import { useLiveIncidents } from "@/hooks/useLiveIncidents";
import { fetchNearbyRescuers, type NearbyResponderRecord } from "@/lib/dms-api";
import { getNearestResponders } from "@/utils/responders";

export default function VolunteerAssignments() {
  const { incidents } = useLiveIncidents();
  const [nearbyResponders, setNearbyResponders] = useState<NearbyResponderRecord[]>([]);

  const primaryIncident = incidents.find(
    (incident) => incident.status !== "resolved" && incident.status !== "cancelled",
  );

  useEffect(() => {
    if (!primaryIncident) return;

    let active = true;

    void fetchNearbyRescuers({
      latitude: primaryIncident.latitude,
      longitude: primaryIncident.longitude,
      radiusKm: 25,
    })
      .then((rows) => {
        if (active) setNearbyResponders(rows);
      })
      .catch(() => {
        if (active) setNearbyResponders([]);
      });

    return () => {
      active = false;
    };
  }, [primaryIncident]);

  const fallbackResponders = useMemo(() => {
    if (!primaryIncident) {
      return [];
    }

    return getNearestResponders(
      {
        id: primaryIncident.id,
        title: primaryIncident.title,
        type: "sos",
        severity: primaryIncident.severity === "critical" ? "critical" : "moderate",
        position: [primaryIncident.latitude, primaryIncident.longitude],
        location: primaryIncident.address || "Unknown location",
        status: primaryIncident.statusLabel || primaryIncident.status,
        affected: 0,
        responseEta: "Pending",
        confidence: Math.round(primaryIncident.confidence || 0),
        zone: primaryIncident.address || "Field zone",
      },
      volunteerUnits,
      3,
    );
  }, [primaryIncident]);

  return (
    <GlassPanel className="p-6 sm:p-7">
      <SectionHeading
        eyebrow="Volunteer tracking"
        title="Nearest responders"
        description={
          primaryIncident
            ? `Auto-ranked for ${primaryIncident.address || primaryIncident.title} based on status, proximity, and specialty fit.`
            : "Responder suggestions will appear once an active incident is available."
        }
      />

      <div className="mt-8 space-y-4">
        {nearbyResponders.length > 0
          ? nearbyResponders.slice(0, 3).map((responder) => (
              <div
                key={responder.id}
                className="rounded-3xl border border-white/10 bg-slate-950/55 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-medium text-white">
                      {responder.user.name || "Available responder"}
                    </p>
                    <p className="mt-1 text-sm text-slate-300">
                      {responder.user.role || "rescuer"} · live GPS telemetry
                    </p>
                  </div>
                  <StatusBadge label="available" tone="available" />
                </div>
                <div className="mt-4 flex flex-wrap gap-3 text-xs uppercase tracking-[0.2em] text-slate-400">
                  <span>{responder.distanceKm.toFixed(1)} km away</span>
                  <span>{new Date(responder.recordedAt).toLocaleTimeString()}</span>
                </div>
              </div>
            ))
          : fallbackResponders.map(({ volunteer, distanceKm }) => (
              <div
                key={volunteer.id}
                className="rounded-3xl border border-white/10 bg-slate-950/55 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-medium text-white">{volunteer.name}</p>
                    <p className="mt-1 text-sm text-slate-300">
                      {volunteer.callsign} · {volunteer.specialty}
                    </p>
                  </div>
                  <StatusBadge label={volunteer.status} tone={volunteer.status} />
                </div>
                <div className="mt-4 flex flex-wrap gap-3 text-xs uppercase tracking-[0.2em] text-slate-400">
                  <span>{distanceKm.toFixed(1)} km away</span>
                  <span>{volunteer.availability}</span>
                  <span>{volunteer.shift} shift</span>
                </div>
              </div>
            ))}

        {!primaryIncident ? (
          <p className="text-sm text-slate-400">
            No active incidents are awaiting responder recommendations.
          </p>
        ) : null}
      </div>
    </GlassPanel>
  );
}
