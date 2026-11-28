"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Search } from "lucide-react";
import { formatDate } from "@/lib/utils";

const STATUSES = [
  ["open", "Open"],
  ["investigating", "Investigating"],
  ["hypothesized", "Hypothesized"],
  ["resolved", "Resolved"],
  ["closed", "Closed"],
];

const SEVERITIES = ["critical", "high", "medium", "low"];

function badgeColor(severity) {
  switch (severity) {
    case "critical":
      return "text-rose-300 border-rose-500/30 bg-rose-500/10";
    case "high":
      return "text-amber-300 border-amber-500/30 bg-amber-500/10";
    case "medium":
      return "text-indigo-300 border-indigo-500/30 bg-indigo-500/10";
    default:
      return "text-slate-300 border-slate-500/30 bg-slate-500/10";
  }
}

export function RecentInvestigationsTable({
  investigations = [],
  onStatusChange,
  statusSavingId,
  statusFilter,
  onStatusFilterChange,
  severityFilter,
  onSeverityFilterChange,
  showFilters = true,
  showSearch = true,
  maxRows,
}) {
  const [search, setSearch] = useState("");
  const filtered = investigations.filter((item) => {
    const query = search.trim().toLowerCase();
    return (
      !query ||
      [item.title, item.description, item.error_category]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(query))
    );
  });
  const rows = maxRows ? filtered.slice(0, maxRows) : filtered;

  return (
    <div className="space-y-3">
      {showFilters && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          {showSearch && (
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search this page by title, description, or category"
                aria-label="Search investigations on this page"
                className="w-full rounded-xl border border-[#1e2335] bg-[#121522] py-2 pl-9 pr-3 text-xs text-slate-200 placeholder:text-slate-500 focus:border-indigo-500/50 focus:outline-none"
              />
            </div>
          )}
          <select
            value={severityFilter || "all"}
            onChange={(event) => onSeverityFilterChange?.(event.target.value)}
            aria-label="Filter by severity"
            className="rounded-lg border border-[#1e2335] bg-[#121522] px-2 py-2 text-xs text-slate-300"
          >
            <option value="all">All severities</option>
            {SEVERITIES.map((severity) => (
              <option key={severity} value={severity}>
                {severity.charAt(0).toUpperCase() + severity.slice(1)}
              </option>
            ))}
          </select>
          <select
            value={statusFilter || "all"}
            onChange={(event) => onStatusFilterChange?.(event.target.value)}
            aria-label="Filter by status"
            className="rounded-lg border border-[#1e2335] bg-[#121522] px-2 py-2 text-xs text-slate-300"
          >
            <option value="all">All statuses</option>
            {STATUSES.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-[#1e2235] bg-[#0c0d15] shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#1e2235] bg-[#10121d] text-slate-400">
                <th className="px-4 py-3 font-medium">Investigation</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Severity</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Created</th>
                <th className="px-4 py-3 text-right font-medium">Open</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#181b29]">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    {investigations.length === 0
                      ? "No investigations in this workspace yet."
                      : "No investigations match this search."}
                  </td>
                </tr>
              ) : (
                rows.map((item) => (
                  <tr
                    key={item.id}
                    className="transition-colors hover:bg-[#121522]/80"
                  >
                    <td className="max-w-md px-4 py-3.5">
                      <Link
                        href={`/investigations/${item.id}`}
                        className="block font-medium text-slate-200 hover:text-indigo-300"
                      >
                        <span className="line-clamp-1">{item.title}</span>
                      </Link>
                      {item.description && (
                        <p className="mt-1 line-clamp-1 text-[11px] text-slate-500">
                          {item.description}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-slate-300">
                      {item.error_category || "—"}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded border px-2 py-0.5 font-mono text-[10px] uppercase ${badgeColor(item.severity)}`}
                      >
                        {item.severity}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <select
                        value={item.status}
                        onChange={(event) =>
                          onStatusChange?.(item.id, event.target.value)
                        }
                        disabled={!onStatusChange || statusSavingId === item.id}
                        aria-label={`Update status for ${item.title}`}
                        className="rounded-lg border border-[#252b42] bg-[#121522] px-2 py-1 text-[11px] text-slate-300 disabled:opacity-60"
                      >
                        {STATUSES.map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-[11px] text-slate-400">
                      {formatDate(item.created_at)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Link
                        href={`/investigations/${item.id}`}
                        className="inline-flex rounded-lg p-1 text-slate-400 transition-colors hover:bg-[#151928] hover:text-indigo-300"
                        aria-label={`Open ${item.title}`}
                      >
                        <ArrowUpRight className="h-4 w-4" />
                      </Link>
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
