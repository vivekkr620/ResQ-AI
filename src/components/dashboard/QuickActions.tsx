import Link from "next/link";

import GlassPanel from "@/components/ui/GlassPanel";
import SectionHeading from "@/components/ui/SectionHeading";
import { quickActions } from "@/data/commandCenter";

const toneStyles = {
  red: "from-red-500/25 to-orange-400/10 hover:border-red-300/20",
  cyan: "from-cyan-400/25 to-blue-500/10 hover:border-cyan-300/20",
  amber: "from-amber-400/25 to-orange-500/10 hover:border-amber-300/20",
};

export default function QuickActions() {
  return (
    <GlassPanel className="p-6 sm:p-7">
      <SectionHeading
        eyebrow="Quick actions"
        title="Emergency controls"
        description="Launch core workflows without leaving the command surface."
      />

      <div className="mt-8 space-y-4">
        {quickActions.map((action) => (
          <Link
            key={action.id}
            href={action.href}
            className={`block rounded-3xl border border-white/10 bg-linear-to-r p-5 transition ${toneStyles[action.tone]}`}
          >
            <p className="font-medium text-white">{action.title}</p>
            <p className="mt-2 text-sm leading-6 text-slate-300">
              {action.description}
            </p>
          </Link>
        ))}
      </div>
    </GlassPanel>
  );
}
