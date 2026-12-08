"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { useAuth } from "@/components/auth/AuthProvider";
import { api } from "@/lib/api/client";
import { formatDate } from "@/lib/utils";
import {
  AlertCircle,
  BookOpen,
  FileText,
  LoaderCircle,
  Search,
  Trash2,
  Upload,
} from "lucide-react";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ACCEPTED_DOCUMENTS = ".txt,.md,.pdf";

function documentSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function statusStyle(status) {
  if (status === "ready") {
    return "border-emerald-500/20 bg-emerald-500/10 text-emerald-300";
  }
  if (status === "failed") {
    return "border-rose-500/20 bg-rose-500/10 text-rose-300";
  }
  return "border-amber-500/20 bg-amber-500/10 text-amber-200";
}

export default function KnowledgeBasePage() {
  const { activeWorkspace } = useAuth();
  const workspaceId = activeWorkspace?.id;
  const [documentsState, setDocumentsState] = useState({
    workspaceId: "",
    items: [],
    loading: true,
    error: "",
  });
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadState, setUploadState] = useState({
    workspaceId: "",
    busy: false,
    error: "",
  });
  const [deletingId, setDeletingId] = useState("");
  const [documentActionError, setDocumentActionError] = useState({
    workspaceId: "",
    message: "",
  });
  const [query, setQuery] = useState("");
  const [searchState, setSearchState] = useState({
    workspaceId: "",
    busy: false,
    error: "",
    results: [],
    submittedQuery: "",
  });

  useEffect(() => {
    if (!workspaceId) return;

    let active = true;
    api.knowledge
      .list(workspaceId)
      .then(({ items }) => {
        if (active) {
          setDocumentsState({
            workspaceId,
            items,
            loading: false,
            error: "",
          });
        }
      })
      .catch((error) => {
        if (active) {
          setDocumentsState({
            workspaceId,
            items: [],
            loading: false,
            error: error.message,
          });
        }
      });

    return () => {
      active = false;
    };
  }, [workspaceId]);

  const documents =
    documentsState.workspaceId === workspaceId ? documentsState.items : [];
  const documentsLoading =
    Boolean(workspaceId) &&
    (documentsState.workspaceId !== workspaceId || documentsState.loading);
  const documentError =
    documentsState.workspaceId === workspaceId ? documentsState.error : "";
  const currentUpload = uploadState.workspaceId === workspaceId
    ? uploadState
    : { busy: false, error: "" };
  const currentSearch = searchState.workspaceId === workspaceId
    ? searchState
    : { busy: false, error: "", results: [], submittedQuery: "" };
  const currentDocumentActionError =
    documentActionError.workspaceId === workspaceId
      ? documentActionError.message
      : "";

  const refreshDocuments = async (targetWorkspaceId) => {
    const { items } = await api.knowledge.list(targetWorkspaceId);
    setDocumentsState({
      workspaceId: targetWorkspaceId,
      items,
      loading: false,
      error: "",
    });
  };

  const uploadDocument = async (event) => {
    event.preventDefault();
    if (!workspaceId || !selectedFile) return;

    const form = event.currentTarget;
    const targetWorkspaceId = workspaceId;
    setUploadState({ workspaceId: targetWorkspaceId, busy: true, error: "" });
    try {
      await api.knowledge.upload(targetWorkspaceId, selectedFile);
      setSelectedFile(null);
      form.reset();
    } catch (error) {
      setUploadState({
        workspaceId: targetWorkspaceId,
        busy: false,
        error: error.message,
      });
      return;
    }
    try {
      await refreshDocuments(targetWorkspaceId);
    } catch (error) {
      setDocumentsState({
        workspaceId: targetWorkspaceId,
        items: [],
        loading: false,
        error: error.message,
      });
    }
    setUploadState({ workspaceId: targetWorkspaceId, busy: false, error: "" });
  };

  const deleteDocument = async (document) => {
    if (
      !workspaceId ||
      !window.confirm(`Delete "${document.original_filename}" from this workspace?`)
    ) {
      return;
    }

    const targetWorkspaceId = workspaceId;
    setDeletingId(document.id);
    setDocumentActionError({ workspaceId: targetWorkspaceId, message: "" });
    try {
      await api.knowledge.delete(targetWorkspaceId, document.id);
    } catch (error) {
      setDocumentActionError({
        workspaceId: targetWorkspaceId,
        message: error.message,
      });
      setDeletingId("");
      return;
    }
    try {
      await refreshDocuments(targetWorkspaceId);
    } catch (error) {
      setDocumentsState({
        workspaceId: targetWorkspaceId,
        items: [],
        loading: false,
        error: error.message,
      });
    } finally {
      setDeletingId("");
    }
  };

  const searchKnowledge = async (event) => {
    event.preventDefault();
    if (!workspaceId || !query.trim()) return;

    const targetWorkspaceId = workspaceId;
    setSearchState({
      workspaceId: targetWorkspaceId,
      busy: true,
      error: "",
      results: [],
      submittedQuery: query.trim(),
    });
    try {
      const response = await api.knowledge.search(
        targetWorkspaceId,
        query.trim()
      );
      setSearchState({
        workspaceId: targetWorkspaceId,
        busy: false,
        error: "",
        results: response.results,
        submittedQuery: response.query,
      });
    } catch (error) {
      setSearchState({
        workspaceId: targetWorkspaceId,
        busy: false,
        error: error.message,
        results: [],
        submittedQuery: query.trim(),
      });
    }
  };

  return (
    <AppShell>
      <div className="rf-content-page mx-auto max-w-5xl space-y-6">
        <div className="border-b border-[#1a1e2d] pb-4">
          <div className="mb-1 flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-indigo-400" />
            <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
              Knowledge Base
            </h1>
          </div>
          <p className="text-xs text-slate-400">
            Add workspace documents as reference material for investigation analysis.
            Retrieved text is not proof of what happened in a runtime.
          </p>
        </div>

        {!workspaceId ? (
          <div className="rounded-2xl border border-[#1e2235] bg-[#0c0d15] p-8 text-center text-xs text-slate-400">
            Select a workspace to manage its knowledge documents.
          </div>
        ) : (
          <>
            <section className="rounded-2xl border border-[#1e2235] bg-[#0c0d15] p-5">
              <h2 className="text-sm font-semibold text-white">Upload a document</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                PDF, Markdown, and plain-text files up to 5 MB are accepted.
                Files are extracted and indexed; the original upload is not retained.
              </p>
              <form onSubmit={uploadDocument} className="mt-4 flex flex-col gap-3 sm:flex-row">
                <input
                  type="file"
                  accept={ACCEPTED_DOCUMENTS}
                  disabled={currentUpload.busy}
                  onChange={(event) => {
                    const file = event.target.files?.[0] || null;
                    setSelectedFile(file);
                    setUploadState({
                      workspaceId,
                      busy: false,
                      error:
                        file && file.size > MAX_UPLOAD_BYTES
                          ? "Choose a file smaller than 5 MB."
                          : "",
                    });
                  }}
                  className="min-w-0 flex-1 rounded-xl border border-[#252b42] bg-[#10121d] px-3 py-2 text-xs text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-[#1b2032] file:px-3 file:py-1.5 file:text-xs file:text-slate-200"
                />
                <button
                  type="submit"
                  disabled={
                    currentUpload.busy ||
                    !selectedFile ||
                    selectedFile.size > MAX_UPLOAD_BYTES
                  }
                  className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {currentUpload.busy ? (
                    <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  {currentUpload.busy ? "Indexing…" : "Upload"}
                </button>
              </form>
              {currentUpload.error && (
                <p role="alert" className="mt-3 text-xs text-rose-300">
                  {currentUpload.error}
                </p>
              )}
              {selectedFile && selectedFile.size <= MAX_UPLOAD_BYTES && (
                <p className="mt-2 text-[11px] text-slate-500">
                  Selected: {selectedFile.name} · {documentSize(selectedFile.size)}
                </p>
              )}
            </section>

            <section className="rounded-2xl border border-[#1e2235] bg-[#0c0d15] p-5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div>
                  <h2 className="text-sm font-semibold text-white">Search workspace knowledge</h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Semantic search is scoped to the selected workspace.
                  </p>
                </div>
                <form onSubmit={searchKnowledge} className="flex w-full gap-2 sm:max-w-xl">
                  <input
                    value={query}
                    maxLength={4000}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search indexed documents…"
                    aria-label="Search knowledge documents"
                    className="min-w-0 flex-1 rounded-xl border border-[#252b42] bg-[#10121d] px-3 py-2 text-xs text-white placeholder:text-slate-500"
                  />
                  <button
                    type="submit"
                    disabled={currentSearch.busy || !query.trim()}
                    className="flex items-center gap-1.5 rounded-xl border border-[#252b42] bg-[#161a28] px-3 py-2 text-xs text-slate-200 hover:text-white disabled:opacity-50"
                  >
                    {currentSearch.busy ? (
                      <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Search className="h-3.5 w-3.5" />
                    )}
                    Search
                  </button>
                </form>
              </div>
              {currentSearch.error && (
                <p role="alert" className="mt-3 text-xs text-rose-300">
                  {currentSearch.error}
                </p>
              )}
              {currentSearch.submittedQuery && !currentSearch.busy && !currentSearch.error && (
                currentSearch.results.length ? (
                  <ul className="mt-4 space-y-3">
                    {currentSearch.results.map((result) => (
                      <li
                        key={result.chunk_id}
                        className="rounded-xl border border-[#252b42] bg-[#080a11] p-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="flex items-center gap-1.5 text-xs font-medium text-indigo-200">
                            <FileText className="h-3.5 w-3.5" />
                            {result.filename} · chunk {result.position + 1}
                          </p>
                          <span className="text-[10px] text-slate-500">
                            Similarity {(result.similarity * 100).toFixed(0)}%
                          </span>
                        </div>
                        <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-slate-300">
                          {result.content}
                        </p>
                        <p className="mt-2 break-all font-mono text-[10px] text-slate-600">
                          {result.chunk_id}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 text-xs text-slate-500">
                    No relevant chunks were found for this query.
                  </p>
                )
              )}
            </section>

            <section className="rounded-2xl border border-[#1e2235] bg-[#0c0d15] p-5">
              <h2 className="text-sm font-semibold text-white">Workspace documents</h2>
              {currentDocumentActionError && (
                <p role="alert" className="mt-3 text-xs text-rose-300">
                  {currentDocumentActionError}
                </p>
              )}
              {documentError && (
                <p role="alert" className="mt-3 text-xs text-rose-300">
                  Could not load documents: {documentError}
                </p>
              )}
              {documentsLoading ? (
                <p className="py-6 text-center text-xs text-slate-400">
                  Loading workspace documents…
                </p>
              ) : documents.length ? (
                <ul className="mt-3 divide-y divide-[#1e2235]">
                  {documents.map((document) => (
                    <li
                      key={document.id}
                      className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-slate-200">
                          {document.original_filename}
                        </p>
                        <p className="mt-1 text-[10px] text-slate-500">
                          {documentSize(document.file_size)} · {document.chunk_count} chunks ·
                          {" "}added {formatDate(document.created_at)}
                          {document.failure_code ? ` · ${document.failure_code}` : ""}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] capitalize ${statusStyle(document.status)}`}
                        >
                          {document.status}
                        </span>
                        <button
                          type="button"
                          aria-label={`Delete ${document.original_filename}`}
                          disabled={deletingId === document.id}
                          onClick={() => deleteDocument(document)}
                          className="rounded-lg border border-rose-500/20 p-2 text-rose-300 hover:bg-rose-950/20 disabled:opacity-50"
                        >
                          {deletingId === document.id ? (
                            <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : !documentError ? (
                <div className="py-8 text-center">
                  <AlertCircle className="mx-auto h-5 w-5 text-slate-600" />
                  <p className="mt-2 text-xs text-slate-400">
                    No knowledge documents have been added to this workspace.
                  </p>
                </div>
              ) : null}
            </section>
          </>
        )}
      </div>
    </AppShell>
  );
}
