"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Search,
  ArrowUpRight,
  Filter,
  CheckCircle2,
  Clock,
  AlertOctagon,
  Sparkles,
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";

export function RecentInvestigationsTable({
  investigations: initialInvestigations,
}) {
  const [search, setSearch] = useState("");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [investigations, setInvestigations] = useState(initialInvestigations);

  const filtered = investigations.filter((item) => {
    const matchesSearch =
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.failingModule.toLowerCase().includes(search.toLowerCase()) ||
      item.errorType.toLowerCase().includes(search.toLowerCase());
    const matchesSeverity = severityFilter === "all" || item.severity === severityFilter;
    const matchesStatus = statusFilter === "all" || item.status === statusFilter;
    return matchesSearch && matchesSeverity && matchesStatus;
  });

  const toggleResolve = (id, e) => {
    e.preventDefault();
    e.stopPropagation();
    setInvestigations((prev) =>
      prev.map((inv) =>
        inv.id === id
          ? {
              ...inv,
              status: inv.status === "resolved" ? "investigating" : "resolved",
            }
          : inv
      )
    );
  };

  const getSeverityBadge = (severity) => {
    switch (severity) {
      case "critical":
        return "bg-rose-500/10 text-rose-400 border-rose-500/30";
      case "high":
        return "bg-amber-500/10 text-amber-400 border-amber-500/30";
      case "medium":
        return "bg-indigo-500/10 text-indigo-400 border-indigo-500/30";
      case "low":
        return "bg-slate-500/10 text-slate-400 border-slate-500/30";
      default:
        return "bg-slate-500/10 text-slate-400 border-slate-500/30";
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "resolved":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <CheckCircle2 className="w-3 h-3" /> Resolved
          </span>
        );
      case "hypothesized":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
            <Sparkles className="w-3 h-3" /> Hypothesized
          </span>
        );
      case "investigating":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <Clock className="w-3 h-3 animate-spin" /> In Progress
          </span>
        );
      case "open":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-slate-500/10 text-slate-400 border border-slate-500/20">
            <AlertOctagon className="w-3 h-3" /> Queued
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-3">
      {/* Search & Filters Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1 max-w-sm">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Filter by title, module, error category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-[#121522] border border-[#1e2335] text-xs text-slate-200 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500/50"
          />
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 text-slate-400 text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span>Severity:</span>
          </div>
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="bg-[#121522] border border-[#1e2335] rounded-lg text-xs text-slate-300 px-2 py-1 focus:outline-none"
          >
            <option value="all">All Severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-[#121522] border border-[#1e2335] rounded-lg text-xs text-slate-300 px-2 py-1 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="investigating">In Progress</option>
            <option value="hypothesized">Hypothesized</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>
      </div>

      {/* Table Container */}
      <div className="rounded-2xl border border-[#1e2235] bg-[#0c0d15] overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#1e2235] bg-[#10121d] text-slate-400 font-medium">
                <th className="py-3 px-4">Investigation Title &amp; Error</th>
                <th className="py-3 px-4">Failing Target</th>
                <th className="py-3 px-4">Severity</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Confidence</th>
                <th className="py-3 px-4">Ingested</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#181b29]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No investigations match current filter criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((inv) => (
                  <tr
                    key={inv.id}
                    className="hover:bg-[#121522]/80 transition-colors group cursor-pointer"
                  >
                    <td className="py-3.5 px-4 max-w-xs sm:max-w-md">
                      <Link href={`/investigations/${inv.id}`} className="block">
                        <div className="font-medium text-slate-200 group-hover:text-indigo-300 transition-colors line-clamp-1">
                          {inv.title}
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                            {inv.errorType}
                          </span>
                          <span className="text-[11px] text-slate-400 font-mono truncate">
                            {inv.framework}
                          </span>
                        </div>
                      </Link>
                    </td>

                    <td className="py-3.5 px-4 font-mono text-slate-300">
                      <div className="text-indigo-300 truncate max-w-[180px]">
                        {inv.failingFunction}()
                      </div>
                      <div className="text-[10px] text-slate-400 truncate max-w-[180px]">
                        {inv.failingModule}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded text-[10px] font-mono uppercase border",
                          getSeverityBadge(inv.severity)
                        )}
                      >
                        {inv.severity}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">{getStatusBadge(inv.status)}</td>

                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 bg-[#1a1f33] rounded-full overflow-hidden">
                          <div
                            className={cn(
                              "h-full rounded-full",
                              inv.confidence >= 90
                                ? "bg-emerald-400"
                                : inv.confidence >= 75
                                ? "bg-indigo-400"
                                : "bg-amber-400"
                            )}
                            style={{ width: `${inv.confidence}%` }}
                          />
                        </div>
                        <span className="font-mono text-[11px] text-slate-300">
                          {inv.confidence}%
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-slate-400 text-[11px] whitespace-nowrap">
                      {formatDate(inv.createdAt)}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={(e) => toggleResolve(inv.id, e)}
                          title={inv.status === "resolved" ? "Reopen investigation" : "Mark as resolved"}
                          className="px-2 py-1 rounded-lg text-[11px] text-slate-400 hover:text-white bg-[#151928] hover:bg-[#1f243b] border border-[#232940] transition-colors"
                        >
                          {inv.status === "resolved" ? "Reopen" : "Resolve"}
                        </button>
                        <Link
                          href={`/investigations/${inv.id}`}
                          className="p-1 rounded-lg text-slate-400 hover:text-indigo-300 hover:bg-[#151928] transition-colors"
                          title="View investigation report"
                        >
                          <ArrowUpRight className="w-4 h-4" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
