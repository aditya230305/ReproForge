"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, BookOpen, Boxes, ChartNoAxesCombined, CirclePlus, Search, Settings2 } from "lucide-react";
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
  const initials = (user?.full_name || user?.email || "R")
    .split(/\s+|@/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join("");

  return (
    <aside className="border-b border-[#30312c] bg-[#191a17] px-4 py-3 md:flex md:min-h-screen md:w-[248px] md:flex-col md:border-b-0 md:border-r md:px-3 md:py-5">
      <Link href="/dashboard" className="flex items-center gap-3 px-2 py-1.5">
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#c7ef71] text-sm font-bold text-[#222817]">R</span>
        <span className="min-w-0"><span className="block text-sm font-semibold tracking-tight">ReproForge</span><span className="mt-0.5 block text-[11px] text-[#9b9c91]">Engineering workspace</span></span>
      </Link>

      <div className="mt-5 flex gap-1 overflow-x-auto pb-1 md:mt-9 md:flex-col md:overflow-visible">
        <p className="hidden px-3 pb-2 text-[10px] font-semibold uppercase tracking-[.15em] text-[#77786e] md:block">Workspace</p>
        {items.map(({ name, href, icon: Icon }) => {
          const active = pathname === href || (href !== "/dashboard" && pathname.startsWith(href));
          return <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] transition-colors ${active ? "bg-[#c7ef71] font-medium text-[#222817]" : "text-[#aaa99f] hover:bg-[#252620] hover:text-[#eeeee8]"}`}>
            <Icon size={17} strokeWidth={1.8} /><span>{name}</span>
          </Link>;
        })}
      </div>

      <div className="mt-5 hidden rounded-lg border border-[#30312c] bg-[#20211d] p-3 md:mt-auto md:block">
        <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[.12em] text-[#77786e]"><Boxes size={13} /> Current workspace</div>
        <p className="mt-2 truncate text-sm font-medium">{activeWorkspace?.name || "No workspace selected"}</p>
      </div>

      <Link href="/settings" className={`mt-2 hidden items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] md:flex ${pathname === "/settings" ? "bg-[#252620] text-[#eeeee8]" : "text-[#aaa99f] hover:bg-[#252620] hover:text-[#eeeee8]"}`}><Settings2 size={17} /> Settings</Link>
      <div className="mt-3 hidden items-center gap-3 border-t border-[#30312c] px-2 pt-4 md:flex">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[#41423b] bg-[#252620] text-xs font-semibold">{initials}</span>
        <span className="min-w-0"><span className="block truncate text-xs font-medium">{user?.full_name || "Account"}</span><span className="mt-0.5 block truncate text-[11px] text-[#9b9c91]">{user?.email}</span></span>
      </div>
    </aside>
  );
}
