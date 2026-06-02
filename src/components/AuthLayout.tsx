"use client";

import type { ReactNode } from "react";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function AuthLayout({ children }: { children: ReactNode }) {
  const path = usePathname();
  const isLogin = path === "/login";
  const isRegister = path === "/register";

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#040712] px-4 py-10 sm:py-14">
      <div className="absolute inset-0">
        <div className="absolute -left-40 -top-40 h-104 w-104 rounded-full bg-cyan-500/18 blur-3xl" />
        <div className="absolute -right-40 top-24 h-96 w-96 rounded-full bg-blue-700/18 blur-3xl" />
        <div className="absolute -bottom-40 left-1/3 h-80 w-80 rounded-full bg-red-500/10 blur-3xl" />
      </div>

      <div className="relative mx-auto flex min-h-[calc(100vh-5rem)] max-w-[92rem] items-center justify-center">
        <div className="grid w-full gap-7 lg:grid-cols-[1fr_1.05fr]">
          <div className="hidden rounded-4xl border border-white/10 bg-white/6 p-10 backdrop-blur-2xl xl:block">
            <p className="text-sm uppercase tracking-[0.32em] text-cyan-200/75">
              ResQ access
            </p>
            <h1 className="mt-5 font-heading text-5xl leading-tight text-white">
              Secure access to the disaster response command network.
            </h1>
            <p className="mt-6 text-lg leading-9 text-slate-300">
              Sign in as a citizen, volunteer, or authority operator to access
              live alerts, reporting tools, dispatch coordination, and offline
              field workflows.
            </p>

            <div className="mt-8 space-y-4">
              {[
                "Live command feed and operational analytics",
                "Geolocated SOS broadcast and volunteer matching",
                "Offline-first incident capture and recovery",
              ].map((item) => (
                <div
                  key={item}
                  className="rounded-3xl border border-white/10 bg-slate-950/55 px-5 py-4 text-base text-slate-200"
                >
                  {item}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-4xl border border-white/10 bg-white/6 p-7 shadow-[0_24px_90px_rgba(2,6,23,0.4)] backdrop-blur-2xl sm:p-9">
            <div className="flex items-center justify-between gap-4">
              <Link href="/" className="font-heading text-3xl text-white">
                ResQ
              </Link>
              <div className="flex items-center gap-2 text-base">
                <Link
                  href="/login"
                  className={`rounded-full px-5 py-2.5 transition ${
                    isLogin
                      ? "bg-cyan-300 text-slate-950"
                      : "bg-white/6 text-slate-300"
                  }`}
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className={`rounded-full px-5 py-2.5 transition ${
                    isRegister
                      ? "bg-cyan-300 text-slate-950"
                      : "bg-white/6 text-slate-300"
                  }`}
                >
                  Register
                </Link>
              </div>
            </div>

            <div className="mt-8">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
