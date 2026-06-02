"use client";

import { motion } from "framer-motion";
import { BrainCircuit, Radar } from "lucide-react";

import GlassPanel from "@/components/ui/GlassPanel";
import ProgressBar from "@/components/ui/ProgressBar";
import SectionHeading from "@/components/ui/SectionHeading";
import StatusBadge from "@/components/ui/StatusBadge";
import { predictionSignals } from "@/data/commandCenter";

export default function AIPredictionPanel() {
  return (
    <GlassPanel className="relative overflow-hidden p-6 sm:p-7">
      <div className="ai-scan absolute inset-0 opacity-60" />
      <div className="relative">
        <SectionHeading
          eyebrow="AI monitoring"
          title="Prediction engine"
          description="Simulated incident probability models blending weather, telemetry, drone imagery, and volunteer availability."
          action={<StatusBadge label="AI active" tone="active" />}
        />

        <div className="mt-8 grid gap-4">
          {predictionSignals.map((signal, index) => (
            <motion.div
              key={signal.id}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.35, delay: index * 0.08 }}
              className="rounded-3xl border border-white/10 bg-slate-950/60 p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-cyan-200">
                    {index === 0 ? (
                      <BrainCircuit className="h-4 w-4" />
                    ) : (
                      <Radar className="h-4 w-4" />
                    )}
                    <span className="text-xs uppercase tracking-[0.22em]">
                      {signal.label}
                    </span>
                  </div>
                  <p className="text-sm leading-6 text-slate-300">
                    {signal.description}
                  </p>
                </div>
                <StatusBadge label={signal.severity} tone={signal.severity} />
              </div>

              <div className="mt-5 space-y-4">
                <div>
                  <div className="mb-2 flex items-center justify-between text-sm">
                    <span className="text-slate-300">Escalation probability</span>
                    <span className="font-medium text-white">{signal.value}%</span>
                  </div>
                  <ProgressBar
                    value={signal.value}
                    tone={signal.severity === "critical" ? "red" : "cyan"}
                  />
                </div>
                <div>
                  <div className="mb-2 flex items-center justify-between text-sm">
                    <span className="text-slate-300">Confidence</span>
                    <span className="font-medium text-white">
                      {signal.confidence}%
                    </span>
                  </div>
                  <ProgressBar value={signal.confidence} tone="emerald" />
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </GlassPanel>
  );
}
