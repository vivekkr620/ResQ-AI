"use client";

import { motion } from "framer-motion";
import { Siren, Users } from "lucide-react";
import { useState } from "react";

import { useLocation } from "@/hooks/useLocation";

export default function SOSButton() {
  const { getLocation, location, error } = useLocation();
  const [isSending, setIsSending] = useState(false);

  function triggerSOS() {
    setIsSending(true);
    getLocation();
  }

  const message = error
    ? error
    : location
      ? `Broadcast sent at ${location.lat.toFixed(3)}, ${location.lon.toFixed(3)}.`
      : isSending
        ? "Sending emergency broadcast to the nearest volunteers..."
        : "Ready for emergency broadcast.";

  return (
    <div className="fixed bottom-5 right-5 z-80 space-y-3 sm:bottom-8 sm:right-8">
      <motion.button
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.96 }}
        onClick={triggerSOS}
        className="relative flex h-18 w-18 items-center justify-center rounded-full border border-red-300/35 bg-linear-to-br from-red-500 to-rose-700 text-white shadow-[0_0_55px_rgba(248,113,113,0.45)]"
      >
        <span className="absolute inset-0 rounded-full border border-red-300/30 animate-ping" />
        <span className="absolute inset-2 rounded-full border border-red-200/25" />
        <div className="relative flex flex-col items-center">
          <Siren className="h-6 w-6" />
          <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.28em]">
            SOS
          </span>
        </div>
      </motion.button>

      <div className="max-w-72 rounded-3xl border border-white/10 bg-slate-950/82 p-4 text-sm text-slate-200 shadow-[0_18px_55px_rgba(2,6,23,0.5)] backdrop-blur-xl">
        <div className="flex items-center gap-2 text-red-100">
          <Users className="h-4 w-4" />
          <span className="text-xs uppercase tracking-[0.24em]">
            Emergency relay
          </span>
        </div>
        <p className="mt-3 leading-6">{message}</p>
      </div>
    </div>
  );
}
