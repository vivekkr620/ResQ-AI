"use client";

import { motion } from "framer-motion";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";

import GlassPanel from "@/components/ui/GlassPanel";
import { cn } from "@/lib/cn";
import type { MetricCardData } from "@/types/command-center";

const toneStyles = {
  red: "from-red-500/20 via-red-400/10 to-transparent shadow-[0_0_28px_rgba(248,113,113,0.16)]",
  cyan: "from-cyan-400/20 via-blue-500/10 to-transparent shadow-[0_0_28px_rgba(56,189,248,0.18)]",
  amber: "from-amber-400/20 via-orange-400/10 to-transparent shadow-[0_0_28px_rgba(251,191,36,0.16)]",
  emerald: "from-emerald-400/20 via-teal-400/10 to-transparent shadow-[0_0_28px_rgba(52,211,153,0.16)]",
};

interface MetricCardProps {
  metric: MetricCardData;
  index: number;
}

export default function MetricCard({ metric, index }: MetricCardProps) {
  const TrendIcon = metric.trend === "up" ? ArrowUpRight : ArrowDownRight;
  const trendTone =
    metric.trend === "up"
      ? "border-emerald-300/20 bg-emerald-400/10 text-emerald-100"
      : "border-red-300/20 bg-red-500/10 text-red-100";

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: index * 0.08 }}
      whileHover={{ y: -6 }}
    >
      <GlassPanel
        className={cn(
          "relative overflow-hidden p-7 lg:p-8 before:absolute before:inset-0 before:bg-linear-to-br",
          toneStyles[metric.tone],
        )}
      >
        <div className="relative space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-base uppercase tracking-[0.24em] text-slate-400">
                {metric.label}
              </p>
              <p className="mt-4 font-heading text-5xl text-white">
                {metric.value}
              </p>
            </div>
            <div
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-sm font-semibold",
                trendTone,
              )}
            >
              <TrendIcon className="h-3.5 w-3.5" />
              {metric.delta}
            </div>
          </div>
          <p className="max-w-sm text-base leading-7 text-slate-300">
            {metric.description}
          </p>
        </div>
      </GlassPanel>
    </motion.div>
  );
}
