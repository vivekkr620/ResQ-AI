"use client";

import Navbar from "@/components/Navbar";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { ApiError } from "@/lib/api-client";
import { fetchIncidents, incidentsToHeatZones, type IncidentApiRecord } from "@/lib/dms-api";

type HeatmapMode = "incidents" | "volunteers" | "resources";

const ClientHeatmapsMap = dynamic(() => import("@/components/map/HeatmapsMap"), {
  ssr: false,
  loading: () => (
    <div className="h-140 md:h-160 w-full rounded-2xl border border-white/10 bg-white/5 animate-pulse" />
  ),
});

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export default function HeatmapsPage() {
  const [mode, setMode] = useState<HeatmapMode>("incidents");
  const [radius, setRadius] = useState(35);
  const [center] = useState<[number, number]>([28.6139, 77.209]);
  const [incidents, setIncidents] = useState<IncidentApiRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    async function loadIncidents() {
      setLoading(true);
      setError("");
      try {
        const records = await fetchIncidents();
        if (!mounted) return;
        setIncidents(records);
      } catch (fetchError) {
        if (!mounted) return;
        setError(
          fetchError instanceof ApiError
            ? fetchError.message
            : "Unable to load live map data.",
        );
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadIncidents();
    return () => {
      mounted = false;
    };
  }, []);

  const heatPoints = useMemo(
    () => incidentsToHeatZones(incidents, mode),
    [incidents, mode],
  );

  const description = useMemo(() => {
    switch (mode) {
      case "incidents":
        return "Incident intensity heatmap driven by live incident reports.";
      case "volunteers":
        return "Volunteer coverage estimation based on active incident pressure.";
      case "resources":
        return "Resource demand density derived from field reports and severity.";
    }
  }, [mode]);

  return (
    <main className="min-h-screen bg-gray-950 text-white">
      <Navbar />

      <section className="resq-shell pb-20 pt-28">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-4xl font-extrabold text-white sm:text-5xl">
              Heatmaps
            </h1>
            <p className="mt-3 max-w-3xl text-lg leading-8 text-gray-300">{description}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex rounded-xl border border-white/10 bg-white/5 p-1">
              {(
                [
                  ["incidents", "Incidents"],
                  ["volunteers", "Volunteers"],
                  ["resources", "Resources"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setMode(key)}
                  className={cn(
                    "rounded-lg px-4 py-2.5 text-base font-semibold transition",
                    mode === key
                      ? "bg-orange-500 text-black"
                      : "text-gray-200 hover:bg-white/10",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-5 py-3 text-base">
              <span className="text-gray-200">Radius</span>
              <input
                type="range"
                min={20}
                max={60}
                value={radius}
                onChange={(e) => setRadius(Number(e.target.value))}
                className="w-28 accent-orange-500"
                aria-label="Heatmap radius"
              />
              <span className="w-8 text-right tabular-nums text-gray-300">
                {radius}
              </span>
            </label>
          </div>
        </header>

        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          <div className="rounded-3xl border border-white/10 bg-slate-950/90 p-7 shadow-xl shadow-black/30 lg:col-span-2">
            <ClientHeatmapsMap center={center} mode={mode} radius={radius} points={heatPoints} />

            <div className="mt-5 rounded-2xl border border-white/10 bg-white/5 p-5 text-base text-gray-300">
              <div className="text-lg font-semibold text-white">Note</div>
              <div className="mt-2 text-gray-400">
                Heatmap is connected to backend incidents and auto-updates by mode intensity scaling.
              </div>
            </div>
            {loading ? (
              <p className="mt-4 text-base text-slate-300">Loading live incident data...</p>
            ) : null}
            {error ? <p className="mt-4 text-base text-rose-300">{error}</p> : null}
          </div>

          <aside className="rounded-3xl border border-white/10 bg-slate-950/90 p-7 shadow-xl shadow-black/30">
            <h2 className="text-2xl font-semibold text-white">Layer insights</h2>
            <p className="mt-3 text-base leading-8 text-gray-400">
              Use these cards for production metrics once you connect real data.
            </p>

            <div className="mt-7 space-y-4">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <div className="text-base font-semibold text-white">Coverage</div>
                <div className="mt-2 text-base text-gray-400">
                  Visualizes intensity across the map.
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <div className="text-base font-semibold text-white">Hotspots</div>
                <div className="mt-2 text-base text-gray-400">
                  Identify clusters that need faster dispatch.
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <div className="text-base font-semibold text-white">Actions</div>
                <div className="mt-2 text-base text-gray-400">
                  Jump to requests to assign volunteers based on hotspots.
                </div>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
