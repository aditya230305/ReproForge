"use client";

import React, { useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import {
  BookOpen,
  UploadCloud,
  FileText,
  Search,
  Trash2,
  CheckCircle2,
} from "lucide-react";

export default function KnowledgeBasePage() {
  const [search, setSearch] = useState("");
  const [docs, setDocs] = useState([
    {
      id: "doc-1",
      filename: "fastapi-database-session-lifecycle.md",
      fileSize: "14.2 KB",
      chunksCount: 8,
      status: "indexed",
      updatedAt: "2 days ago",
    },
    {
      id: "doc-2",
      filename: "stripe-webhook-verification-runbook.pdf",
      fileSize: "128.5 KB",
      chunksCount: 24,
      status: "indexed",
      updatedAt: "3 days ago",
    },
    {
      id: "doc-3",
      filename: "celery-redis-connection-pooling.md",
      fileSize: "9.8 KB",
      chunksCount: 6,
      status: "indexed",
      updatedAt: "5 days ago",
    },
    {
      id: "doc-4",
      filename: "alembic-pgvector-index-migrations.md",
      fileSize: "18.1 KB",
      chunksCount: 11,
      status: "indexed",
      updatedAt: "1 week ago",
    },
  ]);

  const filteredDocs = docs.filter((d) =>
    d.filename.toLowerCase().includes(search.toLowerCase())
  );

  const handleDelete = (id) => {
    setDocs((prev) => prev.filter((d) => d.id !== id));
  };

  return (
    <AppShell>
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#1a1e2d]">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <BookOpen className="w-5 h-5 text-indigo-400" />
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                Ground-Truth Knowledge Base
              </h1>
            </div>
            <p className="text-xs text-slate-400">
              Upload architecture runbooks and guides to ground AI root-cause hypotheses in your codebase&apos;s reality via pgvector.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono px-2 py-1 rounded bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
              pgvector: 49 chunks indexed
            </span>
          </div>
        </div>

        {/* Upload Zone */}
        <div className="p-6 rounded-2xl bg-[#0c0d15] border border-[#1e2235]">
          <h3 className="text-sm font-semibold text-white mb-2 flex items-center gap-2">
            <UploadCloud className="w-4 h-4 text-indigo-400" />
            Index New Architecture Document (.md, .txt, .pdf)
          </h3>
          <p className="text-xs text-slate-400 mb-4">
            Uploaded documentation is chunked, embedded via SentenceTransformers, and stored in PostgreSQL pgvector.
          </p>
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-[#23293f] hover:border-indigo-500/50 rounded-2xl p-6 bg-[#0a0c13] cursor-pointer transition-colors group">
            <UploadCloud className="w-8 h-8 text-slate-400 group-hover:text-indigo-400 transition-colors mb-2" />
            <span className="text-xs text-slate-300 font-medium">Click to select files or drag &amp; drop</span>
            <span className="text-[11px] text-slate-400 mt-0.5">Maximum file size 25MB</span>
            <input type="file" multiple className="hidden" accept=".md,.txt,.pdf" />
          </label>
        </div>

        {/* Documents Table */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search indexed runbooks..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-[#121522] border border-[#1e2335] text-xs text-slate-200 placeholder:text-slate-400 focus:outline-none"
              />
            </div>
            <span className="text-xs font-mono text-slate-400">
              {filteredDocs.length} documents
            </span>
          </div>

          <div className="rounded-2xl border border-[#1e2235] bg-[#0c0d15] overflow-hidden">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#1e2235] bg-[#10121d] text-slate-400 font-medium">
                  <th className="py-3 px-4">Document Name</th>
                  <th className="py-3 px-4">File Size</th>
                  <th className="py-3 px-4">Vector Chunks</th>
                  <th className="py-3 px-4">Indexing Status</th>
                  <th className="py-3 px-4">Last Updated</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#181b29]">
                {filteredDocs.map((doc) => (
                  <tr key={doc.id} className="hover:bg-[#121522]/80 transition-colors">
                    <td className="py-3.5 px-4 font-mono text-slate-200 flex items-center gap-2">
                      <FileText className="w-4 h-4 text-indigo-400 flex-shrink-0" />
                      <span className="truncate max-w-md">{doc.filename}</span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-400 font-mono text-[11px]">{doc.fileSize}</td>
                    <td className="py-3.5 px-4 text-slate-300 font-mono text-[11px]">
                      {doc.chunksCount} chunks
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        <CheckCircle2 className="w-3 h-3" /> Indexed
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-400 text-[11px]">{doc.updatedAt}</td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => handleDelete(doc.id)}
                        className="p-1 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-950/20 transition-colors"
                        title="Delete runbook"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
