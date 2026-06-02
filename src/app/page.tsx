import Link from "next/link";
import {
  ArrowRight,
  BrainCircuit,
  Map,
  ShieldCheck,
  Waves,
} from "lucide-react";

import StatsCards from "@/components/dashboard/StatsCards";
import InstallPrompt from "@/components/pwa/InstallPrompt";
import SOSButton from "@/components/SOSButton";
import CommandShell from "@/components/shell/CommandShell";
import GlassPanel from "@/components/ui/GlassPanel";
import LivePill from "@/components/ui/LivePill";

const featureCards = [
  {
    title: "AI monitoring",
    description:
      "Predictive flood, fire, earthquake, and landslide insights with confidence scores and action cues.",
    icon: BrainCircuit,
  },
  {
    title: "Live disaster map",
    description:
      "Fullscreen map controls with street/satellite layers, volunteer tracking, heat zones, and alert clusters.",
    icon: Map,
  },
  {
    title: "Field-ready offline mode",
    description:
      "Cache incidents, queue emergency reports, and keep the command surface installable on mobile.",
    icon: ShieldCheck,
  },
];

export default function Home() {
  return (
    <CommandShell>
      <main className="resq-shell pb-24 pt-8 lg:pt-10">
        <section className="grid gap-7 xl:grid-cols-[1.15fr_0.85fr]">
          <GlassPanel className="overflow-hidden p-8 sm:p-10 xl:p-12">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(56,189,248,0.15),transparent_35%),radial-gradient(circle_at_bottom_right,rgba(248,113,113,0.14),transparent_35%)]" />
            <div className="relative">
              <LivePill label="Operational preview" />
              <SOSButton className="ml-68 text-lg sm:text-xl" />
              <p className="mt-7 text-sm uppercase tracking-[0.32em] text-cyan-200/75">
                Disaster Response
              </p>
              <h1 className="mt-5 max-w-4xl font-heading text-5xl leading-tight text-white sm:text-7xl xl:text-[5.25rem]">
                ResQ turns emergency response into a real-time command network.
              </h1>
              <p className="mt-7 max-w-3xl text-lg leading-9 text-slate-300">
                Built for crisis teams, volunteer coordinators, and civic
                responders who need one fast surface for alerts, dispatch,
                predictive intelligence, and offline-ready field reporting.
              </p>

              <div className="mt-10 flex flex-wrap gap-4">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 rounded-full bg-cyan-300 px-6 py-3.5 text-base font-semibold text-slate-950 transition hover:bg-cyan-200"
                >
                  Open command center
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/report"
                  className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/6 px-6 py-3.5 text-base font-semibold text-white transition hover:bg-white/10"
                >
                  Report an incident
                  <Waves className="h-4 w-4" />
                </Link>
                <Link
                  href="/reports"
                  className="inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-400/10 px-6 py-3.5 text-base font-semibold text-cyan-100 transition hover:bg-cyan-400/15"
                >
                  AI Reports
                  <BrainCircuit className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </GlassPanel>

          <div className="grid gap-6">
            <InstallPrompt />
            <GlassPanel className="p-7 xl:p-8">
              <p className="text-sm uppercase tracking-[0.24em] text-slate-400">
                Why teams choose ResQ
              </p>
              <div className="mt-7 space-y-4">
                {featureCards.map((card) => {
                  const Icon = card.icon;
                  return (
                    <div
                      key={card.title}
                      className="rounded-3xl border border-white/10 bg-slate-950/55 p-6"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-400/12 text-cyan-200">
                          <Icon className="h-5 w-5" />
                        </div>
                        <p className="text-lg font-medium text-white">
                          {card.title}
                        </p>
                      </div>
                      <p className="mt-4 text-base leading-7 text-slate-300">
                        {card.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </GlassPanel>
          </div>
        </section>

        <section className="mt-6">
          <StatsCards />
        </section>
      </main>
    </CommandShell>
  );
}
