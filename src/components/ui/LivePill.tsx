import { Radio } from "lucide-react";

import { cn } from "@/lib/cn";

interface LivePillProps {
  label?: string;
  className?: string;
}

export default function LivePill({
  label = "Live telemetry",
  className,
}: LivePillProps) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-400/10 px-3 py-1.5 text-xs font-medium text-cyan-100",
        className,
      )}
    >
      <Radio className="h-3.5 w-3.5 animate-pulse" />
      <span>{label}</span>
    </div>
  );
}
