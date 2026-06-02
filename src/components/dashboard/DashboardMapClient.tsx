"use client";

import dynamic from "next/dynamic";

const DisasterMap = dynamic(() => import("@/components/dashboard/DisasterMap"), {
  ssr: false,
  loading: () => (
    <div className="h-145 min-h-105 rounded-4xl border border-white/10 bg-white/6 animate-pulse xl:h-175" />
  ),
});

export default function DashboardMapClient() {
  return <DisasterMap />;
}
