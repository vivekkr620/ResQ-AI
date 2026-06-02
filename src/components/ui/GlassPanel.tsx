import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

interface GlassPanelProps {
  children: ReactNode;
  className?: string;
}

export default function GlassPanel({ children, className }: GlassPanelProps) {
  return (
    <section
      className={cn(
        "rounded-[28px] border border-white/10 bg-white/6 shadow-[0_24px_90px_rgba(2,6,23,0.45)] backdrop-blur-2xl",
        className,
      )}
    >
      {children}
    </section>
  );
}
