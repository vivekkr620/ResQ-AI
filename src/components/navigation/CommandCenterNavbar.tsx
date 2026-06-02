"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  ChevronDown,
  LifeBuoy,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { useAuthSession } from "@/hooks/useAuthSession";
import { writeAuthSession } from "@/lib/authSession";
import { apiClient } from "@/lib/api-client";
import { cn } from "@/lib/cn";

const navigationItems = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/report", label: "Report" },
  { href: "/requests", label: "Dispatch" },
  { href: "/heatmaps", label: "Heatmaps" },
  { href: "/settings", label: "Settings" },
];

export default function CommandCenterNavbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const session = useAuthSession();

  async function handleLogout() {
    try {
      await apiClient<{ success: boolean }>("/api/auth/logout", {
        method: "POST",
      });
    } catch {
      // Local session must still be cleared even if network logout fails.
    }
    writeAuthSession(null);
    setMenuOpen(false);
    setMobileOpen(false);
  }

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-slate-950/70 backdrop-blur-2xl">
      <div className="resq-shell flex items-center justify-between gap-5 py-5">
        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="flex items-center gap-4 rounded-full border border-white/10 bg-white/5 px-4 py-3 transition hover:bg-white/10"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-linear-to-br from-cyan-400 via-sky-500 to-blue-700 shadow-[0_0_35px_rgba(56,189,248,0.4)]">
              <ShieldCheck className="h-5 w-5 text-slate-950" />
            </div>
            <div>
              <p className="font-heading text-xl leading-none text-white">
                ResQ
              </p>
              <p className="text-xs uppercase tracking-[0.24em] text-cyan-200/70">
                Command Network
              </p>
            </div>
          </Link>
          <div className="hidden rounded-full border border-red-400/20 bg-red-500/10 px-4 py-2 text-sm font-semibold uppercase tracking-[0.24em] text-red-100 sm:flex">
            19 active alerts
          </div>
        </div>

        <nav className="hidden items-center gap-2 lg:flex">
          {navigationItems.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/" && pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-full px-5 py-3 text-base font-medium text-slate-300 transition",
                  active
                    ? "bg-white/10 text-white shadow-[0_0_24px_rgba(56,189,248,0.2)]"
                    : "hover:bg-white/6 hover:text-white",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 sm:gap-4">
          <button className="relative rounded-full border border-white/10 bg-white/5 p-3.5 text-slate-200 transition hover:bg-white/10">
            <Bell className="h-5 w-5" />
            <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-red-400 shadow-[0_0_18px_rgba(248,113,113,0.85)]" />
          </button>

          {session ? (
            <div className="relative hidden sm:block">
              <button
                onClick={() => setMenuOpen((open) => !open)}
                className="flex items-center gap-3 rounded-full border border-white/10 bg-white/5 px-4 py-3 text-left transition hover:bg-white/10"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-linear-to-br from-cyan-400/90 to-indigo-500/90 text-sm font-semibold text-slate-950">
                  {session.avatar}
                </div>
                <div className="min-w-34">
                  <p className="text-base font-medium text-white">
                    {session.displayName}
                  </p>
                  <p className="text-sm text-slate-400">{session.role}</p>
                </div>
                <ChevronDown className="h-4 w-4 text-slate-400" />
              </button>

              <AnimatePresence>
                {menuOpen ? (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="absolute right-0 mt-3 w-56 rounded-3xl border border-white/10 bg-slate-950/95 p-3 shadow-[0_22px_60px_rgba(2,6,23,0.5)]"
                  >
                    <Link
                      href="/dashboard"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-base text-slate-200 transition hover:bg-white/6"
                    >
                      <LifeBuoy className="h-4 w-4" />
                      Incident console
                    </Link>
                    <Link
                      href="/settings"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-base text-slate-200 transition hover:bg-white/6"
                    >
                      <Settings className="h-4 w-4" />
                      Workspace settings
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-base text-slate-200 transition hover:bg-white/6"
                    >
                      <LogOut className="h-4 w-4" />
                      Logout
                    </button>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          ) : (
            <Link
              href="/login"
              className="hidden rounded-full bg-cyan-300 px-6 py-3 text-base font-semibold text-slate-950 transition hover:bg-cyan-200 sm:inline-flex"
            >
              Login
            </Link>
          )}

          <button
            onClick={() => setMobileOpen((open) => !open)}
            className="rounded-full border border-white/10 bg-white/5 p-3.5 text-slate-200 lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen ? (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border-t border-white/10 bg-slate-950/95 lg:hidden"
          >
            <div className="space-y-2 px-4 py-4 sm:px-6">
              {navigationItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "block rounded-2xl px-4 py-3 text-sm font-medium",
                    pathname === item.href
                      ? "bg-white/10 text-white"
                      : "bg-white/4 text-slate-300",
                  )}
                >
                  {item.label}
                </Link>
              ))}

              {session ? (
                <div className="rounded-2xl border border-white/10 bg-white/6 p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-linear-to-br from-cyan-400/90 to-indigo-500/90 text-sm font-semibold text-slate-950">
                      {session.avatar}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-white">
                        {session.displayName}
                      </p>
                      <p className="text-xs text-slate-400">{session.role}</p>
                    </div>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-sm text-slate-200"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                </div>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-2xl bg-cyan-300 px-4 py-3 text-sm font-semibold text-slate-950"
                >
                  Login
                </Link>
              )}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
