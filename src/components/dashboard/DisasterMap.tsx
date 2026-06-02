"use client";

import {
  Circle,
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  ZoomControl,
  useMapEvents,
} from "react-leaflet";
import { AnimatePresence, motion } from "framer-motion";
import L from "leaflet";
import {
  Activity,
  Expand,
  Eye,
  EyeOff,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import { startTransition, useEffect, useMemo, useState } from "react";

import LivePill from "@/components/ui/LivePill";
import MapToggle from "@/components/map/MapToggle";
import HeatmapLayer from "@/components/map/HeatmapLayer";
import GlassPanel from "@/components/ui/GlassPanel";
import { volunteerUnits } from "@/data/commandCenter";
import { useLiveIncidents } from "@/hooks/useLiveIncidents";
import { incidentsToHeatZones, type IncidentApiRecord } from "@/lib/dms-api";
import type { AlertSeverity, IncidentRecord, MapLayerId } from "@/types/command-center";
import { getNearestResponders } from "@/utils/responders";
import VolunteerMarkers from "@/components/map/VolunteerMarkers";

import "leaflet/dist/leaflet.css";

function ZoomTracker({
  onZoomChange,
}: {
  onZoomChange: (zoom: number) => void;
}) {
  useMapEvents({
    zoomend(event) {
      onZoomChange(event.target.getZoom());
    },
  });

  return null;
}

function MapViewport({ incidents }: { incidents: IncidentApiRecord[] }) {
  const map = useMapEvents({});

  useEffect(() => {
    if (!incidents.length) {
      return;
    }

    if (incidents.length === 1) {
      map.flyTo([incidents[0].latitude, incidents[0].longitude], Math.max(map.getZoom(), 12), {
        duration: 0.8,
      });
      return;
    }

    const bounds = L.latLngBounds(
      incidents.map((incident) => [incident.latitude, incident.longitude] as [number, number]),
    );
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 12 });
  }, [incidents, map]);

  return null;
}

