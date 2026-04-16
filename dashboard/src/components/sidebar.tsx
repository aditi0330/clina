"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  PhoneIncoming,
  Settings,
  BookOpen,
  LogOut,
  Mic,
} from "lucide-react";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/dashboard/calls", label: "Call log", icon: PhoneIncoming },
  { href: "/dashboard/test-call", label: "Test call", icon: Mic },
  { href: "/dashboard/knowledge-base", label: "Knowledge base", icon: BookOpen },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-[260px] bg-white/40 backdrop-blur-xl border-r border-white/50 flex flex-col z-40">
      {/* Logo */}
      <div className="h-16 flex items-center px-6 border-b border-white/40">
        <Link
          href="/"
          className="text-xl font-bold tracking-tight bg-gradient-to-r from-accent-blue to-accent-lavender bg-clip-text text-transparent"
        >
          Clina
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map(({ href, label, icon: Icon }) => {
          const isActive =
            href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                isActive
                  ? "bg-accent-blue-soft text-accent-blue"
                  : "text-text-secondary hover:bg-neutral-50 hover:text-text-primary"
              }`}
            >
              <Icon className="h-[18px] w-[18px]" />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Bottom — clinic info */}
      <div className="px-3 pb-4 space-y-2">
        <div className="rounded-xl bg-white/30 backdrop-blur-sm border border-white/40 p-3">
          <p className="text-sm font-semibold text-text-primary truncate">
            Bright Smile Dental
          </p>
          <p className="text-xs text-text-tertiary mt-0.5">Austin, TX</p>
        </div>
        <button className="flex items-center gap-2 px-3 py-2 w-full rounded-xl text-sm text-text-tertiary hover:text-text-secondary hover:bg-neutral-50 transition-colors">
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </aside>
  );
}
