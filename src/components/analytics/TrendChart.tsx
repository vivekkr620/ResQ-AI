import type { TrendPoint } from "@/types/command-center";

interface TrendChartProps {
  data: TrendPoint[];
}

export default function TrendChart({ data }: TrendChartProps) {
  const max = Math.max(...data.map((point) => point.value));
  const min = Math.min(...data.map((point) => point.value));
  const width = 100;
  const height = 42;

  const path = data
    .map((point, index) => {
      const x = (index / (data.length - 1)) * width;
      const y = height - ((point.value - min) / Math.max(max - min, 1)) * height;
      return `${index === 0 ? "M" : "L"} ${x} ${y}`;
    })
    .join(" ");

  return (
    <div className="space-y-4">
      <svg
        viewBox={`0 0 ${width} ${height + 6}`}
        className="h-36 w-full overflow-visible"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="trend-stroke" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#22c55e" />
          </linearGradient>
          <linearGradient id="trend-fill" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="rgba(56,189,248,0.38)" />
            <stop offset="100%" stopColor="rgba(56,189,248,0)" />
          </linearGradient>
        </defs>
        <path
          d={`${path} L ${width} ${height + 6} L 0 ${height + 6} Z`}
          fill="url(#trend-fill)"
        />
        <path
          d={path}
          fill="none"
          stroke="url(#trend-stroke)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <div className="grid grid-cols-6 gap-2 text-xs text-slate-400">
        {data.map((point) => (
          <div key={point.label}>
            <p>{point.label}</p>
            <p className="mt-1 text-sm text-slate-200">{point.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
