"use client";

import Navbar from "@/components/Navbar";
import { useLocation } from "@/hooks/useLocation";
import { useEffect, useMemo, useState } from "react";

type Severity = "low" | "medium" | "high";

type ResqSettings = {
  profile: {
    displayName: string;
    phone: string;
    homeCity: string;
  };
  alerts: {
    enabled: boolean;
    minSeverity: Severity;
    includeWeather: boolean;
    includeFire: boolean;
    includeFlood: boolean;
    includeMedical: boolean;
  };
  privacy: {
    shareLiveLocation: boolean;
    storeOfflineReports: boolean;
  };
};

const SETTINGS_KEY = "resq:settings:v1";

const defaultSettings: ResqSettings = {
  profile: {
    displayName: "",
    phone: "",
    homeCity: "",
  },
  alerts: {
    enabled: true,
    minSeverity: "medium",
    includeWeather: true,
    includeFire: true,
    includeFlood: true,
    includeMedical: true,
  },
  privacy: {
    shareLiveLocation: true,
    storeOfflineReports: true,
  },
};

function safeParseSettings(raw: string | null): ResqSettings | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return null;
    return parsed as ResqSettings;
  } catch {
    return null;
  }
}

function severityRank(sev: Severity) {
  switch (sev) {
    case "low":
      return 1;
    case "medium":
      return 2;
    case "high":
      return 3;
  }
}

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export default function SettingsPage() {
  const { location, getLocation } = useLocation();
  const [settings, setSettings] = useState<ResqSettings>(() => {
    if (typeof window === "undefined") {
      return defaultSettings;
    }

    return safeParseSettings(localStorage.getItem(SETTINGS_KEY)) ?? defaultSettings;
  });
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }, [settings]);

  const canSendAlert = useMemo(() => {
    if (!settings.alerts.enabled) return false;
    return (
      settings.alerts.includeFire ||
      settings.alerts.includeFlood ||
      settings.alerts.includeMedical ||
      settings.alerts.includeWeather
    );
  }, [settings.alerts]);

  function update<K extends keyof ResqSettings>(key: K, value: ResqSettings[K]) {
    setSettings((prev) => ({ ...prev, [key]: value }));
  }

  function resetAll() {
    setSettings(defaultSettings);
    setStatus("Settings reset to defaults.");
    setError(null);
  }

  function clearOfflineReports() {
    try {
      localStorage.removeItem("reports");
      setStatus("Offline reports cleared.");
      setError(null);
    } catch {
      setError("Could not clear offline reports.");
      setStatus(null);
    }
  }

  async function requestLocationPermission() {
    setStatus(null);
    setError(null);

    if (!("geolocation" in navigator)) {
      setError("Geolocation is not supported in this browser.");
      return;
    }

    try {
      getLocation();
      setStatus("Location request sent. Approve it in your browser prompt.");
    } catch {
      setError("Could not request location permission.");
    }
  }

  function sendTestAlert() {
    setStatus(null);
    setError(null);

    if (!canSendAlert) {
      setError("Enable alerts and select at least one alert category.");
      return;
    }

    const min = settings.alerts.minSeverity;
    const demoSev: Severity = "high";
    if (severityRank(demoSev) < severityRank(min)) {
      setError("Your minimum severity is too high for the test alert.");
      return;
    }

    setStatus("Test alert generated (demo). Wire this to notifications/backend.");
  }

  return (
    <main className="min-h-screen bg-gray-950 text-white">
      <Navbar />

      <section className="resq-shell pb-20 pt-28">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-4xl font-extrabold text-white sm:text-5xl">
              Settings
            </h1>
            <p className="mt-3 max-w-3xl text-lg leading-8 text-gray-300">
              Configure alerts, privacy, and offline behavior. Settings are saved
              locally for this device.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={resetAll}
              className="rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-base font-semibold text-white hover:bg-white/10"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={clearOfflineReports}
              className="rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-base font-semibold text-white hover:bg-white/10"
            >
              Clear offline reports
            </button>
          </div>
        </header>

        {(status || error) && (
          <div
            className={cn(
              "mt-6 rounded-2xl border p-5 text-base",
              error
                ? "border-red-500/30 bg-red-500/10 text-red-100"
                : "border-emerald-500/25 bg-emerald-500/10 text-emerald-50",
            )}
            role={error ? "alert" : "status"}
          >
            {error ?? status}
          </div>
        )}

        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          <div className="rounded-3xl border border-white/10 bg-slate-950/90 p-7 shadow-xl shadow-black/30 lg:col-span-2">
            <h2 className="text-2xl font-semibold text-white">Profile</h2>
            <p className="mt-2 text-base leading-7 text-gray-400">
              Used for local display only unless you connect auth/backend.
            </p>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <div className="text-base font-medium text-gray-200">
                  Display name
                </div>
                <input
                  value={settings.profile.displayName}
                  onChange={(e) =>
                    update("profile", {
                      ...settings.profile,
                      displayName: e.target.value,
                    })
                  }
                  className="mt-2 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-base text-white outline-none ring-0 placeholder:text-gray-500 focus:border-orange-400/60"
                  placeholder="e.g., Team Lead"
                  autoComplete="name"
                />
              </label>

              <label className="block">
                <div className="text-base font-medium text-gray-200">Phone</div>
                <input
                  value={settings.profile.phone}
                  onChange={(e) =>
                    update("profile", { ...settings.profile, phone: e.target.value })
                  }
                  className="mt-2 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-base text-white outline-none placeholder:text-gray-500 focus:border-orange-400/60"
                  placeholder="e.g., +91 98xxxxxx"
                  inputMode="tel"
                  autoComplete="tel"
                />
              </label>

              <label className="block sm:col-span-2">
                <div className="text-base font-medium text-gray-200">Home city</div>
                <input
                  value={settings.profile.homeCity}
                  onChange={(e) =>
                    update("profile", { ...settings.profile, homeCity: e.target.value })
                  }
                  className="mt-2 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-base text-white outline-none placeholder:text-gray-500 focus:border-orange-400/60"
                  placeholder="e.g., Delhi"
                  autoComplete="address-level2"
                />
              </label>
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-slate-950/90 p-6 shadow-xl shadow-black/30">
            <h2 className="text-xl font-semibold text-white">Privacy & device</h2>
            <p className="mt-1 text-sm text-gray-400">
              Controls what the app stores locally and whether it can request your
              location.
            </p>

            <div className="mt-6 space-y-4">
              <label className="flex items-start justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
                <div>
                  <div className="font-semibold text-white">Share live location</div>
                  <div className="mt-1 text-sm text-gray-400">
                    Enables location-based matching and SOS location stamping.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.privacy.shareLiveLocation}
                  onChange={(e) =>
                    update("privacy", {
                      ...settings.privacy,
                      shareLiveLocation: e.target.checked,
                    })
                  }
                  className="mt-1 h-5 w-5 accent-orange-500"
                />
              </label>

              <label className="flex items-start justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
                <div>
                  <div className="font-semibold text-white">Store offline reports</div>
                  <div className="mt-1 text-sm text-gray-400">
                    Keeps drafts in local storage when you’re offline.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.privacy.storeOfflineReports}
                  onChange={(e) =>
                    update("privacy", {
                      ...settings.privacy,
                      storeOfflineReports: e.target.checked,
                    })
                  }
                  className="mt-1 h-5 w-5 accent-orange-500"
                />
              </label>

              <button
                type="button"
                onClick={requestLocationPermission}
                disabled={!settings.privacy.shareLiveLocation}
                className={cn(
                  "w-full rounded-xl px-4 py-2 text-sm font-semibold transition",
                  settings.privacy.shareLiveLocation
                    ? "bg-orange-500 text-black hover:bg-orange-400"
                    : "cursor-not-allowed bg-white/10 text-gray-400",
                )}
              >
                Request location permission
              </button>

              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-gray-300">
                <div className="font-semibold text-white">Current location</div>
                <div className="mt-1 text-gray-400">
                  {location
                    ? `${location.lat.toFixed(5)}, ${location.lon.toFixed(5)}`
                    : "Not available yet."}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="rounded-3xl border border-white/10 bg-slate-950/90 p-6 shadow-xl shadow-black/30 lg:col-span-2">
            <h2 className="text-xl font-semibold text-white">Alerts</h2>
            <p className="mt-1 text-sm text-gray-400">
              These controls define what you consider “important enough” to surface.
            </p>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <label className="flex items-start justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 sm:col-span-2">
                <div>
                  <div className="font-semibold text-white">Enable alerts</div>
                  <div className="mt-1 text-sm text-gray-400">
                    Master switch for in-app alert surfaces.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.alerts.enabled}
                  onChange={(e) =>
                    update("alerts", { ...settings.alerts, enabled: e.target.checked })
                  }
                  className="mt-1 h-5 w-5 accent-orange-500"
                />
              </label>

              <label className="block">
                <div className="text-sm font-medium text-gray-200">
                  Minimum severity
                </div>
                <select
                  value={settings.alerts.minSeverity}
                  onChange={(e) =>
                    update("alerts", {
                      ...settings.alerts,
                      minSeverity: e.target.value as Severity,
                    })
                  }
                  className="mt-2 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-white outline-none focus:border-orange-400/60"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </label>

              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="text-sm font-medium text-gray-200">Categories</div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                  {(
                    [
                      ["includeWeather", "Weather"],
                      ["includeFlood", "Flood"],
                      ["includeFire", "Fire"],
                      ["includeMedical", "Medical"],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key} className="flex items-center gap-2 text-gray-200">
                      <input
                        type="checkbox"
                        checked={settings.alerts[key]}
                        onChange={(e) =>
                          update("alerts", {
                            ...settings.alerts,
                            [key]: e.target.checked,
                          })
                        }
                        className="h-4 w-4 accent-orange-500"
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={sendTestAlert}
                className="rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-black hover:bg-orange-400"
              >
                Send test alert
              </button>
              <div className="text-sm text-gray-400">
                Tip: Click to check the test alert matches your settings criteria. This simulates receiving an alert and helps you find the right configuration for your needs.
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-slate-950/90 p-6 shadow-xl shadow-black/30">
            <h2 className="text-xl font-semibold text-white">Project status</h2>
            <p className="mt-1 text-sm text-gray-400">
              This build is frontend-first. Add auth + API wiring when ready.
            </p>

            <div className="mt-6 space-y-3 text-sm">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="font-semibold text-white">Persistence</div>
                <div className="mt-1 text-gray-400">
                  Settings saved in <span className="text-gray-200">localStorage</span>.
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="font-semibold text-white">Safety</div>
                <div className="mt-1 text-gray-400">
                  Location requires user permission. No silent tracking.
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="font-semibold text-white">Next step</div>
                <div className="mt-1 text-gray-400">
                  Wire requests + alerts to your real-time backend (Socket.IO / API).
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
