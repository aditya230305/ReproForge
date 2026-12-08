"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { useAuth } from "@/components/auth/AuthProvider";
import { api } from "@/lib/api/client";
import { AlertCircle, BarChart3 } from "lucide-react";

const STATUSES = ["open", "investigating", "hypothesized", "resolved", "closed"];
const SEVERITIES = ["critical", "high", "medium", "low"];

function CountList({ title, labels, counts }) {
  return (
    <section className="rounded-2xl border border-[#1e2235] bg-[#0c0d15] p-5">
      <h2 className="text-sm font-semibold text-white">{title}</h2>
      <div className="mt-4 space-y-3">
        {labels.map((label) => (
          <div key={label} className="flex items-center justify-between gap-4 text-xs">
            <span className="capitalize text-slate-300">{label.replaceAll("_", " ")}</span>
            <span className="font-mono text-slate-400">{counts[label] || 0}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function AnalyticsPage() {
  const { activeWorkspace } = useAuth();
  const [query, setQuery] = useState({
    key: "",
    summary: null,
    loading: true,
    error: "",
  });
  const workspaceId = activeWorkspace?.id;

  useEffect(() => {
    if (!workspaceId) return;
    let active = true;
    const key = workspaceId;
    api.analytics
      .summary(workspaceId)
      .then((summary) => {
        if (active) {
          setQuery({ key, summary, loading: false, error: "" });
        }
      })
      .catch((requestError) => {
        if (active) {
          setQuery({
            key,
            summary: null,
            loading: false,
            error: requestError.message,
          });
        }
      });

    return () => {
      active = false;
    };
  }, [workspaceId]);

  const currentQuery = query.key === workspaceId;
  const summary = currentQuery ? query.summary : null;
  const loading =
    Boolean(workspaceId) && (!currentQuery || query.loading);
  const error = currentQuery ? query.error : "";

  const statusCounts =
    summary?.by_status || Object.fromEntries(STATUSES.map((status) => [status, 0]));
  const severityCounts =
    summary?.by_severity ||
    Object.fromEntries(SEVERITIES.map((severity) => [severity, 0]));
  const categoryCounts = Object.entries(summary?.by_error_category || {}).sort(
    ([left], [right]) => left.localeCompare(right)
  );

  return (
    <AppShell>
      <div className="rf-content-page mx-auto max-w-7xl space-y-6">
        <div className="border-b border-[#1a1e2d] pb-4">
          <div className="mb-1 flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-indigo-400" />
            <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
              Workspace Analytics
            </h1>
          </div>
          <p className="text-xs text-slate-400">
            Aggregates are calculated across all investigation records in{" "}
            {activeWorkspace?.name || "the active workspace"} by PostgreSQL.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-950/20 p-3 text-xs text-rose-200"
          >
            <AlertCircle className="h-4 w-4" />
            {error}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#1e2235] bg-[#0c0d15] p-5">
            <p className="text-xs text-slate-400">Total investigations</p>
            <p className="mt-2 font-mono text-3xl font-bold text-white">
              {loading ? "…" : summary?.total_investigations ?? "—"}
            </p>
          </div>
          <div className="rounded-2xl border border-[#1e2235] bg-[#0c0d15] p-5">
            <p className="text-xs text-slate-400">Active records</p>
            <p className="mt-2 font-mono text-3xl font-bold text-indigo-300">
              {loading ? "…" : summary?.active_investigations ?? "—"}
            </p>
          </div>
          <div className="rounded-2xl border border-[#1e2235] bg-[#0c0d15] p-5">
            <p className="text-xs text-slate-400">Resolved records</p>
            <p className="mt-2 font-mono text-3xl font-bold text-emerald-300">
              {loading ? "…" : summary?.resolved_investigations ?? "—"}
            </p>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <CountList
            title="Status distribution"
            labels={STATUSES}
            counts={statusCounts}
          />
          <CountList
            title="Severity distribution"
            labels={SEVERITIES}
            counts={severityCounts}
          />
        </div>

        <CountList
          title="Error category distribution"
          labels={categoryCounts.map(([category]) => category)}
          counts={Object.fromEntries(categoryCounts)}
        />

        <p className="text-[11px] text-slate-500">
          Activity trends, mean time to resolution, analysis accuracy, and code
          module aggregates are not available from the current API.
        </p>
      </div>
    </AppShell>
  );
}
