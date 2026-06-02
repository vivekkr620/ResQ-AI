"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BrainCircuit, MapPin } from "lucide-react";

import GlassPanel from "@/components/ui/GlassPanel";
import SectionHeading from "@/components/ui/SectionHeading";
import { readAuthSession } from "@/lib/authSession";
import { createRealtimeSocket } from "@/lib/socket-client";
import type { IntelligencePayload } from "@/lib/ai/types";

type Row = {
  id: string;
  createdAt: string;
  outputJson?: IntelligencePayload | null;
  incident?: {
    id: string;
    title: string;
    latitude: number;
    longitude: number;
    severity?: string;
  } | null;
};

export default function AIIntelligenceFeed() {
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const session = readAuthSession();
    const token = session?.token;
    if (!token) return;

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/reports/ai-feed", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const json = await res.json();
        if (!json?.success) throw new Error(json?.message || "Failed to load");
        if (!cancelled) setRows(json.data || []);
      } catch (e) {
        if (!cancelled)
          setError(e instanceof Error ? e.message : "Failed to load AI feed");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const session = readAuthSession();

    try {
      const socket = createRealtimeSocket(session?.token);

      socket.on("ai:analysis:created", (payload: Row & { kind?: string }) => {
        if (payload.kind !== "multi_model_intelligence") return;

        setRows((previous) =>
          [payload, ...previous.filter((row) => row.id !== payload.id)].slice(0, 15),
        );
      });

      return () => {
        socket.disconnect();
      };
    } catch {
      return undefined;
    }
  }, []);

  return (
    <GlassPanel className="p-6 sm:p-7">
      <SectionHeading
        eyebrow="Live intelligence"
        title="Recent AI disaster classifications"
        description="Latest multi-model pipeline outputs from field reports. Click through to heatmaps for geospatial context."
        action={
          <Link
            href="/heatmaps"
            className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-200 hover:text-cyan-100"
          >
            Open heatmaps
          </Link>
        }
      />

      {error ? (
        <p className="mt-4 text-sm text-rose-300">{error}</p>
      ) : null}

      <ul className="mt-6 space-y-4">
        {rows.map((row) => {
          const j = row.outputJson;
          const maps =
            row.incident &&
            `https://www.google.com/maps?q=${row.incident.latitude},${row.incident.longitude}`;
          return (
            <li
              key={row.id}
              className="rounded-2xl border border-white/10 bg-slate-950/55 p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2 text-cyan-200">
                  <BrainCircuit className="h-4 w-4 shrink-0" />
                  <span className="text-sm font-semibold capitalize text-white">
                    {j?.disasterType ?? "unknown"}
                  </span>
                  <span className="text-xs text-slate-400">
                    {j?.severity ? `· ${j.severity}` : ""}
                  </span>
                </div>
                {maps ? (
                  <a
                    href={maps}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-cyan-200 hover:text-cyan-100"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    Map
                  </a>
                ) : null}
              </div>
              <p className="mt-1 line-clamp-2 text-xs text-slate-400">
                {row.incident?.title ?? "Incident"}
              </p>
              <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-300">
                <span className="rounded-full border border-white/10 bg-white/5 px-2 py-1">
                  Confidence:{" "}
                  {typeof j?.confidence === "number"
                    ? `${Math.round(j.confidence * 100)}%`
                    : "—"}
                </span>
                <span className="rounded-full border border-white/10 bg-white/5 px-2 py-1">
                  Priority: {j?.priorityScore ?? "—"}
                </span>
              </div>
            </li>
          );
        })}
      </ul>

      {!rows.length && !error ? (
        <p className="mt-6 text-sm text-slate-400">
          No AI analyses yet. Submit a report with media to populate this feed.
        </p>
      ) : null}
    </GlassPanel>
  );
}
