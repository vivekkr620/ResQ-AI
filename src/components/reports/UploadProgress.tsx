"use client";

type Props = {
  value: number;
  active?: boolean;
};

export default function UploadProgress({ value, active }: Props) {
  return (
    <div className="rounded-3xl border border-white/10 bg-slate-950/55 p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs uppercase tracking-[0.24em] text-slate-400">
          Upload pipeline
        </p>
        <p className="text-xs text-slate-300">{active ? "Uploading…" : "Ready"}</p>
      </div>

      <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-linear-to-r from-cyan-300 to-emerald-300 transition-[width]"
          style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
        />
      </div>

      <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
        <span>{Math.max(0, Math.min(100, value))}%</span>
        <span>Secure transfer + validation</span>
      </div>
    </div>
  );
}

