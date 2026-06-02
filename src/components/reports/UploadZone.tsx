"use client";

import { useMemo } from "react";
import { FileVideo, Image as ImageIcon, Upload } from "lucide-react";

type Props = {
  file: File | null;
  onChange: (file: File | null) => void;
};

export default function UploadZone({ file, onChange }: Props) {
  const previewUrl = useMemo(() => {
    if (!file) return null;
    return URL.createObjectURL(file);
  }, [file]);

  const isVideo = file?.type?.startsWith("video/");

  return (
    <div className="rounded-3xl border border-white/10 bg-slate-950/55 p-5">
      <p className="text-xs uppercase tracking-[0.24em] text-slate-400">
        Evidence upload
      </p>

      <label className="mt-4 block cursor-pointer rounded-3xl border border-dashed border-white/20 bg-white/4 p-5 transition hover:border-cyan-300/40">
        <input
          type="file"
          accept="image/*,video/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0] || null;
            onChange(f);
          }}
        />

        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-400/12 text-cyan-200">
              <Upload className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-medium text-white">
                Drop or select image/video
              </p>
              <p className="mt-1 text-xs text-slate-300">
                Mobile photos, low light, and compressed videos supported.
              </p>
            </div>
          </div>

          <div className="hidden items-center gap-2 text-xs text-slate-300 sm:flex">
            <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-3 py-2">
              <ImageIcon className="h-3.5 w-3.5 text-cyan-200" />
              Image
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-3 py-2">
              <FileVideo className="h-3.5 w-3.5 text-cyan-200" />
              Video
            </span>
          </div>
        </div>
      </label>

      {file ? (
        <div className="mt-4 rounded-3xl border border-white/10 bg-slate-950/40 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-slate-200">
              <span className="font-medium text-white">{file.name}</span>{" "}
              <span className="text-slate-400">
                ({Math.round(file.size / 1024)} KB)
              </span>
            </p>
            <button
              onClick={() => onChange(null)}
              className="text-xs font-semibold text-rose-200/90 hover:text-rose-100"
            >
              Remove
            </button>
          </div>

          <div className="mt-3 overflow-hidden rounded-2xl border border-white/10 bg-black/20">
            {isVideo ? (
              <video
                src={previewUrl ?? undefined}
                controls
                className="h-52 w-full object-cover"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl ?? undefined}
                alt="Preview"
                className="h-52 w-full object-cover"
              />
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

