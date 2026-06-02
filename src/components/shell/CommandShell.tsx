import type { ReactNode } from "react";

import CommandCenterNavbar from "@/components/navigation/CommandCenterNavbar";

interface CommandShellProps {
  children: ReactNode;
}

export default function CommandShell({ children }: CommandShellProps) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#050816] text-white">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-48 top-48 h-112 w-md rounded-full bg-cyan-500/14 blur-3xl" />
        <div className="absolute right-40 top-16 h-104 w-104 rounded-full bg-blue-700/18 blur-3xl" />
        <div className="absolute bottom-56 left-1/3 h-96 w-[24rem] rounded-full bg-red-500/10 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(14,165,233,0.12),transparent_30%),linear-gradient(180deg,rgba(2,6,23,0.92),rgba(2,6,23,1))]" />
      </div>
      <div className="relative z-10">
        <CommandCenterNavbar />
        {children}
      </div>
    </div>
  );
}
