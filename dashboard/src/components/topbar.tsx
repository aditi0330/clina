"use client";

import { Search, Bell } from "lucide-react";

export function Topbar({ title }: { title: string }) {
  return (
    <header className="h-16 bg-white/40 backdrop-blur-xl border-b border-white/50 flex items-center justify-between px-8 sticky top-0 z-30">
      <h1 className="text-lg font-semibold text-text-primary">{title}</h1>

      <div className="flex items-center gap-4">
        {/* Search */}
        <div className="relative hidden md:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-tertiary" />
          <input
            type="text"
            placeholder="Search calls, patients..."
            className="w-64 rounded-full bg-white/30 backdrop-blur-sm border border-white/40 pl-9 pr-4 py-2 text-sm text-text-primary placeholder:text-text-tertiary outline-none focus:ring-2 focus:ring-accent-blue/30 transition-shadow"
          />
        </div>

        {/* Notifications */}
        <button className="relative h-9 w-9 rounded-full bg-white/30 backdrop-blur-sm border border-white/40 flex items-center justify-center hover:bg-white/50 transition-colors">
          <Bell className="h-4 w-4 text-text-secondary" />
          <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-accent-coral" />
        </button>

        {/* Avatar */}
        <div className="h-9 w-9 rounded-full bg-accent-blue-soft flex items-center justify-center text-sm font-semibold text-accent-blue">
          DS
        </div>
      </div>
    </header>
  );
}
