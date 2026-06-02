"use client";

import { useEffect } from "react";
import L, { type Layer } from "leaflet";
import "leaflet.heat";
import { useMap } from "react-leaflet";

import type { HeatZone } from "@/types/command-center";

type HeatmapLayerProps = { points: HeatZone[]; radius?: number };

type HeatLayerFactory = {
  heatLayer: (
    points: number[][],
    options: { radius: number; blur: number; maxZoom: number },
  ) => Layer;
};

export default function HeatmapLayer({ points, radius = 35 }: HeatmapLayerProps) {
  const map = useMap();

  useEffect(() => {
    const heat = (L as unknown as HeatLayerFactory).heatLayer(
      points.map((point) => [
        point.position[0],
        point.position[1],
        point.intensity,
      ]),
      {
        radius,
        blur: 20,
        maxZoom: 17,
      },
    );

    heat.addTo(map);

    return () => {
      void map.removeLayer(heat);
    };
  }, [map, points, radius]);

  return null;
}
