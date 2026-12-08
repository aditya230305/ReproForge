"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { Activity, BookOpen, Boxes, ChartNoAxesCombined, CirclePlus, PanelLeftClose, PanelLeftOpen, Search, Settings2 } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";

const items = [
  { name: "Overview", href: "/dashboard", icon: Activity },
  { name: "Investigations", href: "/investigations", icon: Search },
  { name: "New investigation", href: "/investigations/new", icon: CirclePlus },
  { name: "Knowledge", href: "/knowledge", icon: BookOpen },
  { name: "Analytics", href: "/analytics", icon: ChartNoAxesCombined },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user, activeWorkspace } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const toggleCollapsed = () => setCollapsed((current) => !current);
  const initials = (user?.full_name || user?.email || "R")
    .split(/\s+|@/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join("");

  return (
    <aside className={`rf-sidebar border-b px-4 py-3 transition-[width] duration-200 md:sticky md:top-0 md:flex md:h-screen md:min-h-screen md:flex-col md:border-b-0 md:border-r md:px-3 md:py-5 ${collapsed ? "md:w-[76px]" : "md:w-[244px]"}`}>
      <div className={`flex items-center ${collapsed ? "justify-center" : "justify-between"}`}>
      <Link href="/dashboard" aria-label="ReproForge overview" className="flex items-center gap-3 px-2 py-1.5">
        <span className="rf-shell-mark grid h-9 w-9 place-items-center rounded-[10px] text-sm font-bold">R.</span>
        {!collapsed && <span className="min-w-0"><span className="block text-sm font-semibold tracking-tight">ReproForge</span><span className="rf-shell-muted mt-0.5 block text-[11px]">Engineering workspace</span></span>}
      </Link>
      <button type="button" onClick={toggleCollapsed} aria-expanded={!collapsed} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} title={collapsed ? "Expand sidebar" : "Collapse sidebar"} className="rf-theme-button hidden h-8 w-8 shrink-0 place-items-center rounded-md border md:grid">{collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}</button>
      </div>

      <div className="mt-5 flex gap-1 overflow-x-auto pb-1 md:mt-9 md:flex-col md:overflow-visible">
        {!collapsed && <p className="rf-shell-muted hidden px-3 pb-2 text-[10px] font-semibold uppercase tracking-[.15em] md:block">Workspace</p>}
        {items.map(({ name, href, icon: Icon }) => {
          const active = pathname === href || (href !== "/dashboard" && pathname.startsWith(href));
          return <Link key={href} href={href} aria-current={active ? "page" : undefined} title={collapsed ? name : undefined} className={`rf-nav-item flex shrink-0 items-center gap-3 rounded-md px-3 py-2.5 text-[13px] transition-colors ${collapsed ? "md:justify-center md:px-0" : ""} ${active ? "font-medium" : ""}`}>
            <Icon size={17} strokeWidth={1.8} /><span className={collapsed ? "md:hidden" : ""}>{name}</span>
          </Link>;
        })}
      </div>

      {!collapsed && <div className="rf-workspace-box mt-5 hidden rounded-lg border p-3 md:mt-auto md:block">
        <div className="rf-shell-muted flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[.12em]"><Boxes size={13} /> Current workspace</div>
        <p className="mt-2 truncate text-sm font-medium">{activeWorkspace?.name || "No workspace selected"}</p>
      </div>}

      <Link href="/settings" aria-current={pathname === "/settings" ? "page" : undefined} title={collapsed ? "Settings" : undefined} className={`rf-nav-item mt-2 hidden items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] md:flex ${collapsed ? "md:justify-center md:px-0" : ""}`}><Settings2 size={17} />{!collapsed && <span>Settings</span>}</Link>
      <div className={`mt-3 hidden items-center gap-3 border-t px-2 pt-4 md:flex ${collapsed ? "md:justify-center md:px-0" : ""}`}>
        <span className="rf-avatar grid h-8 w-8 shrink-0 place-items-center rounded-full border text-xs font-semibold">{initials}</span>
        {!collapsed && <span className="min-w-0"><span className="block truncate text-xs font-medium">{user?.full_name || "Account"}</span><span className="rf-shell-muted mt-0.5 block truncate text-[11px]">{user?.email}</span></span>}
      </div>
    </aside>
  );
}
