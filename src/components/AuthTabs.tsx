"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function AuthTabs() {
  const path = usePathname();

  return (
    <div className="mb-6 flex justify-center sm:mb-8">
      <div className="inline-flex rounded-full border border-white/10 bg-slate-950/70 p-1">
        <Link
          href="/login"
          className={`rounded-full px-6 py-2 text-sm font-semibold transition ${
            path === "/login"
              ? "bg-cyan-300 text-slate-950"
              : "text-slate-300 hover:text-white"
          }`}
        >
          Login
        </Link>

        <Link
          href="/register"
          className={`rounded-full px-6 py-2 text-sm font-semibold transition ${
            path === "/register"
              ? "bg-cyan-300 text-slate-950"
              : "text-slate-300 hover:text-white"
          }`}
        >
          Register
        </Link>
      </div>
    </div>
  );
}
