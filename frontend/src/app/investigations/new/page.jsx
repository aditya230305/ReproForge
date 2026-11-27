"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import {
  Sparkles,
  UploadCloud,
  FileText,
  Code2,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  Clock,
  Layers,
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function NewInvestigationPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [language, setLanguage] = useState("python");
  const [framework, setFramework] = useState("FastAPI");
  const [errorType, setErrorType] = useState("Database");
  const [severity, setSeverity] = useState("high");
  const [logs, setLogs] = useState("");
  const [stackTrace, setStackTrace] = useState("");
  const [codeSnippet, setCodeSnippet] = useState("");
  const [apiData, setApiData] = useState("");
  const [attachedFiles, setAttachedFiles] = useState([]);

  // Simulation of investigation analysis progress
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStage, setAnalysisStage] = useState(0);

  const stages = [
    { title: "Ingesting evidence & normalizing logs...", icon: FileText },
    { title: "Sanitizing secret tokens and Bearer credentials...", icon: ShieldCheck },
    { title: "Querying pgvector for architectural runbooks...", icon: Layers },
    { title: "Synthesizing root cause hypothesis with Gemini 1.5 Pro...", icon: Sparkles },
    { title: "Generating reproducible pytest/Jest suite & diff...", icon: Code2 },
  ];

  const handleFileUpload = (e) => {
    if (e.target.files) {
      const fileNames = Array.from(e.target.files).map((f) => f.name);
      setAttachedFiles((prev) => [...prev, ...fileNames]);
    }
  };

  const handleStartInvestigation = (e) => {
    e.preventDefault();
    if (!title.trim()) {
      alert("Please provide an investigation title.");
      return;
    }

    setIsAnalyzing(true);
    setAnalysisStage(0);

    // Progress through meaningful stages
    const interval = setInterval(() => {
      setAnalysisStage((prev) => {
        if (prev < stages.length - 1) {
          return prev + 1;
        } else {
          clearInterval(interval);
          setTimeout(() => {
            router.push("/investigations/inv-901");
          }, 800);
          return prev;
        }
      });
    }, 900);
  };

  const handleLoadSampleData = () => {
    setTitle("SQLAlchemy AsyncSession pool exhaustion under SSE stream abort");
    setDescription(
      "FastAPI service crashes with TimeoutError on database connection pool when clients terminate Server-Sent Event stream connections prematurely."
    );
    setLanguage("python");
    setFramework("FastAPI / SQLAlchemy 2.0");
    setErrorType("Database");
    setSeverity("critical");
    setLogs(
      `[2026-11-27 18:22:04] ERROR sqlalchemy.pool.impl.AsyncAdaptedQueuePool: QueuePool limit of size 20 overflow 10 reached, connection timed out, timeout 30.00\n[2026-11-27 18:22:05] WARNING starlette.middleware.errors: ClientDisconnect received during streaming response`
    );
    setStackTrace(
      `Traceback (most recent call last):\n  File "/app/api/endpoints/stream.py", line 42, in sse_endpoint\n    async for event in generate_events(db_session):\n  File "/app/db/session.py", line 18, in get_async_session\n    session = AsyncSession()\n    yield session\n  File "/usr/local/lib/python3.11/site-packages/sqlalchemy/pool/base.py", line 482, in checkout\nTimeoutError: QueuePool limit reached`
    );
    setCodeSnippet(
      `async def get_async_session() -> AsyncGenerator[AsyncSession, None]:\n    session = AsyncSessionFactory()\n    yield session\n    # Notice missing finally session.close()!`
    );
    setApiData(`GET /api/v1/events/stream HTTP/1.1\nHost: api.example.com\nAccept: text/event-stream`);
  };

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#1a1e2d]">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="w-5 h-5 text-indigo-400" />
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                New Bug Investigation
              </h1>
            </div>
            <p className="text-xs text-slate-400">
              Provide incident evidence: error messages, raw logs, stack traces, and code snippets.
            </p>
          </div>

          <button
            type="button"
            onClick={handleLoadSampleData}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#141826] hover:bg-[#1e2338] border border-[#232a42] text-xs text-indigo-300 font-medium transition-colors self-start sm:self-auto"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span>Load Sample Incident</span>
          </button>
        </div>

        {/* Modal: Interactive Analysis Pipeline in Progress */}
        {isAnalyzing && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
            <div className="w-full max-w-md rounded-2xl bg-[#0f111a] border border-[#23293f] shadow-2xl p-6 text-center">
              <div className="relative inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-indigo-600/10 border border-indigo-500/30 text-indigo-400 mb-5">
                <Sparkles className="w-8 h-8 animate-spin" />
                <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-emerald-400 animate-ping" />
              </div>

              <h3 className="text-lg font-bold text-white mb-2">Analyzing Incident Evidence</h3>
              <p className="text-xs text-slate-400 mb-6">
                ReproForge AI pipeline is processing your stack trace, extracting facts, and querying pgvector runbooks.
              </p>

              {/* Progress Steps */}
              <div className="space-y-3 text-left">
                {stages.map((stage, idx) => {
                  const Icon = stage.icon;
                  const isDone = idx < analysisStage;
                  const isCurrent = idx === analysisStage;

                  return (
                    <div
                      key={idx}
                      className={cn(
                        "flex items-center gap-3 p-2.5 rounded-xl text-xs transition-all",
                        isDone
                          ? "bg-emerald-950/20 text-emerald-300 border border-emerald-500/20"
                          : isCurrent
                          ? "bg-indigo-950/30 text-indigo-200 border border-indigo-500/30 shadow-md font-medium"
                          : "text-slate-400 bg-transparent opacity-50"
                      )}
                    >
                      {isDone ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                      ) : isCurrent ? (
                        <Clock className="w-4 h-4 text-indigo-400 animate-spin flex-shrink-0" />
                      ) : (
                        <Icon className="w-4 h-4 text-slate-400 flex-shrink-0" />
                      )}
                      <span className="truncate">{stage.title}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Creation Form */}
        <form onSubmit={handleStartInvestigation} className="space-y-6">
          {/* Card 1: Core Metadata */}
          <div className="p-6 rounded-2xl bg-[#0c0d15] border border-[#1e2235] space-y-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-indigo-500" />
              1. Incident Details &amp; Scope
            </h3>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Bug Title / Incident Header *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Unhandled NullPointerException in checkout payment verification"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#121522] border border-[#1f253a] text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-indigo-500/50"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Observed Behavior &amp; Description
              </label>
              <textarea
                rows={3}
                placeholder="Describe what occurred, environmental triggers, frequency, and impact..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#121522] border border-[#1f253a] text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-indigo-500/50"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-2">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Language</label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#121522] border border-[#1f253a] text-xs text-slate-200 focus:outline-none"
                >
                  <option value="python">Python</option>
                  <option value="typescript">TypeScript</option>
                  <option value="javascript">JavaScript</option>
                  <option value="go">Go</option>
                  <option value="rust">Rust</option>
                  <option value="java">Java</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Framework</label>
                <input
                  type="text"
                  value={framework}
                  onChange={(e) => setFramework(e.target.value)}
                  placeholder="e.g. FastAPI / Next.js"
                  className="w-full px-3 py-2 rounded-xl bg-[#121522] border border-[#1f253a] text-xs text-slate-200 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Error Category</label>
                <select
                  value={errorType}
                  onChange={(e) => setErrorType(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#121522] border border-[#1f253a] text-xs text-slate-200 focus:outline-none"
                >
                  <option value="Database">Database</option>
                  <option value="Authentication">Authentication</option>
                  <option value="Network">Network</option>
                  <option value="Validation">Validation</option>
                  <option value="Runtime">Runtime</option>
                  <option value="Memory">Memory</option>
                  <option value="Concurrency">Concurrency</option>
                  <option value="Configuration">Configuration</option>
                  <option value="Unknown">Unknown</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Severity</label>
                <select
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#121522] border border-[#1f253a] text-xs text-slate-200 focus:outline-none"
                >
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
            </div>
          </div>

          {/* Card 2: Logs and Stack Trace Evidence */}
          <div className="p-6 rounded-2xl bg-[#0c0d15] border border-[#1e2235] space-y-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-violet-500" />
              2. Technical Evidence &amp; Stack Trace
            </h3>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-slate-300">
                  Application Logs (Secrets &amp; Bearer tokens automatically masked)
                </label>
                <span className="text-[10px] font-mono text-slate-400">Raw log stream</span>
              </div>
              <textarea
                rows={4}
                placeholder="Paste server/worker console logs, HTTP access logs, or JSON log records..."
                value={logs}
                onChange={(e) => setLogs(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080a11] border border-[#1f253a] font-mono text-xs text-slate-200 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500/50"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-slate-300">
                  Stack Trace (Python, Node.js, V8, etc.)
                </label>
                <span className="text-[10px] font-mono text-indigo-400">Deterministic AST parser</span>
              </div>
              <textarea
                rows={4}
                placeholder="Paste the full exception stack trace with file paths and line numbers..."
                value={stackTrace}
                onChange={(e) => setStackTrace(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080a11] border border-[#1f253a] font-mono text-xs text-slate-200 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500/50"
              />
            </div>
          </div>

          {/* Card 3: Code Snippets & API Data */}
          <div className="p-6 rounded-2xl bg-[#0c0d15] border border-[#1e2235] space-y-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              3. Code Context &amp; Payload Data
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Relevant Code Snippet
                </label>
                <textarea
                  rows={4}
                  placeholder="Paste failing function, route handler, or model definition..."
                  value={codeSnippet}
                  onChange={(e) => setCodeSnippet(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#080a11] border border-[#1f253a] font-mono text-xs text-slate-200 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500/50"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  API Request / Response Payload
                </label>
                <textarea
                  rows={4}
                  placeholder="curl request, JSON payload, headers, or query parameters..."
                  value={apiData}
                  onChange={(e) => setApiData(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#080a11] border border-[#1f253a] font-mono text-xs text-slate-200 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500/50"
                />
              </div>
            </div>

            {/* File Upload Zone */}
            <div className="pt-2">
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Optional Log / Code Attachments (.log, .txt, .json, .py, .ts)
              </label>
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-[#23293f] hover:border-indigo-500/50 rounded-2xl p-6 bg-[#0a0c13] cursor-pointer transition-colors group">
                <UploadCloud className="w-8 h-8 text-slate-400 group-hover:text-indigo-400 transition-colors mb-2" />
                <span className="text-xs text-slate-300 font-medium">
                  Click to attach files or drag &amp; drop
                </span>
                <span className="text-[11px] text-slate-400 mt-0.5">
                  Files are validated and never executed on the host. Max 10MB each.
                </span>
                <input
                  type="file"
                  multiple
                  onChange={handleFileUpload}
                  className="hidden"
                  accept=".log,.txt,.json,.py,.js,.ts,.tsx"
                />
              </label>

              {attachedFiles.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {attachedFiles.map((f, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#141826] border border-[#232a42] text-[11px] text-indigo-300 font-mono"
                    >
                      <FileText className="w-3 h-3 text-indigo-400" />
                      {f}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Evidence sanitized with zero-execution safety protocol</span>
            </div>

            <button
              type="submit"
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-medium text-xs shadow-lg shadow-indigo-600/30 hover:shadow-indigo-600/50 transition-all"
            >
              <Sparkles className="w-4 h-4 text-white" />
              <span>Submit &amp; Launch Investigation</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
