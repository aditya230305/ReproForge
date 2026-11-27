"use client";

import React, { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { MOCK_INVESTIGATIONS } from "@/lib/mockData";
import {
  ArrowLeft,
  Sparkles,
  CheckCircle2,
  Copy,
  Download,
  RefreshCw,
  Code2,
  FileText,
  History,
  GitPullRequest,
  Check,
  ShieldCheck,
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";

export default function InvestigationDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id;

  const initialInvestigation =
    MOCK_INVESTIGATIONS.find((inv) => inv.id === id) || MOCK_INVESTIGATIONS[0];

  const [investigation, setInvestigation] = useState(initialInvestigation);
  const [activeTab, setActiveTab] = useState("overview");
  const [copied, setCopied] = useState(false);
  const [isReanalyzing, setIsReanalyzing] = useState(false);

  const toggleResolved = () => {
    setInvestigation((prev) => ({
      ...prev,
      status: prev.status === "resolved" ? "investigating" : "resolved",
    }));
  };

  const handleCopyReport = () => {
    const reportText = `ReproForge Investigation Report: ${investigation.title}
Status: ${investigation.status.toUpperCase()} | Severity: ${investigation.severity.toUpperCase()}
Failing Module: ${investigation.failingModule} -> ${investigation.failingFunction}()
Confidence: ${investigation.confidence}%

Likely Root Cause:
${investigation.likelyRootCause}

Summary:
${investigation.summary}`;

    navigator.clipboard.writeText(reportText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportMarkdown = () => {
    const md = `# ReproForge Investigation: ${investigation.title}

- **ID:** ${investigation.id}
- **Date:** ${investigation.createdAt}
- **Status:** ${investigation.status}
- **Severity:** ${investigation.severity}
- **Module:** \`${investigation.failingModule}\`
- **Function:** \`${investigation.failingFunction}()\`
- **Confidence:** ${investigation.confidence}%

## Likely Root Cause
${investigation.likelyRootCause}

## Summary
${investigation.summary}

## Suggested Fix
See ReproForge diff viewer for details.
`;
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${investigation.id}-repro-report.md`;
    a.click();
  };

  const handleReanalyze = () => {
    setIsReanalyzing(true);
    setTimeout(() => {
      setIsReanalyzing(false);
      setInvestigation((prev) => ({
        ...prev,
        confidence: Math.min(99, prev.confidence + 1),
      }));
    }, 1200);
  };

  return (
    <AppShell>
      <div className="space-y-5 max-w-7xl mx-auto">
        {/* Top Breadcrumb & Actions Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#1a1e2d]">
          <div className="flex items-center gap-3">
            <Link
              href="/investigations"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white bg-[#121522] border border-[#202538] hover:border-[#2b324b] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-indigo-400 font-semibold">
                  {investigation.id}
                </span>
                <span className="text-slate-400">•</span>
                <span className="text-xs text-slate-400">{formatDate(investigation.createdAt)}</span>
              </div>
              <h1 className="text-base sm:text-xl font-bold tracking-tight text-white mt-0.5 line-clamp-1">
                {investigation.title}
              </h1>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={toggleResolved}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all",
                investigation.status === "resolved"
                  ? "bg-emerald-950/40 border-emerald-600/50 text-emerald-300"
                  : "bg-indigo-600 hover:bg-indigo-500 text-white border-transparent shadow-md shadow-indigo-600/20"
              )}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{investigation.status === "resolved" ? "Resolved (Reopen)" : "Mark as Resolved"}</span>
            </button>

            <button
              onClick={handleReanalyze}
              disabled={isReanalyzing}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#141826] hover:bg-[#1f243a] text-slate-300 text-xs font-medium border border-[#222940] transition-colors"
            >
              <RefreshCw className={cn("w-3.5 h-3.5", isReanalyzing && "animate-spin text-indigo-400")} />
              <span>{isReanalyzing ? "Synthesizing..." : "Regenerate"}</span>
            </button>

            <button
              onClick={handleCopyReport}
              className="p-2 rounded-xl bg-[#141826] hover:bg-[#1f243a] text-slate-300 hover:text-white border border-[#222940] transition-colors"
              title="Copy Summary"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>

            <button
              onClick={handleExportMarkdown}
              className="p-2 rounded-xl bg-[#141826] hover:bg-[#1f243a] text-slate-300 hover:text-white border border-[#222940] transition-colors"
              title="Export Markdown (.md)"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1 overflow-x-auto border-b border-[#1a1e2d] pb-2 text-xs">
          {[
            { id: "overview", label: "1. Overview", icon: FileText },
            { id: "evidence", label: "2. Submitted Evidence", icon: Code2 },
            { id: "rootcause", label: "3. Root Cause & Hypotheses", icon: Sparkles },
            { id: "fix", label: "4. Suggested Fix (Diff)", icon: GitPullRequest },
            { id: "testcases", label: "5. Generated Test Suite", icon: ShieldCheck },
            { id: "history", label: "6. Audit History", icon: History },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex items-center gap-2 px-3.5 py-2 rounded-xl font-medium whitespace-nowrap transition-all",
                  active
                    ? "bg-indigo-600/15 text-indigo-300 border border-indigo-500/30"
                    : "text-slate-400 hover:text-slate-200 hover:bg-[#121522]"
                )}
              >
                <Icon className={cn("w-3.5 h-3.5", active ? "text-indigo-400" : "text-slate-400")} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Split Layout: Left Context / Right Report */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Section (4 cols on lg): Metadata & Evidence Sidebar */}
          <div className="lg:col-span-4 space-y-4">
            {/* Metadata Card */}
            <div className="p-4 rounded-2xl bg-[#0c0d15] border border-[#1e2235] space-y-3">
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                Incident Triage
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-[#121522] border border-[#1d2338]">
                  <span className="text-[10px] text-slate-400 block">Severity</span>
                  <span className="font-mono font-semibold uppercase text-rose-400 mt-0.5 block">
                    {investigation.severity}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#121522] border border-[#1d2338]">
                  <span className="text-[10px] text-slate-400 block">Status</span>
                  <span className="font-mono font-semibold uppercase text-indigo-300 mt-0.5 block">
                    {investigation.status}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#121522] border border-[#1d2338]">
                  <span className="text-[10px] text-slate-400 block">Language / Env</span>
                  <span className="font-mono text-slate-200 mt-0.5 block capitalize">
                    {investigation.language}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#121522] border border-[#1d2338]">
                  <span className="text-[10px] text-slate-400 block">Category</span>
                  <span className="font-mono text-indigo-300 mt-0.5 block">
                    {investigation.errorType}
                  </span>
                </div>
              </div>

              {/* Target Location */}
              <div className="p-3 rounded-xl bg-[#121522] border border-[#1d2338] text-xs font-mono space-y-1">
                <div className="text-[10px] text-slate-400 uppercase">Identified Failing Target</div>
                <div className="text-indigo-300 font-semibold">{investigation.failingFunction}()</div>
                <div className="text-[11px] text-slate-400 truncate">{investigation.failingModule}</div>
              </div>

              {/* Confidence Meter */}
              <div className="p-3 rounded-xl bg-[#121522] border border-[#1d2338] space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">
                    Diagnosis Confidence
                  </span>
                  <span className="font-mono font-bold text-emerald-400">
                    {investigation.confidence}%
                  </span>
                </div>
                <div className="w-full h-1.5 bg-[#191e30] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-400 rounded-full"
                    style={{ width: `${investigation.confidence}%` }}
                  />
                </div>
                <span className="text-[10px] text-slate-400 block">
                  Ground-truth verified via pgvector runbook index
                </span>
              </div>
            </div>

            {/* Quick Evidence Preview Snippet */}
            <div className="p-4 rounded-2xl bg-[#0c0d15] border border-[#1e2235] space-y-2">
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                <span>Submitted Logs &amp; Trace</span>
                <span className="font-mono text-[10px] text-indigo-400">2 Sources</span>
              </div>
              <div className="p-2.5 rounded-xl bg-[#08090f] border border-[#1b1f30] font-mono text-[11px] text-slate-300 space-y-1 max-h-40 overflow-y-auto">
                <div className="text-rose-400">ERROR sqlalchemy.pool.impl.AsyncAdaptedQueuePool:</div>
                <div className="text-slate-400">QueuePool limit of size 20 overflow 10 reached...</div>
                <div className="text-amber-400/90">ClientDisconnect during streaming response</div>
              </div>
            </div>
          </div>

          {/* Right Section (8 cols on lg): Deep Analysis / Tabs */}
          <div className="lg:col-span-8">
            <div className="rounded-2xl border border-[#1e2235] bg-[#0c0d15] p-6 shadow-xl">
              {/* Tab 1: Overview */}
              {activeTab === "overview" && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-sm font-semibold text-white mb-2 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-indigo-400" />
                      Executive Analysis Summary
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed bg-[#121522] p-4 rounded-xl border border-[#1e243a]">
                      {investigation.summary}
                    </p>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold text-slate-200 mb-2">Original Bug Description</h4>
                    <p className="text-xs text-slate-400 leading-relaxed font-mono bg-[#090b12] p-3 rounded-xl border border-[#1a1f30]">
                      {investigation.description}
                    </p>
                  </div>

                  {/* Facts vs Hypotheses Discipline */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-3.5 rounded-xl bg-emerald-950/20 border border-emerald-500/20">
                      <div className="text-xs font-semibold text-emerald-400 mb-1.5 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Observed Facts (Direct Evidence)
                      </div>
                      <ul className="text-xs text-slate-300 space-y-1 list-disc list-inside">
                        <li>Connection pool timeout after 30.00s</li>
                        <li>Starlette ClientDisconnect raised in middle of generator</li>
                        <li>Connections stay &apos;idle in transaction&apos; on Postgres</li>
                      </ul>
                    </div>

                    <div className="p-3.5 rounded-xl bg-indigo-950/20 border border-indigo-500/20">
                      <div className="text-xs font-semibold text-indigo-300 mb-1.5 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        Inferred Root Cause (Hypothesis)
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        FastAPI dependency stream abort fails to execute teardown code without a dedicated <code className="text-indigo-300 bg-indigo-950 px-1 py-0.5 rounded font-mono">try/finally</code> wrapper.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 2: Evidence */}
              {activeTab === "evidence" && (
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-white">Full Ingested Evidence</h3>

                  <div>
                    <div className="text-xs font-medium text-slate-300 mb-1">Raw Error Logs</div>
                    <pre className="p-3.5 rounded-xl bg-[#08090f] border border-[#1b1f30] font-mono text-xs text-slate-300 overflow-x-auto whitespace-pre-wrap leading-relaxed">
{`[2026-11-27 18:22:04] ERROR sqlalchemy.pool.impl.AsyncAdaptedQueuePool: QueuePool limit of size 20 overflow 10 reached, connection timed out, timeout 30.00
[2026-11-27 18:22:05] WARNING starlette.middleware.errors: ClientDisconnect received during streaming response
[2026-11-27 18:22:05] INFO pg_stat_activity: pid 48211 state='idle in transaction' xact_start='2026-11-27 18:21:35'`}
                    </pre>
                  </div>

                  <div>
                    <div className="text-xs font-medium text-slate-300 mb-1">Parsed Stack Trace</div>
                    <pre className="p-3.5 rounded-xl bg-[#08090f] border border-[#1b1f30] font-mono text-xs text-rose-300/90 overflow-x-auto whitespace-pre-wrap leading-relaxed">
{`Traceback (most recent call last):
  File "/app/api/endpoints/stream.py", line 42, in sse_endpoint
    async for event in generate_events(db_session):
  File "/app/db/session.py", line 18, in get_async_session
    session = AsyncSession()
    yield session
  File "/usr/local/lib/python3.11/site-packages/sqlalchemy/pool/base.py", line 482, in checkout
TimeoutError: QueuePool limit of size 20 overflow 10 reached`}
                    </pre>
                  </div>
                </div>
              )}

              {/* Tab 3: Root Cause & Hypotheses */}
              {activeTab === "rootcause" && (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-indigo-950/20 border border-indigo-500/30">
                    <div className="flex items-center gap-2 text-indigo-300 font-semibold text-xs mb-2">
                      <Sparkles className="w-4 h-4 text-indigo-400" />
                      Primary Root Cause Hypothesis
                    </div>
                    <p className="text-xs text-slate-200 leading-relaxed">
                      {investigation.likelyRootCause}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-200">
                      Alternative Causes Evaluated &amp; Discarded
                    </div>
                    <div className="p-3 rounded-xl bg-[#121522] border border-[#1e243a] text-xs space-y-1">
                      <div className="font-semibold text-amber-300">Hypothesis B: Postgres max_connections ceiling</div>
                      <p className="text-slate-400">
                        Discarded because database server has max_connections=500 and only 30 active backends were observed.
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-[#121522] border border-[#1e243a] text-xs space-y-1">
                      <div className="font-semibold text-amber-300">Hypothesis C: Deadlock on user table</div>
                      <p className="text-slate-400">
                        Discarded because queries were read-only SELECT statements without row locks.
                      </p>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-[#121522] border border-[#1e243a]">
                    <div className="text-xs font-semibold text-slate-300 mb-1">Missing Information</div>
                    <p className="text-xs text-slate-400">
                      Server TCP keepalive settings and Starlette streaming timeout configuration would confirm whether disconnect callbacks are registered.
                    </p>
                  </div>
                </div>
              )}

              {/* Tab 4: Suggested Fix (Code Diff) */}
              {activeTab === "fix" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-white">Surgical Patch Recommendation</h3>
                      <p className="text-xs text-slate-400">
                        Target: <code className="text-indigo-300 font-mono">app/db/session.py</code>
                      </p>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      Zero Side-Effects Flagged
                    </span>
                  </div>

                  {/* Readable Code Diff Viewer */}
                  <div className="rounded-xl overflow-hidden border border-[#202538] font-mono text-xs bg-[#090b12]">
                    <div className="bg-[#121522] px-4 py-2 border-b border-[#202538] text-slate-400 flex items-center justify-between">
                      <span>app/db/session.py</span>
                      <span className="text-[11px] text-slate-400">Unified Diff</span>
                    </div>
                    <div className="p-4 space-y-1 leading-relaxed">
                      <div className="text-slate-400">@@ -15,7 +15,11 @@ async def get_async_session():</div>
                      <div className="text-rose-400/90 bg-rose-950/30 -mx-4 px-4 py-0.5">
                        -     session = AsyncSessionFactory()
                      </div>
                      <div className="text-rose-400/90 bg-rose-950/30 -mx-4 px-4 py-0.5">
                        -     yield session
                      </div>
                      <div className="text-emerald-400/90 bg-emerald-950/30 -mx-4 px-4 py-0.5">
                        +     async with AsyncSessionFactory() as session:
                      </div>
                      <div className="text-emerald-400/90 bg-emerald-950/30 -mx-4 px-4 py-0.5">
                        +         try:
                      </div>
                      <div className="text-emerald-400/90 bg-emerald-950/30 -mx-4 px-4 py-0.5">
                        +             yield session
                      </div>
                      <div className="text-emerald-400/90 bg-emerald-950/30 -mx-4 px-4 py-0.5">
                        +         finally:
                      </div>
                      <div className="text-emerald-400/90 bg-emerald-950/30 -mx-4 px-4 py-0.5">
                        +             await session.close()
                      </div>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#121522] border border-[#1e243a] text-xs">
                    <span className="font-semibold text-slate-200">Fix Explanation:</span>
                    <p className="text-slate-400 mt-1 leading-relaxed">
                      Wrapping the dependency in an asynchronous context manager guarantees that the database connection is returned to the pool even when an unhandled generator exception (such as ClientDisconnect) is thrown.
                    </p>
                  </div>
                </div>
              )}

              {/* Tab 5: Test Cases */}
              {activeTab === "testcases" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-white">Generated Reproduction Test Suite</h3>
                      <p className="text-xs text-slate-400">
                        Framework: <span className="font-mono text-indigo-300">pytest-asyncio</span>
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(`import pytest\nfrom starlette.requests import ClientDisconnect...`);
                        alert("Reproduction test suite copied to clipboard!");
                      }}
                      className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#141826] hover:bg-[#1f243a] text-slate-300 text-xs border border-[#222940]"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Test Code</span>
                    </button>
                  </div>

                  <div className="rounded-xl overflow-hidden border border-[#202538] font-mono text-xs bg-[#090b12]">
                    <div className="bg-[#121522] px-4 py-2 border-b border-[#202538] text-slate-400">
                      tests/reproduction/test_session_leak.py
                    </div>
                    <pre className="p-4 text-slate-300 overflow-x-auto leading-relaxed">
{`import pytest
from starlette.requests import ClientDisconnect
from app.db.session import engine, get_async_session

@pytest.mark.asyncio
async def test_session_leak_on_client_disconnect(async_client):
    """
    ReproForge Automated Reproduction:
    Verify that prematurely aborting a streaming SSE endpoint
    releases database connection back to the AsyncAdaptedQueuePool.
    """
    initial_checkedout = engine.pool.checkedout()

    # Trigger endpoint with simulated client termination
    with pytest.raises(ClientDisconnect):
        async with async_client.stream("GET", "/api/v1/events/stream") as response:
            raise ClientDisconnect()

    # Connection pool must return to baseline
    assert engine.pool.checkedout() == initial_checkedout, (
        f"Connection leak detected! Pool has {engine.pool.checkedout()} checked out."
    )`}
                    </pre>
                  </div>
                </div>
              )}

              {/* Tab 6: Audit History */}
              {activeTab === "history" && (
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-white mb-2">Investigation Event Log</h3>
                  <div className="space-y-2 text-xs">
                    <div className="p-3 rounded-xl bg-[#121522] border border-[#1e243a] flex items-center justify-between">
                      <div>
                        <span className="font-semibold text-slate-200">Analysis completed</span>
                        <p className="text-slate-400 mt-0.5">Gemini 1.5 Pro synthesized 96% confidence hypothesis</p>
                      </div>
                      <span className="text-[11px] font-mono text-slate-400">Nov 27, 19:15</span>
                    </div>

                    <div className="p-3 rounded-xl bg-[#121522] border border-[#1e243a] flex items-center justify-between">
                      <div>
                        <span className="font-semibold text-slate-200">RAG Context Ingested</span>
                        <p className="text-slate-400 mt-0.5">Retrieved 3 chunks from architecture-guide.md</p>
                      </div>
                      <span className="text-[11px] font-mono text-slate-400">Nov 27, 18:32</span>
                    </div>

                    <div className="p-3 rounded-xl bg-[#121522] border border-[#1e243a] flex items-center justify-between">
                      <div>
                        <span className="font-semibold text-slate-200">Incident Created</span>
                        <p className="text-slate-400 mt-0.5">Submitted by Alex Vance via Web UI</p>
                      </div>
                      <span className="text-[11px] font-mono text-slate-400">Nov 27, 18:30</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
