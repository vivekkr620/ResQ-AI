"use client";

import { useEffect, useMemo } from "react";
import { MapContainer, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

import HeatmapLayer from "@/components/map/HeatmapLayer";
import type { HeatZone } from "@/types/command-center";

type HeatmapMode = "incidents" | "volunteers" | "resources";

type HeatmapsMapProps = {
  center: [number, number];
  mode: HeatmapMode;
  radius: number;
  points: HeatZone[];
};

export default function HeatmapsMap({
  center,
  mode,
  radius,
  points,
}: HeatmapsMapProps) {
  useEffect(() => {
    L.Icon.Default.mergeOptions({
      iconRetinaUrl:
        "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
      iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
      shadowUrl:
        "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
    });
  }, []);

  const layerLabel = useMemo(() => {
    switch (mode) {
      case "incidents":
        return "Incident heat layer";
      case "volunteers":
        return "Volunteer heat layer";
      case "resources":
        return "Resources heat layer";
    }
  }, [mode]);

  return (
    <div className="h-140 w-full overflow-hidden rounded-2xl md:h-160">
      <MapContainer
        center={center}
        zoom={12}
        scrollWheelZoom
        className="h-full w-full"
      >
        <TileLayer
          attribution="&copy; OpenStreetMap"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <HeatmapLayer points={points} radius={radius} />

        <div className="leaflet-top leaflet-right">
          <div className="m-3 rounded-xl border border-white/10 bg-black/60 px-3 py-2 text-xs text-white backdrop-blur">
            {layerLabel} • radius {radius}
          </div>
        </div>
      </MapContainer>
    </div>
  );
}
