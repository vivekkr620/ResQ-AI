"use client";

import { Bell, Shield } from "lucide-react";

export default function DashboardNavbar() {
  return (
    <nav className="w-full flex items-center justify-between px-6 py-4 border-b border-white/10 bg-[#060B16]/90 backdrop-blur-xl sticky top-0 z-50">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-red-600 flex items-center justify-center text-white font-bold">
          🚨
        </div>

        <h1 className="text-2xl font-bold text-white">ResQ</h1>
      </div>

      <div className="hidden md:flex items-center gap-10 text-gray-300">
        <button className="text-white border-b-2 border-blue-500 pb-1">
          Dashboard
        </button>

        <button className="hover:text-white transition">Incidents</button>

        <button className="hover:text-white transition">Volunteers</button>

        <button className="hover:text-white transition">Analytics</button>
      </div>

      <div className="flex items-center gap-4">
        <Bell className="text-white cursor-pointer" />

        <div className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-xl bg-[#101827] border border-white/10 text-white">
          <Shield size={18} />
          Command Center
        </div>
      </div>
    </nav>
  );
}
