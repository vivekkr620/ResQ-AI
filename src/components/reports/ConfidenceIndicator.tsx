"use client";

import { ShieldCheck } from "lucide-react";

type Props = {
  label: string;
  value?: number | null;
};

export default function ConfidenceIndicator({ label, value }: Props) {
  const pct =
    value == null ? null : Math.round(Math.max(0, Math.min(1, value)) * 100);

  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-slate-200">{label}</p>
        <ShieldCheck className="h-4 w-4 text-cyan-200" />
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-cyan-300"
          style={{ width: `${pct ?? 0}%` }}
        />
      </div>
      <p className="mt-2 text-xs text-slate-400">
        {pct == null ? "pending" : `${pct}% confidence`}
      </p>
    </div>
  );
}

