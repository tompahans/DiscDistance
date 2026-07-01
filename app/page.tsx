"use client";

import dynamic from "next/dynamic";

const Dashboard = dynamic(() => import("../components/Dashboard"), {
  ssr: false,
  loading: () => (
    <div className="flex h-screen w-screen bg-zinc-950 items-center justify-center text-zinc-400 font-sans">
      <div className="flex flex-col items-center gap-3.5">
        {/* Pulsing golf disc loading effect */}
        <div className="relative flex items-center justify-center w-12 h-12">
          <div className="absolute inset-0 rounded-full border-4 border-zinc-800 border-t-teal-400 animate-spin"></div>
          <div className="w-5 h-5 rounded-full bg-teal-500/20 border border-teal-500 animate-pulse"></div>
        </div>
        <span className="text-xs font-black tracking-widest text-zinc-500 uppercase animate-pulse">
          Launching Distance Tracker...
        </span>
      </div>
    </div>
  ),
});

export default function Home() {
  return <Dashboard />;
}
