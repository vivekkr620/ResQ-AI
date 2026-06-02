import AIPredictionPanel from "@/components/ai/AIPredictionPanel";
import AIIntelligenceFeed from "@/components/dashboard/AIIntelligenceFeed";
import ActivityFeed from "@/components/dashboard/ActivityFeed";
import AlertsPanel from "@/components/dashboard/AlertsPanel";
import AnalyticsPanel from "@/components/dashboard/AnalyticsPanel";
import DashboardMapClient from "@/components/dashboard/DashboardMapClient";
import QuickActions from "@/components/dashboard/QuickActions";
import RealtimeAlertOverlay from "@/components/dashboard/RealtimeAlertOverlay";
import ResponseStatus from "@/components/dashboard/ResponseStatus";
import StatsCards from "@/components/dashboard/StatsCards";
import VolunteerAssignments from "@/components/dashboard/VolunteerAssignments";
import LiveIncidentFeed from "@/components/reports/LiveIncidentFeed";
import InstallPrompt from "@/components/pwa/InstallPrompt";
import CommandShell from "@/components/shell/CommandShell";
import LivePill from "@/components/ui/LivePill";
import SectionHeading from "@/components/ui/SectionHeading";

export default function DashboardPage() {
  return (
    <CommandShell>
      <RealtimeAlertOverlay />
      <main className="resq-shell pb-20 pt-8 lg:pt-10">
        <section className="rounded-4xl border border-white/10 bg-white/5 p-7 shadow-[0_32px_120px_rgba(2,6,23,0.42)] backdrop-blur-2xl sm:p-9 xl:p-10">
          <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
            <SectionHeading
              eyebrow="Mission control"
              title="ResQ disaster response command center"
              description="Coordinate incidents, volunteer dispatch, predictive risk, and live field telemetry from a single enterprise-ready command surface."
            />
            <div className="flex flex-wrap items-center gap-3">
              <LivePill label="All systems live" />
              <div className="rounded-full border border-red-300/20 bg-red-500/10 px-4 py-2 text-sm uppercase tracking-[0.24em] text-red-100">
                Priority level alpha
              </div>
            </div>
          </div>

          <div className="mt-7 grid gap-5 lg:grid-cols-[1.3fr_0.7fr]">
            <div className="rounded-[28px] border border-white/10 bg-slate-950/55 p-6 text-base leading-8 text-slate-300">
              Active coordination spans flood surge mitigation, refinery fire
              containment, volunteer dispatch, and citizen SOS response across
              Sector Delta, North Grid, and East Ridge.
            </div>
            <InstallPrompt />
          </div>
        </section>

        <section className="mt-6">
          <StatsCards />
        </section>

        <section className="mt-6 grid gap-6 2xl:grid-cols-[1.5fr_0.8fr]">
          <DashboardMapClient />
          <div className="grid gap-6">
            <AIPredictionPanel />
            <AIIntelligenceFeed />
            <AlertsPanel />
          </div>
        </section>

        <section className="mt-6 grid gap-6 xl:grid-cols-[1.35fr_0.8fr]">
          <AnalyticsPanel />
          <div className="grid gap-6">
            <ResponseStatus />
            <VolunteerAssignments />
          </div>
        </section>

        <section className="mt-6 grid gap-6 xl:grid-cols-[1.1fr_1fr_0.8fr]">
          <ActivityFeed />
          <LiveIncidentFeed />
          <QuickActions />
        </section>
      </main>

    </CommandShell>
  );
}
