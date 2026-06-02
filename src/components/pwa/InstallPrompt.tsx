"use client";

import { Download, Smartphone } from "lucide-react";
import { useState } from "react";

export default function InstallPrompt() {
  const [isStandalone] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(display-mode: standalone)").matches,
  );

  if (isStandalone) {
    return null;
  }

  return (
    <div className="rounded-[2rem] border border-cyan-300/20 bg-cyan-400/10 p-6 text-base text-cyan-50 shadow-[0_24px_70px_rgba(8,145,178,0.14)]">
      <div className="flex items-center gap-2 text-sm uppercase tracking-[0.24em] text-cyan-100/80">
        <Smartphone className="h-4 w-4" />
        Install ResQ PWA
      </div>
      <p className="mt-4 max-w-2xl leading-8">
        Add ResQ to your home screen for offline incident review, cached map
        access, and rapid SOS dispatch from mobile.
      </p>
      <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-cyan-200/25 bg-slate-950/45 px-5 py-3 text-sm uppercase tracking-[0.22em] text-cyan-100">
        <Download className="h-4 w-4" />
        Use your browser install action
      </div>
    </div>
  );
}
