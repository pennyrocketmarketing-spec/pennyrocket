"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Calendar, Code2, LayoutDashboard, Phone, Settings, Users } from "lucide-react";
import { Logo } from "@/components/site/Logo";
import { cn } from "@/lib/format";
import { useWorkspace } from "./workspace";

const links = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/calls", label: "Call logs", icon: Phone },
  { href: "/dashboard/appointments", label: "Appointments", icon: Calendar },
  { href: "/dashboard/settings", label: "Receptionist", icon: Settings },
  { href: "/dashboard/widget", label: "Widget & API", icon: Code2 },
  { href: "/dashboard/leads", label: "Sales leads", icon: Users },
];

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { data, setActiveId } = useWorkspace();
  const owner = !data?.user || data.user.role === "owner";

  return (
    <div className="min-h-screen bg-[#F4F7FF] md:grid md:grid-cols-[240px_1fr]">
      <aside className="bg-[#00164D] text-white md:min-h-screen">
        <div className="flex items-center justify-between px-4 py-5">
          <Link href="/" aria-label="PennyRocket home"><Logo light /></Link>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-4 md:block md:space-y-1">
          {links.filter((link) => owner || link.href !== "/dashboard/leads").map((link) => {
            const active = path === link.href;
            const Icon = link.icon;
            return (
              <Link key={link.href} href={link.href} className={cn("flex shrink-0 items-center gap-2 rounded-2xl px-3 py-2 text-sm font-semibold", active ? "bg-white/15" : "text-white/75 hover:bg-white/10")}>
                <Icon size={16} /> {link.label}
              </Link>
            );
          })}
        </nav>
        <div className="hidden px-4 pb-6 md:block">
          {data?.active ? (
            <label className="block text-xs font-semibold text-white/70">
              Workspace
              <select
                className="mt-1 w-full rounded-xl bg-white/10 px-2 py-2 text-sm text-white"
                value={data.active.id}
                onChange={(event) => setActiveId(event.target.value)}
              >
                {data.receptionists.map((item) => (
                  <option key={item.id} value={item.id} className="text-navy">{item.businessName}</option>
                ))}
              </select>
            </label>
          ) : null}
          <button
            type="button"
            className="mt-4 text-xs font-semibold text-white/70"
            onClick={async () => {
              await fetch("/api/auth/signout", { method: "POST" });
              window.location.href = "/";
            }}
          >
            Sign out
          </button>
        </div>
      </aside>
      <div>
        <main id="main" className="mx-auto max-w-6xl px-4 py-6 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
