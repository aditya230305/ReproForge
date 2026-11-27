"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  Bell,
  Plus,
  ChevronDown,
  Check,
  Building2,
  Sparkles,
  Command,
  X,
  FileCode2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { MOCK_INVESTIGATIONS } from "@/lib/mockData";

export function TopNav() {
  const router = useRouter();
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);
  const [selectedWorkspace, setSelectedWorkspace] = useState("Acme Production");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const workspaces = [
    { id: "ws-1", name: "Acme Production", env: "production", incidents: 6 },
    { id: "ws-2", name: "Staging Pipeline", env: "staging", incidents: 2 },
    { id: "ws-3", name: "Internal Dev Core", env: "development", incidents: 0 },
  ];

  // Cmd+K listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setSearchOpen(false);
        setWorkspaceMenuOpen(false);
        setNotificationsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const filteredSearchResults = searchQuery.trim()
    ? MOCK_INVESTIGATIONS.filter(
        (inv) =>
          inv.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          inv.failingModule.toLowerCase().includes(searchQuery.toLowerCase()) ||
          inv.errorType.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : MOCK_INVESTIGATIONS.slice(0, 4);

  return (
    <>
      <header className="h-16 border-b border-[#1e2235] bg-[#0c0d14]/90 backdrop-blur-md px-6 flex items-center justify-between z-20">
        {/* Left: Workspace Selector */}
        <div className="flex items-center gap-4">
          <div className="relative">
            <button
              onClick={() => setWorkspaceMenuOpen(!workspaceMenuOpen)}
              className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-[#141724] border border-[#22283d] hover:border-indigo-500/40 text-xs font-medium text-slate-200 transition-all shadow-sm"
            >
              <Building2 className="w-3.5 h-3.5 text-indigo-400" />
              <span>{selectedWorkspace}</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {workspaceMenuOpen && (
              <div className="absolute left-0 mt-2 w-64 rounded-xl bg-[#121522] border border-[#252b42] shadow-2xl p-1.5 z-50">
                <div className="px-2.5 py-1.5 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                  Select Workspace
                </div>
                {workspaces.map((ws) => (
                  <button
                    key={ws.id}
                    onClick={() => {
                      setSelectedWorkspace(ws.name);
                      setWorkspaceMenuOpen(false);
                    }}
                    className={cn(
                      "w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs transition-colors",
                      selectedWorkspace === ws.name
                        ? "bg-indigo-600/20 text-indigo-300 font-medium"
                        : "text-slate-300 hover:bg-[#1a1f33]"
                    )}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <span className="w-2 h-2 rounded-full bg-indigo-500" />
                      <span className="truncate">{ws.name}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-mono text-slate-400">
                        {ws.incidents} active
                      </span>
                      {selectedWorkspace === ws.name && (
                        <Check className="w-3.5 h-3.5 text-indigo-400" />
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Center / Right: Global Search & Actions */}
        <div className="flex items-center gap-3">
          {/* Global Search Bar Button */}
          <button
            onClick={() => setSearchOpen(true)}
            className="flex items-center justify-between gap-3 px-3 py-1.5 w-64 rounded-xl bg-[#121522] border border-[#202538] hover:border-indigo-500/40 text-xs text-slate-400 transition-all group"
          >
            <div className="flex items-center gap-2 truncate">
              <Search className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-400 transition-colors" />
              <span className="truncate">Search investigations, logs...</span>
            </div>
            <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono font-medium rounded bg-[#1a1f33] text-slate-300 border border-[#2a3048]">
              <Command className="w-2.5 h-2.5" /> K
            </kbd>
          </button>

          {/* Notifications Button */}
          <div className="relative">
            <button
              onClick={() => setNotificationsOpen(!notificationsOpen)}
              className="relative p-2 rounded-xl text-slate-400 hover:text-white bg-[#121522] border border-[#202538] hover:border-[#2a3350] transition-colors"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
            </button>

            {notificationsOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-xl bg-[#121522] border border-[#252b42] shadow-2xl p-3 z-50">
                <div className="flex items-center justify-between pb-2 border-b border-[#202538] mb-2">
                  <span className="text-xs font-semibold text-white">Notifications</span>
                  <span className="text-[10px] text-indigo-400">Mark all read</span>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="p-2 rounded-lg bg-[#181d2f] border border-[#242b44]">
                    <div className="flex items-center gap-1.5 text-indigo-300 font-medium text-[11px] mb-0.5">
                      <Sparkles className="w-3 h-3 text-indigo-400" />
                      Root Cause Identified
                    </div>
                    <p className="text-[11px] text-slate-300 line-clamp-2">
                      inv-901: AsyncSession leak verified on client disconnect scenario.
                    </p>
                    <span className="text-[10px] text-slate-400 mt-1 block">15m ago</span>
                  </div>
                  <div className="p-2 rounded-lg bg-[#181d2f] border border-[#242b44]">
                    <div className="flex items-center gap-1.5 text-amber-300 font-medium text-[11px] mb-0.5">
                      Critical Incident Ingested
                    </div>
                    <p className="text-[11px] text-slate-300 line-clamp-2">
                      inv-902: Stripe signature replay tolerance failure.
                    </p>
                    <span className="text-[10px] text-slate-400 mt-1 block">1h ago</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* New Investigation CTA */}
          <Link
            href="/investigations/new"
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-medium shadow-md shadow-indigo-600/25 hover:shadow-indigo-600/40 transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Investigation</span>
          </Link>
        </div>
      </header>

      {/* Global Search Dialog Modal (Cmd+K) */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-xl rounded-2xl bg-[#11131c] border border-[#2a3048] shadow-2xl overflow-hidden">
            {/* Search Input Bar */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#202538]">
              <Search className="w-4 h-4 text-indigo-400 flex-shrink-0" />
              <input
                type="text"
                autoFocus
                placeholder="Search investigations by title, module, or error category..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-transparent text-sm text-slate-200 placeholder:text-slate-400 focus:outline-none"
              />
              <button
                onClick={() => setSearchOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-[#1a1f33]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search Results List */}
            <div className="max-h-80 overflow-y-auto p-2 space-y-1">
              <div className="px-3 py-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                {searchQuery.trim() ? "Search Results" : "Recent Investigations"}
              </div>

              {filteredSearchResults.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  No investigations matching &quot;{searchQuery}&quot;
                </div>
              ) : (
                filteredSearchResults.map((inv) => (
                  <button
                    key={inv.id}
                    onClick={() => {
                      setSearchOpen(false);
                      router.push(`/investigations/${inv.id}`);
                    }}
                    className="w-full flex items-start gap-3 p-2.5 rounded-xl hover:bg-[#1a1f33] text-left transition-colors group"
                  >
                    <div className="p-2 rounded-lg bg-[#181d2f] text-indigo-400 group-hover:text-indigo-300 flex-shrink-0 border border-[#252b42]">
                      <FileCode2 className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-xs font-medium text-slate-200 group-hover:text-indigo-300 truncate">
                          {inv.title}
                        </span>
                        <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                          {inv.errorType}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-400 font-mono">
                        <span>{inv.failingModule}</span>
                        <span>•</span>
                        <span className="text-emerald-400">{inv.confidence}% confidence</span>
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>

            {/* Footer with Hint */}
            <div className="px-4 py-2 bg-[#0c0d14] border-t border-[#1e2235] flex items-center justify-between text-[11px] text-slate-400">
              <span>Use ↑ / ↓ to navigate, ESC to close</span>
              <span className="font-mono text-indigo-400">ReproForge Search Engine</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
