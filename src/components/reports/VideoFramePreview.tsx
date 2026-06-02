"use client";

type Props = {
  frames?: Array<{ frameUrl: string; frameTimestampMs?: number; frameIndex?: number }> | null;
};

export default function VideoFramePreview({ frames }: Props) {
  if (!frames || frames.length === 0) return null;

  return (
    <div className="rounded-3xl border border-white/10 bg-slate-950/55 p-5">
      <p className="text-xs uppercase tracking-[0.24em] text-slate-400">
        Extracted frames (preview)
      </p>
      <div className="mt-4 grid grid-cols-3 gap-3">
        {frames.slice(0, 9).map((f) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={`${f.frameUrl}-${f.frameIndex ?? ""}`}
            src={f.frameUrl}
            alt="Frame"
            className="h-20 w-full rounded-2xl border border-white/10 object-cover"
          />
        ))}
      </div>
    </div>
  );
}

