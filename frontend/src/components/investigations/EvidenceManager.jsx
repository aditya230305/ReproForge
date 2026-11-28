"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api/client";
import {
  MAX_EVIDENCE_CONTENT_BYTES,
  parseEvidenceMetadata,
  utf8ByteLength,
  validateEvidenceContent,
} from "@/lib/api/evidence-validation.mjs";
import { AlertCircle, Pencil, Plus, Save, Trash2, X } from "lucide-react";

const EVIDENCE_TYPES = [
  ["stack_trace", "Stack trace"],
  ["log", "Log"],
  ["code_snippet", "Code snippet"],
  ["api_request", "API request"],
  ["api_response", "API response"],
  ["documentation", "Documentation"],
  ["error_message", "Error message"],
  ["other", "Other"],
];

const EMPTY_DRAFT = {
  evidence_type: "other",
  title: "",
  content: "",
  source: "",
  metadataText: "",
};

function formattedDate(value) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function EvidenceManager({ workspaceId, investigationId }) {
  const [result, setResult] = useState({
    key: "",
    evidence: [],
    loading: true,
    error: "",
  });
  const [actionError, setActionError] = useState({ key: "", message: "" });
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [editingId, setEditingId] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const queryKey =
    workspaceId && investigationId ? `${workspaceId}:${investigationId}` : "";

  useEffect(() => {
    if (!queryKey || !workspaceId || !investigationId) return;
    let active = true;
    const key = queryKey;
    api.evidence
      .list(workspaceId, investigationId)
      .then((evidence) => {
        if (active) setResult({ key, evidence, loading: false, error: "" });
      })
      .catch((requestError) => {
        if (active) {
          setResult({
            key,
            evidence: [],
            loading: false,
            error: requestError.message,
          });
        }
      });

    return () => {
      active = false;
    };
  }, [queryKey, workspaceId, investigationId]);

  const currentResult = result.key === queryKey;
  const evidence = currentResult ? result.evidence : [];
  const loading =
    Boolean(queryKey) && (!currentResult || result.loading);
  const error =
    (actionError.key === queryKey ? actionError.message : "") ||
    (currentResult ? result.error : "");

  const resetDraft = () => {
    setDraft(EMPTY_DRAFT);
    setEditingId("");
  };

  const beginEdit = (item) => {
    setEditingId(item.id);
    setDraft({
      evidence_type: item.evidence_type,
      title: item.title || "",
      content: item.content || "",
      source: item.source || "",
      metadataText: JSON.stringify(item.metadata || {}, null, 2),
    });
    setActionError({ key: queryKey, message: "" });
  };

  const saveEvidence = async (event) => {
    event.preventDefault();
    setSaving(true);
    setActionError({ key: queryKey, message: "" });

    try {
      validateEvidenceContent(draft.content);
      const metadata = parseEvidenceMetadata(draft.metadataText);
      const payload = {
        title: draft.title.trim() || null,
        content: draft.content || null,
        source: draft.source.trim() || null,
        metadata,
      };

      if (editingId) {
        const updated = await api.evidence.update(
          workspaceId,
          investigationId,
          editingId,
          payload
        );
        setResult((current) =>
          current.key === queryKey
            ? {
                ...current,
                evidence: current.evidence.map((item) =>
                  item.id === updated.id ? updated : item
                ),
              }
            : current
        );
      } else {
        const created = await api.evidence.create(
          workspaceId,
          investigationId,
          {
            ...payload,
            evidence_type: draft.evidence_type,
          }
        );
        setResult((current) =>
          current.key === queryKey
            ? { ...current, evidence: [created, ...current.evidence] }
            : current
        );
      }
      resetDraft();
    } catch (requestError) {
      setActionError({ key: queryKey, message: requestError.message });
    } finally {
      setSaving(false);
    }
  };

  const deleteEvidence = async (item) => {
    if (!window.confirm(`Delete evidence "${item.title || item.evidence_type}"?`)) {
      return;
    }

    setDeletingId(item.id);
    setActionError({ key: queryKey, message: "" });
    try {
      await api.evidence.delete(workspaceId, investigationId, item.id);
      setResult((current) =>
        current.key === queryKey
          ? {
              ...current,
              evidence: current.evidence.filter(
                (value) => value.id !== item.id
              ),
            }
          : current
      );
      if (editingId === item.id) resetDraft();
    } catch (requestError) {
      setActionError({ key: queryKey, message: requestError.message });
    } finally {
      setDeletingId("");
    }
  };

  return (
    <section className="space-y-4 rounded-2xl border border-[#1e2235] bg-[#0c0d15] p-5">
      <div>
        <h2 className="text-sm font-semibold text-white">Evidence</h2>
        <p className="mt-1 text-xs text-slate-400">
          Add text content or a storage reference. Binary file uploads are not
          supported by the current API.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-950/20 p-3 text-xs text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={saveEvidence} className="space-y-3 rounded-xl bg-[#10121d] p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-xs text-slate-300">
            Evidence type
            <select
              value={draft.evidence_type}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  evidence_type: event.target.value,
                }))
              }
              disabled={Boolean(editingId)}
              className="mt-1 block w-full rounded-lg border border-[#252b42] bg-[#0c0d14] px-3 py-2 text-xs text-slate-200 disabled:opacity-60"
            >
              {EVIDENCE_TYPES.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs text-slate-300">
            Title <span className="text-slate-500">(optional)</span>
            <input
              value={draft.title}
              maxLength={200}
              onChange={(event) =>
                setDraft((current) => ({ ...current, title: event.target.value }))
              }
              className="mt-1 block w-full rounded-lg border border-[#252b42] bg-[#0c0d14] px-3 py-2 text-xs text-white"
            />
          </label>
        </div>

        <label className="block text-xs text-slate-300">
          Content
          <textarea
            value={draft.content}
            rows={5}
            maxLength={MAX_EVIDENCE_CONTENT_BYTES}
            onChange={(event) =>
              setDraft((current) => ({ ...current, content: event.target.value }))
            }
            className="mt-1 block w-full rounded-lg border border-[#252b42] bg-[#080a11] px-3 py-2 font-mono text-xs text-slate-200"
          />
          <span className="mt-1 block text-[10px] text-slate-500">
            {utf8ByteLength(draft.content).toLocaleString()} /{" "}
            {MAX_EVIDENCE_CONTENT_BYTES.toLocaleString()} UTF-8 bytes
          </span>
        </label>

        <label className="block text-xs text-slate-300">
          Source or storage reference <span className="text-slate-500">(optional)</span>
          <input
            value={draft.source}
            maxLength={2000}
            onChange={(event) =>
              setDraft((current) => ({ ...current, source: event.target.value }))
            }
            placeholder="For example, an internal ticket URL or object-storage key"
            className="mt-1 block w-full rounded-lg border border-[#252b42] bg-[#0c0d14] px-3 py-2 text-xs text-white placeholder:text-slate-500"
          />
        </label>

        <label className="block text-xs text-slate-300">
          Metadata <span className="text-slate-500">(JSON object, optional)</span>
          <textarea
            value={draft.metadataText}
            rows={3}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                metadataText: event.target.value,
              }))
            }
            placeholder='{"environment":"staging"}'
            className="mt-1 block w-full rounded-lg border border-[#252b42] bg-[#080a11] px-3 py-2 font-mono text-xs text-slate-200 placeholder:text-slate-500"
          />
        </label>

        <div className="flex justify-end gap-2">
          {editingId && (
            <button
              type="button"
              onClick={resetDraft}
              className="flex items-center gap-1 rounded-lg border border-[#252b42] px-3 py-2 text-xs text-slate-300"
            >
              <X className="h-3.5 w-3.5" />
              Cancel edit
            </button>
          )}
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
          >
            {editingId ? <Save className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            {saving ? "Saving…" : editingId ? "Save evidence" : "Add evidence"}
          </button>
        </div>
      </form>

      {loading ? (
        <p className="py-4 text-center text-xs text-slate-400">Loading evidence…</p>
      ) : evidence.length === 0 ? (
        <p className="rounded-xl border border-[#1e2235] p-5 text-center text-xs text-slate-400">
          No evidence has been added.
        </p>
      ) : (
        <div className="space-y-3">
          {evidence.map((item) => (
            <article
              key={item.id}
              className="rounded-xl border border-[#1e2235] bg-[#10121d] p-4"
            >
              <div className="flex flex-col justify-between gap-3 sm:flex-row">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded border border-indigo-500/20 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-mono text-indigo-300">
                      {item.evidence_type.replaceAll("_", " ")}
                    </span>
                    <h3 className="text-xs font-medium text-white">
                      {item.title || "Untitled evidence"}
                    </h3>
                  </div>
                  <p className="mt-1 text-[10px] text-slate-500">
                    Added {formattedDate(item.created_at)}
                    {item.source ? ` · ${item.source}` : ""}
                  </p>
                  <p className="mt-1 break-all font-mono text-[9px] text-slate-600">
                    Evidence ID: {item.id}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    onClick={() => beginEdit(item)}
                    aria-label={`Edit ${item.title || "evidence"}`}
                    className="rounded-lg p-2 text-slate-400 hover:bg-[#1a1f33] hover:text-white"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteEvidence(item)}
                    disabled={deletingId === item.id}
                    aria-label={`Delete ${item.title || "evidence"}`}
                    className="rounded-lg p-2 text-slate-400 hover:bg-rose-950/30 hover:text-rose-300 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {item.content && (
                <details className="mt-3">
                  <summary className="cursor-pointer text-[11px] text-indigo-300">
                    View text content
                  </summary>
                  <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-[#080a11] p-3 font-mono text-[11px] text-slate-300">
                    {item.content}
                  </pre>
                </details>
              )}
              {Object.keys(item.metadata || {}).length > 0 && (
                <details className="mt-2">
                  <summary className="cursor-pointer text-[11px] text-slate-400">
                    View metadata
                  </summary>
                  <pre className="mt-2 overflow-auto rounded-lg bg-[#080a11] p-3 font-mono text-[11px] text-slate-300">
                    {JSON.stringify(item.metadata, null, 2)}
                  </pre>
                </details>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
