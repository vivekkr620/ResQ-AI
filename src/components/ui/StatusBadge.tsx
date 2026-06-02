import { cn } from "@/lib/cn";
import type { AlertSeverity, VolunteerStatus } from "@/types/command-center";

interface StatusBadgeProps {
  label: string;
  tone: AlertSeverity | VolunteerStatus | "active";
  className?: string;
}

const toneStyles: Record<StatusBadgeProps["tone"], string> = {
  critical: "border-red-400/30 bg-red-500/12 text-red-200",
  high: "border-orange-300/30 bg-orange-400/12 text-orange-100",
  moderate: "border-cyan-300/30 bg-cyan-400/12 text-cyan-100",
  resolved: "border-emerald-300/30 bg-emerald-400/12 text-emerald-100",
  available: "border-emerald-300/30 bg-emerald-400/12 text-emerald-100",
  assigned: "border-cyan-300/30 bg-cyan-400/12 text-cyan-100",
  "en-route": "border-amber-300/30 bg-amber-400/12 text-amber-100",
  offline: "border-slate-300/20 bg-slate-300/8 text-slate-300",
  active: "border-cyan-300/30 bg-cyan-400/12 text-cyan-100",
};

export default function StatusBadge({
  label,
  tone,
  className,
}: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.28em]",
        toneStyles[tone],
        className,
      )}
    >
      <span className="h-2 w-2 rounded-full bg-current opacity-80" />
      {label}
    </span>
  );
}
