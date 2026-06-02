import type { AnalyticsSlice } from "@/types/command-center";

interface DonutChartProps {
  data: AnalyticsSlice[];
  centerLabel: string;
  centerValue: string;
}

export default function DonutChart({
  data,
  centerLabel,
  centerValue,
}: DonutChartProps) {
  const gradient = data
    .map((slice, index) => {
      const previous = data
        .slice(0, index)
        .reduce((total, entry) => total + entry.value, 0);
      const start = previous;
      const end = previous + slice.value;
      return `${slice.color} ${start}% ${end}%`;
    })
    .join(", ");

  return (
    <div className="flex items-center gap-5">
      <div
        className="relative flex h-36 w-36 items-center justify-center rounded-full"
        style={{
          background: `conic-gradient(${gradient})`,
        }}
      >
        <div className="flex h-[72%] w-[72%] flex-col items-center justify-center rounded-full bg-slate-950/90 ring-1 ring-white/10">
          <p className="font-heading text-3xl text-white">{centerValue}</p>
          <p className="text-xs uppercase tracking-[0.24em] text-slate-400">
            {centerLabel}
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {data.map((slice) => (
          <div key={slice.label} className="flex items-center gap-3 text-sm">
            <span
              className="h-3 w-3 rounded-full"
              style={{ backgroundColor: slice.color }}
            />
            <div className="flex min-w-36 items-center justify-between gap-4">
              <span className="text-slate-200">{slice.label}</span>
              <span className="font-medium text-white">{slice.value}%</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
