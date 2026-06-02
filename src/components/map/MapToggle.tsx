"use client";

import { motion } from "framer-motion";

import { cn } from "@/lib/cn";
import type { MapLayerId } from "@/types/command-center";

interface MapToggleProps {
  activeLayer: MapLayerId;
  onChange: (layer: MapLayerId) => void;
}

const mapOptions: Array<{ id: MapLayerId; label: string }> = [
  { id: "street", label: "Street" },
  { id: "satellite", label: "Satellite" },
];

export default function MapToggle({ activeLayer, onChange }: MapToggleProps) {
  return (
    <div className="relative inline-flex rounded-full border border-white/10 bg-slate-950/75 p-1">
      {mapOptions.map((option) => {
        const isActive = activeLayer === option.id;

        return (
          <button
            key={option.id}
            onClick={() => onChange(option.id)}
            className={cn(
              "relative z-10 rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.24em] transition",
              isActive ? "text-slate-950" : "text-slate-300",
            )}
          >
            {isActive ? (
              <motion.span
                layoutId="active-map-layer"
                className="absolute inset-0 rounded-full bg-cyan-300 shadow-[0_0_18px_rgba(103,232,249,0.45)]"
              />
            ) : null}
            <span className="relative z-10">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
