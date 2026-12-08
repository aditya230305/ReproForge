"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { EvidenceManager } from "@/components/investigations/EvidenceManager";
import { AnalysisPanel } from "@/components/investigations/AnalysisPanel";
import { TestCaseVerificationPanel } from "@/components/investigations/TestCaseVerificationPanel";
import { useAuth } from "@/components/auth/AuthProvider";
import { api } from "@/lib/api/client";
import { formatDate } from "@/lib/utils";
import { AlertCircle, ArrowLeft, Pencil, Save, Trash2, X } from "lucide-react";

const STATUSES = [
  "open",
  "investigating",
  "hypothesized",
  "resolved",
  "closed",
];
const SEVERITIES = ["low", "medium", "high", "critical"];

export default function InvestigationDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { activeWorkspace } = useAuth();
  const [detail, setDetail] = useState({
    key: "",
    investigation: null,
    loading: true,
    error: "",
  });
  const [actionError, setActionError] = useState({ key: "", message: "" });
  const [analysisHistory, setAnalysisHistory] = useState({
    key: "",
    runs: [],
    loading: true,
    error: "",
  });
  const [analysisAction, setAnalysisAction] = useState({
    key: "",
    submitting: false,
    error: "",
  });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({
    title: "",
    description: "",
    severity: "medium",
  });
  const workspaceId = activeWorkspace?.id;
  const queryKey =
    workspaceId && typeof id === "string" ? `${workspaceId}:${id}` : "";

  useEffect(() => {
    if (!queryKey || !workspaceId || typeof id !== "string") return;
    let active = true;
    const key = queryKey;
    api.investigations
      .get(workspaceId, id)
      .then((result) => {
        if (!active) return;
        setDetail({ key, investigation: result, loading: false, error: "" });
      })
      .catch((requestError) => {
        if (active) {
          setDetail({
            key,
            investigation: null,
            loading: false,
            error: requestError.message,
          });
        }
      });

    return () => {
      active = false;
    };
  }, [queryKey, workspaceId, id]);

  useEffect(() => {
    if (!queryKey || !workspaceId || typeof id !== "string") return;
    let active = true;
    const key = queryKey;
    api.investigations
      .listAnalyses(workspaceId, id, { limit: 20 })
      .then((runs) => {
        if (active) {
          setAnalysisHistory({ key, runs, loading: false, error: "" });
        }
      })
      .catch((requestError) => {
        if (active) {
          setAnalysisHistory({
            key,
            runs: [],
            loading: false,
            error: requestError.message,
          });
        }
      });

    return () => {
      active = false;
    };
  }, [queryKey, workspaceId, id]);

  const currentDetail = detail.key === queryKey;
  const investigation = currentDetail ? detail.investigation : null;
  const loading = Boolean(queryKey) && (!currentDetail || detail.loading);
  const error =
    (actionError.key === queryKey ? actionError.message : "") ||
    (currentDetail ? detail.error : "");
  const currentAnalysisHistory = analysisHistory.key === queryKey;
  const analysisRuns = currentAnalysisHistory ? analysisHistory.runs : [];
  const analysisLoading =
    Boolean(queryKey) &&
    (!currentAnalysisHistory || analysisHistory.loading);
  const analysisHistoryError = currentAnalysisHistory
    ? analysisHistory.error
    : "";
  const currentAnalysisAction =
    analysisAction.key === queryKey
      ? analysisAction
      : { submitting: false, error: "" };

  const analyzeCurrentInvestigation = async () => {
    if (!workspaceId || !investigation) return;
    const key = queryKey;
    setAnalysisAction({ key, submitting: true, error: "" });
    try {
      const run = await api.investigations.analyze(
        workspaceId,
        investigation.id
      );
      setAnalysisHistory((current) =>
        current.key === key
          ? {
              ...current,
              runs: [run, ...current.runs.filter((item) => item.id !== run.id)],
              loading: false,
              error: "",
            }
          : current
      );
    } catch (requestError) {
      setAnalysisAction({
        key,
        submitting: true,
        error: requestError.message,
      });
      try {
        const runs = await api.investigations.listAnalyses(
          workspaceId,
          investigation.id,
          { limit: 20 }
        );
        setAnalysisHistory((current) =>
          current.key === key
            ? { ...current, runs, loading: false, error: "" }
            : current
        );
      } catch (historyRequestError) {
        setAnalysisHistory((current) =>
          current.key === key
            ? {
                ...current,
                loading: false,
                error: historyRequestError.message,
              }
            : current
        );
      }
    } finally {
      setAnalysisAction((current) =>
        current.key === key ? { ...current, submitting: false } : current
      );
    }
  };

  const beginEdit = () => {
    if (!investigation) return;
    setDraft({
      title: investigation.title,
      description: investigation.description || "",
      severity: investigation.severity,
    });
    setEditing(true);
  };

  const updateStatus = async (status) => {
    if (!workspaceId || !investigation) return;
    setSaving(true);
    setActionError({ key: queryKey, message: "" });
    try {
      const updated = await api.investigations.update(
        workspaceId,
        investigation.id,
        { status }
      );
      setDetail((current) =>
        current.key === queryKey
          ? { ...current, investigation: updated }
          : current
      );
    } catch (requestError) {
      setActionError({ key: queryKey, message: requestError.message });
    } finally {
      setSaving(false);
    }
  };

  const saveChanges = async (event) => {
    event.preventDefault();
    if (!workspaceId || !investigation) return;
    setSaving(true);
    setActionError({ key: queryKey, message: "" });
    try {
      const updated = await api.investigations.update(
        workspaceId,
        investigation.id,
        {
          title: draft.title,
          description: draft.description || null,
          severity: draft.severity,
        }
      );
      setDetail((current) =>
        current.key === queryKey
          ? { ...current, investigation: updated }
          : current
      );
      setEditing(false);
    } catch (requestError) {
      setActionError({ key: queryKey, message: requestError.message });
    } finally {
      setSaving(false);
    }
  };

  const deleteInvestigation = async () => {
    if (
      !workspaceId ||
      !investigation ||
      !window.confirm(
        "Delete this investigation and its associated evidence? This cannot be undone."
      )
    ) {
      return;
    }

    setDeleting(true);
    setActionError({ key: queryKey, message: "" });
    try {
      await api.investigations.delete(workspaceId, investigation.id);
      router.replace("/investigations");
    } catch (requestError) {
      setActionError({ key: queryKey, message: requestError.message });
      setDeleting(false);
    }
  };

  return (
    <AppShell>
      <div className="rf-content-page mx-auto max-w-6xl space-y-5">
        <div className="flex flex-col justify-between gap-4 border-b border-[#1a1e2d] pb-4 sm:flex-row sm:items-start">
          <div className="min-w-0">
            <Link
              href="/investigations"
              className="mb-3 inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Investigations
            </Link>
            {investigation && (
              <>
                <p className="font-mono text-[11px] text-slate-500">
                  {investigation.id} · Created {formatDate(investigation.created_at)}
                </p>
                <h1 className="mt-1 break-words text-xl font-bold tracking-tight text-white sm:text-2xl">
                  {investigation.title}
                </h1>
              </>
            )}
          </div>
          {investigation && (
            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                onClick={() =>
                  editing ? setEditing(false) : beginEdit()
                }
                className="flex items-center gap-1.5 rounded-xl border border-[#252b42] bg-[#141826] px-3 py-2 text-xs text-slate-300 hover:text-white"
              >
                {editing ? <X className="h-3.5 w-3.5" /> : <Pencil className="h-3.5 w-3.5" />}
                {editing ? "Cancel edit" : "Edit"}
              </button>
              <button
                onClick={deleteInvestigation}
                disabled={deleting}
                className="flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-950/20 px-3 py-2 text-xs text-rose-200 hover:bg-rose-950/40 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {deleting ? "Deleting…" : "Delete"}
              </button>
            </div>
          )}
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
            Loading investigation…
          </div>
        ) : !investigation ? (
          <div className="rounded-2xl border border-[#1e2235] bg-[#0c0d15] p-8 text-center">
            <p className="text-sm text-slate-300">
              {error || "Investigation not found in this workspace."}
            </p>
            <Link
              href="/investigations"
              className="mt-4 inline-block text-xs text-indigo-300 hover:text-indigo-200"
            >
              Return to investigations
            </Link>
          </div>
        ) : (
          <>
            <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)]">
              <section className="rounded-2xl border border-[#1e2235] bg-[#0c0d15] p-5">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h2 className="text-sm font-semibold text-white">
                    Investigation details
                  </h2>
                  <span className="text-[10px] text-slate-500">
                    Updated {formatDate(investigation.updated_at)}
                  </span>
                </div>
                {editing ? (
                  <form onSubmit={saveChanges} className="space-y-4">
                    <label className="block text-xs text-slate-300">
                      Title
                      <input
                        required
                        minLength={1}
                        maxLength={300}
                        value={draft.title}
                        onChange={(event) =>
                          setDraft((current) => ({
                            ...current,
                            title: event.target.value,
                          }))
                        }
                        className="mt-1 block w-full rounded-lg border border-[#252b42] bg-[#10121d] px-3 py-2 text-sm text-white"
                      />
                    </label>
                    <label className="block text-xs text-slate-300">
                      Description
                      <textarea
                        rows={6}
                        maxLength={20000}
                        value={draft.description}
                        onChange={(event) =>
                          setDraft((current) => ({
                            ...current,
                            description: event.target.value,
                          }))
                        }
                        className="mt-1 block w-full rounded-lg border border-[#252b42] bg-[#10121d] px-3 py-2 text-sm text-white"
                      />
                    </label>
                    <label className="block text-xs text-slate-300">
                      Severity
                      <select
                        value={draft.severity}
                        onChange={(event) =>
                          setDraft((current) => ({
                            ...current,
                            severity: event.target.value,
                          }))
                        }
                        className="mt-1 block w-full rounded-lg border border-[#252b42] bg-[#10121d] px-3 py-2 text-sm text-white sm:w-64"
                      >
                        {SEVERITIES.map((severity) => (
                          <option key={severity} value={severity}>
                            {severity.charAt(0).toUpperCase() + severity.slice(1)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={saving}
                        className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs text-white hover:bg-indigo-500 disabled:opacity-50"
                      >
                        <Save className="h-3.5 w-3.5" />
                        {saving ? "Saving…" : "Save changes"}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="rounded-xl border border-[#252b42] bg-[#10121d] p-3">
                        <p className="text-[10px] uppercase text-slate-500">Status</p>
                        <select
                          value={investigation.status}
                          onChange={(event) => updateStatus(event.target.value)}
                          disabled={saving}
                          aria-label="Investigation status"
                          className="mt-1 w-full bg-transparent text-xs font-medium text-indigo-200 focus:outline-none"
                        >
                          {STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {status.charAt(0).toUpperCase() + status.slice(1)}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="rounded-xl border border-[#252b42] bg-[#10121d] p-3">
                        <p className="text-[10px] uppercase text-slate-500">Severity</p>
                        <p className="mt-1 text-xs font-medium capitalize text-slate-200">
                          {investigation.severity}
                        </p>
                      </div>
                      <div className="rounded-xl border border-[#252b42] bg-[#10121d] p-3">
                        <p className="text-[10px] uppercase text-slate-500">
                          Error category
                        </p>
                        <p className="mt-1 text-xs text-slate-200">
                          {investigation.error_category || "Not specified"}
                        </p>
                      </div>
                    </div>
                    <div>
                      <h3 className="mb-1 text-xs font-medium text-slate-300">
                        Description
                      </h3>
                      <p className="whitespace-pre-wrap rounded-xl border border-[#1e2235] bg-[#080a11] p-4 text-xs leading-relaxed text-slate-300">
                        {investigation.description || "No description provided."}
                      </p>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Evidence-grounded analysis is available below. Suggested
                      fixes are advisory; generated patches and tests are not
                      implemented.
                    </p>
                  </div>
                )}
              </section>

              <aside className="space-y-4">
                <div className="rounded-2xl border border-[#1e2235] bg-[#0c0d15] p-5">
                  <h2 className="text-sm font-semibold text-white">Record information</h2>
                  <dl className="mt-4 space-y-3 text-xs">
                    <div>
                      <dt className="text-slate-500">Workspace</dt>
                      <dd className="mt-0.5 text-slate-200">
                        {activeWorkspace?.name || "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Created by</dt>
                      <dd className="mt-0.5 break-all font-mono text-[10px] text-slate-300">
                        {investigation.created_by_user_id}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Created</dt>
                      <dd className="mt-0.5 text-slate-200">
                        {formatDate(investigation.created_at)}
                      </dd>
                    </div>
                  </dl>
                </div>
                <div className="rounded-2xl border border-[#1e2235] bg-[#0c0d15] p-5">
                  <h2 className="text-sm font-semibold text-white">Current API scope</h2>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">
                    Investigation and evidence records are requested using this
                    workspace ID. The backend enforces membership and role
                    permissions for every operation.
                  </p>
                </div>
              </aside>
            </div>

            <EvidenceManager
              workspaceId={activeWorkspace.id}
              investigationId={investigation.id}
            />
            <AnalysisPanel
              runs={analysisRuns}
              loading={analysisLoading}
              historyError={analysisHistoryError}
              actionError={currentAnalysisAction.error}
              submitting={currentAnalysisAction.submitting}
              onAnalyze={analyzeCurrentInvestigation}
            />
            <TestCaseVerificationPanel
              workspaceId={activeWorkspace.id}
              investigationId={investigation.id}
              refreshToken={analysisRuns[0]?.id || ""}
            />
          </>
        )}
      </div>
    </AppShell>
  );
}
