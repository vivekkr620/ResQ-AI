"use client";

import { Save } from "lucide-react";
import { useMemo, useState } from "react";

import { cachedOfflineReports } from "@/data/commandCenter";

export default function OfflineReporter() {
  const [text, setText] = useState("");
  const [savedReports, setSavedReports] = useState<string[]>([]);

  const fallbackReports = useMemo(
    () =>
      savedReports.length > 0
        ? savedReports.map((report, index) => ({
            title: report,
            status: "Pending sync",
            timestamp: `Saved locally #${index + 1}`,
          }))
        : cachedOfflineReports,
    [savedReports],
  );

  function saveOffline() {
    const reports = JSON.parse(localStorage.getItem("reports") || "[]");

    reports.push(text);
    localStorage.setItem("reports", JSON.stringify(reports));

    setSavedReports(reports);
    setText("");
  }

  return (
    <div className="space-y-5">
      <textarea
        value={text}
        placeholder="Capture location, severity, and field notes. Reports are cached locally when connectivity drops."
        className="min-h-32 w-full rounded-3xl border border-white/10 bg-slate-950/75 p-4 text-sm text-white outline-none ring-0 transition placeholder:text-slate-500 focus:border-cyan-300/20"
        onChange={(e) => setText(e.target.value)}
      />

      <button
        onClick={saveOffline}
        disabled={!text.trim()}
        className="inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-400/12 px-5 py-3 text-sm font-semibold text-emerald-100 transition hover:bg-emerald-400/18 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Save className="h-4 w-4" />
        Save Offline
      </button>

      <div className="space-y-3 rounded-[28px] border border-white/10 bg-slate-950/55 p-5">
        <p className="text-xs uppercase tracking-[0.24em] text-slate-400">
          Cached emergency drafts
        </p>
        {fallbackReports.map((report) => (
          <div
            key={`${report.title}-${report.timestamp}`}
            className="rounded-[20px] border border-white/10 bg-white/4 p-4"
          >
            <p className="font-medium text-white">{report.title}</p>
            <div className="mt-2 flex flex-wrap gap-3 text-xs uppercase tracking-[0.18em] text-slate-400">
              <span>{report.status}</span>
              <span>{report.timestamp}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
