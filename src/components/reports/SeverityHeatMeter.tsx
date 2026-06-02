"use client";

import { Flame } from "lucide-react";

type Props = {
  severity?: string | null;
  priorityScore?: number | null;
};

const severityToColor: Record<string, string> = {
  low: "from-emerald-300 to-emerald-400",
  medium: "from-cyan-300 to-blue-400",
  high: "from-amber-300 to-orange-400",
  critical: "from-rose-400 to-red-500",
};

export default function SeverityHeatMeter({ severity, priorityScore }: Props) {
  const sev = (severity || "unknown").toLowerCase();
  const pct = Math.max(0, Math.min(100, Math.round(priorityScore ?? 0)));
  const gradient = severityToColor[sev] ?? "from-slate-300 to-slate-500";

  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-slate-200">Severity heat</p>
        <span className="inline-flex items-center gap-1 text-xs text-slate-300">
          <Flame className="h-3.5 w-3.5 text-cyan-200" />
          {sev}
        </span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
        <div
          className={`h-full rounded-full bg-linear-to-r ${gradient}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="mt-2 text-xs text-slate-400">Priority score: {pct}</p>
    </div>
  );
}

