"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { RecentInvestigationsTable } from "@/components/dashboard/RecentInvestigationsTable";
import { useAuth } from "@/components/auth/AuthProvider";
import { api } from "@/lib/api/client";
import { AlertCircle, ChevronLeft, ChevronRight, Plus, SearchCode } from "lucide-react";

const PAGE_SIZE = 25;

export default function InvestigationsListPage() {
  const { activeWorkspace } = useAuth();
  const [offset, setOffset] = useState(0);
  const [statusFilter, setStatusFilter] = useState("all");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [searchDraft, setSearchDraft] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [query, setQuery] = useState({
    key: "",
    investigations: [],
    total: 0,
    loading: true,
    error: "",
  });
  const [actionError, setActionError] = useState("");
  const [statusSavingId, setStatusSavingId] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const workspaceId = activeWorkspace?.id;
  const queryKey = workspaceId
    ? `${workspaceId}:${offset}:${statusFilter}:${severityFilter}:${searchTerm}:${refreshKey}`
    : "";

  useEffect(() => {
    if (!workspaceId) return;
    let active = true;
    const key = `${workspaceId}:${offset}:${statusFilter}:${severityFilter}:${searchTerm}:${refreshKey}`;
    const filters = {
      limit: PAGE_SIZE,
      offset,
      ...(statusFilter !== "all" ? { status: statusFilter } : {}),
      ...(severityFilter !== "all" ? { severity: severityFilter } : {}),
      ...(searchTerm ? { search: searchTerm } : {}),
    };

    api.investigations
      .search(workspaceId, filters)
      .then(({ items, total }) => {
        if (active) {
          setQuery({
            key,
            investigations: items,
            total,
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
            total: 0,
            loading: false,
            error: requestError.message,
          });
        }
      });

    return () => {
      active = false;
    };
  }, [workspaceId, offset, statusFilter, severityFilter, searchTerm, refreshKey]);

  const currentQuery = query.key === queryKey;
  const investigations = currentQuery ? query.investigations : [];
  const loading =
    Boolean(workspaceId) && (!currentQuery || query.loading);
  const error =
    actionError || (currentQuery ? query.error : "");

  const changeFilter = (setter, value) => {
    setter(value);
    setOffset(0);
  };

  const submitSearch = (event) => {
    event.preventDefault();
    setSearchTerm(searchDraft.trim());
    setOffset(0);
  };

  const updateStatus = async (id, status) => {
    if (!activeWorkspace) return;
    setStatusSavingId(id);
    setActionError("");
    try {
      await api.investigations.update(activeWorkspace.id, id, { status });
      setRefreshKey((current) => current + 1);
    } catch (requestError) {
      setActionError(requestError.message);
    } finally {
      setStatusSavingId("");
    }
  };

  const total = currentQuery ? query.total : 0;
  const hasNextPage = offset + investigations.length < total;

  return (
    <AppShell>
      <div className="rf-content-page mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col justify-between gap-4 border-b border-[#1a1e2d] pb-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-1 flex items-center gap-2">
              <SearchCode className="h-5 w-5 text-indigo-400" />
              <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                Investigations
              </h1>
            </div>
            <p className="text-xs text-slate-400">
              Browse and update investigations in{" "}
              {activeWorkspace?.name || "the active workspace"}.
            </p>
          </div>
          <Link
            href="/investigations/new"
            className="flex items-center gap-1.5 self-start rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-500 sm:self-auto"
          >
            <Plus className="h-3.5 w-3.5" />
            New Investigation
          </Link>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-950/20 p-3 text-xs text-rose-200"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl border border-[#1e2235] bg-[#0c0d15] p-8 text-center text-xs text-slate-400">
            Loading investigations…
          </div>
        ) : (
          <>
            <form
              onSubmit={submitSearch}
              className="flex flex-col gap-2 sm:flex-row"
            >
              <input
                value={searchDraft}
                maxLength={200}
                onChange={(event) => setSearchDraft(event.target.value)}
                placeholder="Search title or description across this workspace"
                aria-label="Search investigations"
                className="min-w-0 flex-1 rounded-xl border border-[#252b42] bg-[#10121d] px-3 py-2 text-xs text-white placeholder:text-slate-500"
              />
              <button
                type="submit"
                className="rounded-xl border border-[#252b42] bg-[#161a28] px-4 py-2 text-xs text-slate-200 hover:text-white"
              >
                Search all
              </button>
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchDraft("");
                    setSearchTerm("");
                    setOffset(0);
                  }}
                  className="rounded-xl border border-[#252b42] px-4 py-2 text-xs text-slate-400 hover:text-white"
                >
                  Clear
                </button>
              )}
            </form>
            <p className="text-[11px] text-slate-500">
              Search runs across all records in the workspace; status and
              severity filters are applied by the backend. {total} result
              {total === 1 ? "" : "s"} match the current filters.
            </p>
            <RecentInvestigationsTable
              investigations={investigations}
              onStatusChange={updateStatus}
              statusSavingId={statusSavingId}
              statusFilter={statusFilter}
              onStatusFilterChange={(value) =>
                changeFilter(setStatusFilter, value)
              }
              severityFilter={severityFilter}
              onSeverityFilterChange={(value) =>
                changeFilter(setSeverityFilter, value)
              }
              showSearch={false}
            />
            <div className="flex items-center justify-between border-t border-[#1a1e2d] pt-4">
              <span className="text-xs text-slate-400">
                Page {offset / PAGE_SIZE + 1} · {investigations.length} of {total} records
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => setOffset((current) => Math.max(0, current - PAGE_SIZE))}
                  disabled={offset === 0}
                  className="flex items-center gap-1 rounded-lg border border-[#252b42] px-3 py-1.5 text-xs text-slate-300 disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Previous
                </button>
                <button
                  onClick={() => setOffset((current) => current + PAGE_SIZE)}
                  disabled={!hasNextPage}
                  className="flex items-center gap-1 rounded-lg border border-[#252b42] px-3 py-1.5 text-xs text-slate-300 disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
