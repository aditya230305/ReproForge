"use client";

import React, { useEffect, useState } from "react";
import { AlertCircle, ClipboardCheck, LoaderCircle } from "lucide-react";
import { api } from "@/lib/api/client";
import { formatDate } from "@/lib/utils";

const STATUS_OPTIONS = [
  ["passed", "Passed"],
  ["failed", "Failed"],
  ["blocked", "Blocked"],
  ["not_run", "Not run"],
];

export function TestCaseVerificationPanel({
  workspaceId,
  investigationId,
  refreshToken,
}) {
  const [caseState, setCaseState] = useState({
    key: "",
    items: [],
    loading: true,
    error: "",
  });
  const [drafts, setDrafts] = useState({});
  const [verificationHistory, setVerificationHistory] = useState({});
  const [historyOpen, setHistoryOpen] = useState({});
  const [submittingId, setSubmittingId] = useState("");

  const key = workspaceId && investigationId
    ? `${workspaceId}:${investigationId}`
    : "";

  useEffect(() => {
    if (!key) return;
    let active = true;
    api.investigations
      .listTestCases(workspaceId, investigationId, { limit: 100 })
      .then((items) => {
        if (active) setCaseState({ key, items, loading: false, error: "" });
      })
      .catch((error) => {
        if (active) {
          setCaseState({ key, items: [], loading: false, error: error.message });
        }
      });

    return () => {
      active = false;
    };
  }, [key, workspaceId, investigationId, refreshToken]);

  const items = caseState.key === key ? caseState.items : [];
  const loading = Boolean(key) && (caseState.key !== key || caseState.loading);
  const error = caseState.key === key ? caseState.error : "";

  const setDraftField = (testCaseId, field, value) => {
    setDrafts((current) => ({
      ...current,
      [testCaseId]: {
        status: "not_run",
        notes: "",
        environment_summary: "",
        ...current[testCaseId],
        [field]: value,
      },
    }));
  };

  const toggleHistory = async (testCaseId) => {
    if (historyOpen[testCaseId]) {
      setHistoryOpen((current) => ({ ...current, [testCaseId]: false }));
      return;
    }

    setHistoryOpen((current) => ({ ...current, [testCaseId]: true }));
    setVerificationHistory((current) => ({
      ...current,
      [testCaseId]: { ...(current[testCaseId] || {}), loading: true, error: "" },
    }));
    try {
      const { items: history } = await api.investigations.listTestCaseVerifications(
        workspaceId,
        investigationId,
        testCaseId,
        { limit: 20 }
      );
      setVerificationHistory((current) => ({
        ...current,
        [testCaseId]: { items: history, loading: false, error: "" },
      }));
    } catch (requestError) {
      setVerificationHistory((current) => ({
        ...current,
        [testCaseId]: {
          items: current[testCaseId]?.items || [],
          loading: false,
          error: requestError.message,
        },
      }));
    }
  };

  const recordVerification = async (event, testCaseId) => {
    event.preventDefault();
    const draft = drafts[testCaseId] || {
      status: "not_run",
      notes: "",
      environment_summary: "",
    };
    setSubmittingId(testCaseId);
    setVerificationHistory((current) => ({
      ...current,
      [testCaseId]: { ...(current[testCaseId] || {}), error: "" },
    }));
    try {
      const verification = await api.investigations.recordTestCaseVerification(
        workspaceId,
        investigationId,
        testCaseId,
        draft
      );
      setVerificationHistory((current) => ({
        ...current,
        [testCaseId]: {
          items: [
            verification,
            ...(current[testCaseId]?.items || []).filter(
              (item) => item.id !== verification.id
            ),
          ],
          loading: false,
          error: "",
        },
      }));
      setHistoryOpen((current) => ({ ...current, [testCaseId]: true }));
    } catch (requestError) {
      setVerificationHistory((current) => ({
        ...current,
        [testCaseId]: {
          items: current[testCaseId]?.items || [],
          loading: false,
          error: requestError.message,
        },
      }));
    } finally {
      setSubmittingId("");
    }
  };

  if (loading) {
    return (
      <section className="rounded-2xl border border-[#1e2235] bg-[#0c0d15] p-5">
        <p className="text-xs text-slate-400">Loading generated test suggestions…</p>
      </section>
    );
  }
  if (error) {
    return (
      <section className="rounded-2xl border border-[#1e2235] bg-[#0c0d15] p-5">
        <p role="alert" className="flex items-center gap-2 text-xs text-rose-300">
          <AlertCircle className="h-4 w-4" />
          Test suggestions could not be loaded: {error}
        </p>
      </section>
    );
  }
  if (!items.length) return null;

  return (
    <section className="space-y-4 rounded-2xl border border-[#1e2235] bg-[#0c0d15] p-5">
      <div>
        <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
          <ClipboardCheck className="h-4 w-4 text-indigo-400" />
          Manual verification history
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Suggestions are never executed by ReproForge. Record only outcomes you
          observed yourself, and do not include credentials in notes.
        </p>
      </div>
      <ul className="space-y-3">
        {items.map((testCase) => {
          const history = verificationHistory[testCase.id] || {};
          const draft = drafts[testCase.id] || {
            status: "not_run",
            notes: "",
            environment_summary: "",
          };
          return (
            <li
              key={testCase.id}
              className="rounded-xl border border-[#252b42] bg-[#080a11] p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-xs font-medium text-slate-200">
                    {testCase.title}
                  </h3>
                  <p className="mt-1 text-[10px] text-slate-500">
                    {testCase.language} · {testCase.test_id} · suggested, not executed
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">
                    {testCase.purpose}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleHistory(testCase.id)}
                  className="text-[11px] text-indigo-300 hover:text-indigo-200"
                >
                  {historyOpen[testCase.id] ? "Hide history" : "Show history"}
                </button>
              </div>

              <form
                onSubmit={(event) => recordVerification(event, testCase.id)}
                className="mt-4 grid gap-3 sm:grid-cols-2"
              >
                <label className="text-[11px] text-slate-400">
                  Observed outcome
                  <select
                    value={draft.status}
                    onChange={(event) =>
                      setDraftField(testCase.id, "status", event.target.value)
                    }
                    className="mt-1 block w-full rounded-lg border border-[#252b42] bg-[#10121d] px-3 py-2 text-xs text-white"
                  >
                    {STATUS_OPTIONS.map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-[11px] text-slate-400">
                  Environment summary (optional)
                  <input
                    value={draft.environment_summary}
                    maxLength={2000}
                    onChange={(event) =>
                      setDraftField(
                        testCase.id,
                        "environment_summary",
                        event.target.value
                      )
                    }
                    className="mt-1 block w-full rounded-lg border border-[#252b42] bg-[#10121d] px-3 py-2 text-xs text-white"
                  />
                </label>
                <label className="text-[11px] text-slate-400 sm:col-span-2">
                  Notes (optional)
                  <textarea
                    rows={2}
                    maxLength={10000}
                    value={draft.notes}
                    onChange={(event) =>
                      setDraftField(testCase.id, "notes", event.target.value)
                    }
                    className="mt-1 block w-full rounded-lg border border-[#252b42] bg-[#10121d] px-3 py-2 text-xs text-white"
                  />
                </label>
                <div className="flex items-center justify-between gap-3 sm:col-span-2">
                  {history.items?.[0] && (
                    <span className="text-[10px] text-slate-500">
                      Latest recorded outcome: {history.items[0].status} ·{" "}
                      {formatDate(history.items[0].created_at)}
                    </span>
                  )}
                  <button
                    type="submit"
                    disabled={submittingId === testCase.id}
                    className="ml-auto flex items-center gap-1.5 rounded-lg border border-[#333a55] bg-[#171b2a] px-3 py-2 text-[11px] text-slate-200 hover:text-white disabled:opacity-50"
                  >
                    {submittingId === testCase.id && (
                      <LoaderCircle className="h-3 w-3 animate-spin" />
                    )}
                    Record outcome
                  </button>
                </div>
              </form>

              {history.error && (
                <p role="alert" className="mt-2 text-xs text-rose-300">
                  {history.error}
                </p>
              )}
              {historyOpen[testCase.id] && (
                <div className="mt-3 border-t border-[#252b42] pt-3">
                  {history.loading ? (
                    <p className="text-xs text-slate-500">Loading verification history…</p>
                  ) : history.items?.length ? (
                    <ul className="space-y-2">
                      {history.items.map((verification) => (
                        <li
                          key={verification.id}
                          className="rounded-lg bg-[#10121d] p-2 text-[11px] text-slate-300"
                        >
                          <span className="font-medium capitalize text-indigo-200">
                            {verification.status}
                          </span>
                          {" · "}{formatDate(verification.created_at)}
                          {verification.environment_summary && (
                            <p className="mt-1 text-slate-400">
                              Environment: {verification.environment_summary}
                            </p>
                          )}
                          {verification.notes && (
                            <p className="mt-1 whitespace-pre-wrap text-slate-400">
                              {verification.notes}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-slate-500">
                      No manual verification has been recorded.
                    </p>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
