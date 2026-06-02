import DonutChart from "@/components/analytics/DonutChart";
import TrendChart from "@/components/analytics/TrendChart";
import GlassPanel from "@/components/ui/GlassPanel";
import SectionHeading from "@/components/ui/SectionHeading";
import {
  incidentCategories,
  incidentTrend,
  responseDistribution,
} from "@/data/commandCenter";

export default function AnalyticsPanel() {
  return (
    <GlassPanel className="p-6 sm:p-7">
      <SectionHeading
        eyebrow="Incident analytics"
        title="Distribution and timeline"
        description="Priority mix, response distribution, and command-center throughput over the last six operational hours."
      />

      <div className="mt-8 grid gap-8">
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="rounded-3xl border border-white/10 bg-slate-950/55 p-5">
            <p className="text-sm uppercase tracking-[0.22em] text-slate-400">
              Incident categories
            </p>
            <div className="mt-5">
              <DonutChart
                data={incidentCategories}
                centerLabel="Events"
                centerValue="128"
              />
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-slate-950/55 p-5">
            <p className="text-sm uppercase tracking-[0.22em] text-slate-400">
              Response distribution
            </p>
            <div className="mt-5">
              <DonutChart
                data={responseDistribution}
                centerLabel="Resolved"
                centerValue="70%"
              />
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-white/10 bg-slate-950/55 p-5">
          <p className="text-sm uppercase tracking-[0.22em] text-slate-400">
            Incident trend
          </p>
          <div className="mt-6">
            <TrendChart data={incidentTrend} />
          </div>
        </div>
      </div>
    </GlassPanel>
  );
}
