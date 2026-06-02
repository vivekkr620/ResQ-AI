import { cn } from "@/lib/cn";

interface ProgressBarProps {
  value: number;
  max?: number;
  tone?: "red" | "amber" | "cyan" | "emerald";
  className?: string;
}

const toneStyles = {
  red: "from-red-400 via-red-500 to-orange-400",
  amber: "from-amber-300 via-yellow-300 to-orange-300",
  cyan: "from-cyan-300 via-sky-400 to-blue-500",
  emerald: "from-emerald-300 via-teal-300 to-cyan-400",
};

export default function ProgressBar({
  value,
  max = 100,
  tone = "cyan",
  className,
}: ProgressBarProps) {
  const percent = Math.max(0, Math.min(100, (value / max) * 100));

  return (
    <div
      className={cn(
        "h-3 w-full overflow-hidden rounded-full bg-white/8 ring-1 ring-white/10",
        className,
      )}
    >
      <div
        className={cn(
          "h-full rounded-full bg-linear-to-r transition-[width] duration-700",
          toneStyles[tone],
        )}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
