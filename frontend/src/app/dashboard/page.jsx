"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { RecentInvestigationsTable } from "@/components/dashboard/RecentInvestigationsTable";
import { useAuth } from "@/components/auth/AuthProvider";
import { api } from "@/lib/api/client";
import { AlertCircle, Plus, RefreshCw } from "lucide-react";

function Metric({ label, value, note, color = "text-white" }) {
  return (
    <div className="rounded-2xl border border-[#1e2235] bg-[#0c0d15] p-4">
      <span className="text-xs text-slate-400">{label}</span>
      <div className={`mt-1 font-mono text-2xl font-bold ${color}`}>{value}</div>
      <span className="text-[10px] text-slate-500">{note}</span>
    </div>
  );
}

export default function DashboardPage() {
  const { activeWorkspace, workspaceError, refreshWorkspaces } = useAuth();
  const [query, setQuery] = useState({
    key: "",
    investigations: [],
    summary: null,
    loading: true,
    error: "",
  });
  const [actionError, setActionError] = useState({ key: "", message: "" });
  const [statusSavingId, setStatusSavingId] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const workspaceId = activeWorkspace?.id;
  const queryKey = activeWorkspace
    ? `${activeWorkspace.id}:${refreshKey}`
    : "";

  useEffect(() => {
    if (!workspaceId) return;
    let active = true;
    const key = `${workspaceId}:${refreshKey}`;
    Promise.all([
      api.investigations.list(workspaceId, { limit: 10, offset: 0 }),
      api.analytics.summary(workspaceId),
    ])
      .then(([results, summary]) => {
        if (active) {
          setQuery({
            key,
            investigations: results,
            summary,
            loading: false,
            error: "",
          });
        }
      })
      .catch((requestError) => {
        if (active) {
          setQuery({
            key,
            investigations: [],
            summary: null,
            loading: false,
            error: requestError.message,
          });
        }
      });
    return () => {
      active = false;
    };
  }, [workspaceId, refreshKey]);

  const currentQuery = query.key === queryKey;
  const investigations = currentQuery ? query.investigations : [];
  const loading =
    Boolean(activeWorkspace) && (!currentQuery || query.loading);
  const error =
    (actionError.key === queryKey ? actionError.message : "") ||
    (currentQuery ? query.error : "") ||
    workspaceError;

  const updateStatus = async (id, status) => {
    if (!activeWorkspace) return;
    setStatusSavingId(id);
    setActionError({ key: queryKey, message: "" });
    try {
      await api.investigations.update(activeWorkspace.id, id, {
        status,
      });
      setRefreshKey((current) => current + 1);
    } catch (requestError) {
      setActionError({ key: queryKey, message: requestError.message });
    } finally {
      setStatusSavingId("");
    }
  };

  const summary = currentQuery ? query.summary : null;

  return (
    <AppShell>
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col justify-between gap-4 border-b border-[#1a1e2d] pb-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
              Investigation Overview
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              {activeWorkspace?.name || "Workspace"} · metrics include every
              investigation in this workspace.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setRefreshKey((current) => current + 1)}
              disabled={loading}
              className="rounded-xl border border-[#202538] bg-[#121522] p-2 text-slate-400 transition-colors hover:text-white disabled:opacity-50"
              aria-label="Refresh investigations"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </button>
            <Link
              href="/investigations/new"
              className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-500"
            >
              <Plus className="h-3.5 w-3.5" />
              New Investigation
            </Link>
          </div>
        </div>

        {(error || workspaceError) && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-950/20 p-3 text-xs text-rose-200"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error || workspaceError}</span>
            {workspaceError && (
              <button
                onClick={refreshWorkspaces}
                className="ml-auto underline"
              >
                Retry
              </button>
            )}
          </div>
        )}

        {!activeWorkspace && !workspaceError && (
          <div className="rounded-2xl border border-[#1e2235] bg-[#0c0d15] p-6 text-sm text-slate-400">
            Loading workspace…
          </div>
        )}

        {activeWorkspace && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Metric
                label="Total investigations"
                value={loading ? "…" : summary?.total_investigations ?? "—"}
                note="Workspace-wide total"
              />
              <Metric
                label="Active"
                value={loading ? "…" : summary?.active_investigations ?? "—"}
                note="Open, investigating, or hypothesized"
                color="text-indigo-300"
              />
              <Metric
                label="Critical severity"
                value={loading ? "…" : summary?.critical_investigations ?? "—"}
                note="Across all workspace records"
                color="text-rose-300"
              />
              <Metric
                label="Resolved"
                value={loading ? "…" : summary?.resolved_investigations ?? "—"}
                note="Across all workspace records"
                color="text-emerald-300"
              />
            </div>

            {summary?.total_investigations === 0 && !loading && !error ? (
              <div className="rounded-2xl border border-[#1e2235] bg-[#0c0d15] px-6 py-12 text-center">
                <h2 className="text-base font-semibold text-white">
                  No investigations yet
                </h2>
                <p className="mt-2 text-xs text-slate-400">
                  Create an investigation to start recording its status and evidence.
                </p>
                <Link
                  href="/investigations/new"
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500"
                >
                  <Plus className="h-4 w-4" />
                  Create investigation
                </Link>
              </div>
            ) : (
              <section className="space-y-3">
                <div>
                  <h2 className="text-base font-semibold text-white">
                    Recent Investigations
                  </h2>
                  <p className="text-xs text-slate-400">
                    The status selector saves changes to this workspace.
                  </p>
                </div>
                {loading ? (
                  <div className="rounded-2xl border border-[#1e2235] bg-[#0c0d15] p-8 text-center text-xs text-slate-400">
                    Loading investigations…
                  </div>
                ) : (
                  <RecentInvestigationsTable
                    investigations={investigations}
                    onStatusChange={updateStatus}
                    statusSavingId={statusSavingId}
                    showFilters={false}
                    maxRows={10}
                  />
                )}
                {(summary?.total_investigations || 0) > investigations.length && (
                  <div className="text-right">
                    <Link
                      href="/investigations"
                      className="text-xs font-medium text-indigo-400 hover:text-indigo-300"
                    >
                      View all investigations →
                    </Link>
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