function createIncidentIcon(severity: AlertSeverity) {
  const toneClass =
    severity === "critical"
      ? "critical-marker"
      : severity === "high"
        ? "high-marker"
        : severity === "resolved"
          ? "resolved-marker"
          : "moderate-marker";

  return L.divIcon({
    className: "resq-marker-wrapper",
    html: `<span class="resq-marker ${toneClass}"></span>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
}

function createClusterIcon(severity: AlertSeverity, count: number) {
  const toneClass =
    severity === "critical" ? "critical-marker" : "high-marker";

  return L.divIcon({
    className: "resq-marker-wrapper",
    html: `<span class="cluster-marker ${toneClass}">${count}</span>`,
    iconSize: [40, 40],
    iconAnchor: [20, 20],
  });
}

function toAlertSeverity(incident: IncidentApiRecord): AlertSeverity {
  if (incident.status === "resolved") return "resolved";
  if (incident.severity === "critical") return "critical";
  if (incident.severity === "high") return "high";
  return "moderate";
}

function toIncidentType(disasterType?: string | null): IncidentRecord["type"] {
  switch ((disasterType || "").toLowerCase()) {
    case "fire":
    case "wildfire":
      return "fire";
    case "flood":
    case "tsunami":
      return "flood";
    case "earthquake":
    case "collapse":
    case "landslide":
      return "collapse";
    case "accident":
      return "accident";
    default:
      return "sos";
  }
}

function clusterLiveIncidents(incidents: IncidentApiRecord[]) {
  const grouped = new Map<
    string,
    { latitude: number; longitude: number; count: number; severity: AlertSeverity; titles: string[] }
  >();

  for (const incident of incidents) {
    const key = `${incident.latitude.toFixed(1)}:${incident.longitude.toFixed(1)}`;
    const severity = toAlertSeverity(incident);
    const existing = grouped.get(key);

    if (!existing) {
      grouped.set(key, {
        latitude: incident.latitude,
        longitude: incident.longitude,
        count: 1,
        severity,
        titles: [incident.title],
      });
      continue;
    }

    existing.count += 1;
    existing.titles.push(incident.title);
    if (severity === "critical" || (severity === "high" && existing.severity !== "critical")) {
      existing.severity = severity;
    }
  }

  return Array.from(grouped.entries()).map(([id, cluster]) => ({
    id,
    label: cluster.titles[0],
    count: cluster.count,
    position: [cluster.latitude, cluster.longitude] as [number, number],
    severity: cluster.severity,
  }));
}

export default function DisasterMap() {
  const [layer, setLayer] = useState<MapLayerId>("street");
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [zoom, setZoom] = useState(11);
  const { incidents, loading } = useLiveIncidents();

  const incidentIcons = useMemo(
    () =>
      Object.fromEntries(
        ["critical", "high", "moderate", "resolved"].map((severity) => [
          severity,
          createIncidentIcon(severity as AlertSeverity),
        ]),
      ) as Record<AlertSeverity, L.DivIcon>,
    [],
  );

  const liveIncidents = useMemo(
    () =>
      incidents.map((incident) => ({
        ...incident,
        mapSeverity: toAlertSeverity(incident),
        position: [incident.latitude, incident.longitude] as [number, number],
      })),
    [incidents],
  );

  const heatZones = useMemo(() => incidentsToHeatZones(incidents, "incidents"), [incidents]);
  const clusteredAlerts = useMemo(() => clusterLiveIncidents(incidents), [incidents]);

  const missionLines = useMemo(() => {
    return liveIncidents
      .filter((incident) => incident.status !== "resolved" && incident.status !== "cancelled")
      .slice(0, 2)
      .flatMap((incident) =>
        getNearestResponders(
          {
            id: incident.id,
            title: incident.title,
            type: toIncidentType(incident.disasterType),
            severity: incident.mapSeverity,
            position: incident.position,
            location: incident.address || "Unknown location",
            status: incident.statusLabel || incident.status,
            affected: 0,
            responseEta: incident.latestMission ? "Assigned" : "Awaiting team",
            confidence: Math.round(incident.confidence || 0),
            zone: incident.address || "Incident zone",
          },
          volunteerUnits,
          1,
        ).map((match) => ({
          incident,
          volunteerPosition: match.volunteer.position,
        })),
      );
  }, [liveIncidents]);

  const tileLayer =
    layer === "street"
      ? {
          url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
          attribution: "&copy; OpenStreetMap contributors",
        }
      : {
          url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
          attribution: "Tiles &copy; Esri",
        };

  const renderIncidentPopup = (incident: (typeof liveIncidents)[number]) => (
    <Popup>
      <div className="w-56 space-y-2 text-slate-900">
        <p className="font-semibold">{incident.title}</p>
        <p className="text-xs capitalize">
          {incident.disasterType || "incident"} · {incident.severityLabel || incident.severity}
        </p>
        <p className="text-xs">Status: {incident.statusLabel || incident.status}</p>
        <p className="text-xs">AI confidence: {Math.round(incident.confidence || 0)}%</p>
        <p className="text-xs">Reporter: {incident.reporterName || "Unknown reporter"}</p>
        <p className="text-xs">
          {new Date(incident.createdAt).toLocaleString()}
        </p>
        <p className="text-xs">{incident.address || "Location unavailable"}</p>
        {incident.images?.[0]?.url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={incident.images[0].url}
            alt={incident.title}
            className="h-24 w-full rounded-lg object-cover"
          />
        ) : null}
        {incident.videos?.[0] ? (
          <video className="h-24 w-full rounded-lg object-cover" src={incident.videos[0]} muted />
        ) : null}
        <a
          href={`https://www.google.com/maps?q=${incident.latitude},${incident.longitude}`}
          target="_blank"
          rel="noreferrer"
          className="text-xs font-semibold text-sky-700 underline"
        >
          Open in Google Maps
        </a>
      </div>
    </Popup>
  );

  return (
    <AnimatePresence>
      <motion.div
        layout
        className={
          isFullscreen
            ? "fixed inset-2 z-70 sm:inset-4"
            : "relative h-135 min-h-105 w-full xl:h-175"
        }
      >
        <GlassPanel className="relative h-full overflow-hidden p-3 sm:p-4">
          <div className="absolute left-4 right-4 top-4 z-1000 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-3">
              <LivePill label="Map live" />
              <div className="rounded-3xl border border-white/10 bg-slate-950/70 px-4 py-3 shadow-[0_0_22px_rgba(14,165,233,0.12)] backdrop-blur-xl">
                <p className="font-heading text-xl text-white">Disaster map</p>
                <p className="mt-1 text-sm text-slate-300">
                  Zoom-aware incident clusters, volunteer routes, and heat zones.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-start">
              <MapToggle
                activeLayer={layer}
                onChange={(nextLayer) => startTransition(() => setLayer(nextLayer))}
              />
              <button
                onClick={() => setShowHeatmap((visible) => !visible)}
                className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-slate-950/75 px-4 py-2 text-xs font-semibold uppercase tracking-[0.22em] text-slate-200"
              >
                {showHeatmap ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                Heatmap
              </button>
              <button
                onClick={() => setIsFullscreen((value) => !value)}
                className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-slate-950/75 px-4 py-2 text-xs font-semibold uppercase tracking-[0.22em] text-slate-200"
              >
                <Expand className="h-4 w-4" />
                {isFullscreen ? "Dock map" : "Fullscreen"}
              </button>
            </div>
          </div>

          <MapContainer
            center={[28.624, 77.219]}
            zoom={11}
            zoomControl={false}
            className="h-full w-full rounded-3xl"
          >
            <MapViewport incidents={incidents} />
            <ZoomTracker onZoomChange={setZoom} />
            <ZoomControl position="bottomright" />
            <TileLayer attribution={tileLayer.attribution} url={tileLayer.url} />

            {showHeatmap ? <HeatmapLayer points={heatZones} /> : null}

            {missionLines.map((line) => (
              <Polyline
                key={`${line.incident.id}-${line.volunteerPosition.join("-")}`}
                positions={[line.volunteerPosition, line.incident.position]}
                pathOptions={{
                  color: "#67e8f9",
                  dashArray: "8 8",
                  opacity: 0.55,
                }}
              />
            ))}

            {zoom < 12
              ? clusteredAlerts.map((cluster) => (
                  <Marker
                    key={cluster.id}
                    position={cluster.position}
                    icon={createClusterIcon(cluster.severity, cluster.count)}
                  >
                    <Popup>
                      <div className="space-y-2">
                        <p className="font-semibold">{cluster.label}</p>
                        <p>{cluster.count} linked alerts in this cluster.</p>
                        <p>Zoom in for incident detail.</p>
                      </div>
                    </Popup>
                  </Marker>
                ))
              : liveIncidents.map((incident) => (
                  <Marker
                    key={incident.id}
                    position={incident.position}
                    icon={incidentIcons[incident.mapSeverity]}
                  >
                    {renderIncidentPopup(incident)}
                  </Marker>
                ))}

            {liveIncidents
              .filter((incident) => incident.mapSeverity === "critical")
              .map((incident) => (
                <Circle
                  key={`${incident.id}-radius`}
                  center={incident.position}
                  radius={incident.riskRadiusM || 1100}
                  pathOptions={{
                    color: "#fb7185",
                    weight: 1,
                    fillOpacity: 0.08,
                  }}
                />
              ))}

            <VolunteerMarkers volunteers={volunteerUnits} />
          </MapContainer>

          <div className="absolute bottom-4 left-4 z-1000 grid gap-3 sm:grid-cols-3">
            <div className="rounded-3xl border border-white/10 bg-slate-950/72 px-4 py-3 backdrop-blur-xl">
              <div className="flex items-center gap-2 text-cyan-100">
                <Activity className="h-4 w-4" />
                <span className="text-xs uppercase tracking-[0.22em]">Live units</span>
              </div>
              <p className="mt-2 text-2xl font-semibold text-white">412</p>
            </div>
            <div className="rounded-[20px] border border-white/10 bg-slate-950/72 px-4 py-3 backdrop-blur-xl">
              <div className="flex items-center gap-2 text-amber-100">
                <Sparkles className="h-4 w-4" />
                <span className="text-xs uppercase tracking-[0.22em]">Heat zones</span>
              </div>
              <p className="mt-2 text-2xl font-semibold text-white">{heatZones.length}</p>
            </div>
            <div className="rounded-[20px] border border-white/10 bg-slate-950/72 px-4 py-3 backdrop-blur-xl">
              <div className="flex items-center gap-2 text-red-100">
                <TriangleAlert className="h-4 w-4" />
                <span className="text-xs uppercase tracking-[0.22em]">Priority</span>
              </div>
              <p className="mt-2 text-2xl font-semibold text-white">
                {incidents.filter((incident) => incident.severity === "critical").length}
              </p>
            </div>
          </div>

          {loading ? (
            <div className="absolute inset-x-6 bottom-6 z-1000 rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-sm text-slate-300 backdrop-blur-xl">
              Syncing live incidents and map layers…
            </div>
          ) : null}
        </GlassPanel>
      </motion.div>
    </AnimatePresence>
  );
}
