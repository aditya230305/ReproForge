"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Terminal,
  ArrowRight,
  ShieldAlert,
  Sparkles,
  Bug,
  FileCode,
  Layers,
  Database,
  Lock,
  Cpu,
  CheckCircle2,
  ChevronRight,
  GitPullRequest,
  Zap,
} from "lucide-react";

export default function LandingPage() {
  const [activeTab, setActiveTab] = useState("rootcause");

  return (
    <div className="min-h-screen bg-[#08090d] text-slate-100 selection:bg-indigo-500/30 selection:text-indigo-200">
      {/* Top Marketing Navigation */}
      <nav className="sticky top-0 z-50 border-b border-[#1a1e2d] bg-[#08090d]/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 shadow-md shadow-indigo-500/20">
              <Terminal className="w-5 h-5 text-white" />
            </div>
            <span className="font-semibold text-base tracking-tight text-white">
              ReproForge
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              Developer SaaS
            </span>
          </div>

          <div className="hidden md:flex items-center gap-8 text-xs font-medium text-slate-400">
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-white transition-colors">How It Works</a>
            <a href="#preview" className="hover:text-white transition-colors">Investigation Preview</a>
            <a href="#security" className="hover:text-white transition-colors">Architecture &amp; Security</a>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="text-xs font-medium text-slate-300 hover:text-white px-3.5 py-1.5 rounded-lg hover:bg-[#151928] transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/dashboard"
              className="flex items-center gap-1.5 text-xs font-medium text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 px-4 py-2 rounded-xl shadow-md shadow-indigo-600/25 transition-all"
            >
              <span>Launch Platform</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-24 pb-20 px-6 max-w-7xl mx-auto text-center">
        {/* Glow ambient background effect */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-gradient-to-b from-indigo-500/15 via-violet-500/5 to-transparent blur-3xl pointer-events-none -z-10" />

        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-medium mb-6 animate-pulse">
          <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
          <span>Next-Gen Root Cause Reproduction Engine</span>
        </div>

        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-white max-w-4xl mx-auto leading-tight">
          Debug Smarter. <br />
          <span className="bg-gradient-to-r from-indigo-400 via-violet-300 to-purple-400 bg-clip-text text-transparent">
            Reproduce Faster.
          </span>
        </h1>

        <p className="mt-6 text-lg sm:text-xl text-slate-400 max-w-2xl mx-auto font-normal leading-relaxed">
          Turn application failures into actionable investigations with AI-powered root cause analysis, reproducible test cases, and surgical patch generation.
        </p>

        {/* CTA Buttons */}
        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            href="/investigations/new"
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm shadow-xl shadow-indigo-600/30 hover:shadow-indigo-600/50 transition-all"
          >
            <Zap className="w-4 h-4 text-indigo-200" />
            <span>Start Investigating</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/dashboard"
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#141724] hover:bg-[#1c2134] text-slate-200 font-medium text-sm border border-[#22283d] hover:border-slate-600 transition-all"
          >
            <span>Explore Demo Dashboard</span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </Link>
        </div>

        {/* Badges / Metrics Row */}
        <div className="mt-14 pt-8 border-t border-[#1a1e2d] grid grid-cols-2 sm:grid-cols-4 gap-6 max-w-3xl mx-auto text-left">
          <div className="p-3 rounded-xl bg-[#0e1017] border border-[#1e2235]">
            <div className="text-xl font-bold text-white font-mono">94%</div>
            <div className="text-xs text-slate-400 mt-0.5">Average Root Cause Confidence</div>
          </div>
          <div className="p-3 rounded-xl bg-[#0e1017] border border-[#1e2235]">
            <div className="text-xl font-bold text-white font-mono">1.4h</div>
            <div className="text-xs text-slate-400 mt-0.5">Mean Time to Reproduction</div>
          </div>
          <div className="p-3 rounded-xl bg-[#0e1017] border border-[#1e2235]">
            <div className="text-xl font-bold text-white font-mono">pytest &amp; Jest</div>
            <div className="text-xs text-slate-400 mt-0.5">Automated Test Suites</div>
          </div>
          <div className="p-3 rounded-xl bg-[#0e1017] border border-[#1e2235]">
            <div className="text-xl font-bold text-white font-mono">pgvector RAG</div>
            <div className="text-xs text-slate-400 mt-0.5">Ground-Truth Knowledge Base</div>
          </div>
        </div>
      </section>

      {/* Interactive Product Preview Section */}
      <section id="preview" className="py-16 px-6 max-w-6xl mx-auto">
        <div className="text-center mb-8">
          <span className="text-xs font-semibold text-indigo-400 uppercase tracking-wider">
            Live Investigation Inspector
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
            Real Developer Incident Reproduction
          </h2>
          <p className="text-sm text-slate-400 mt-1 max-w-xl mx-auto">
            ReproForge extracts stack traces, normalizes logs, retrieves documentation via RAG, and produces high-confidence diagnoses.
          </p>
        </div>

        {/* Mock Inspector Card Window */}
        <div className="rounded-2xl border border-[#23293f] bg-[#0c0e16] shadow-2xl overflow-hidden">
          {/* Window Header */}
          <div className="px-5 py-3.5 bg-[#10131f] border-b border-[#1e2437] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-rose-500/80" />
              <span className="w-3 h-3 rounded-full bg-amber-500/80" />
              <span className="w-3 h-3 rounded-full bg-emerald-500/80" />
              <span className="ml-3 font-mono text-xs text-slate-400">
                incident-inv-901 / FastAPI AsyncSession Connection Exhaustion
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-rose-500/10 text-rose-400 border border-rose-500/20">
                CRITICAL
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                HYPOTHESIZED (96% CONFIDENCE)
              </span>
            </div>
          </div>

          {/* Inspector Navigation Tabs */}
          <div className="flex items-center border-b border-[#1e2437] bg-[#0d0f19] px-4">
            <button
              onClick={() => setActiveTab("overview")}
              className={`px-4 py-2.5 text-xs font-medium border-b-2 transition-colors ${
                activeTab === "overview"
                  ? "border-indigo-500 text-indigo-300"
                  : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
            >
              1. Incident Overview
            </button>
            <button
              onClick={() => setActiveTab("rootcause")}
              className={`px-4 py-2.5 text-xs font-medium border-b-2 transition-colors ${
                activeTab === "rootcause"
                  ? "border-indigo-500 text-indigo-300"
                  : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
            >
              2. AI Root Cause &amp; Facts
            </button>
            <button
              onClick={() => setActiveTab("diff")}
              className={`px-4 py-2.5 text-xs font-medium border-b-2 transition-colors ${
                activeTab === "diff"
                  ? "border-indigo-500 text-indigo-300"
                  : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
            >
              3. Suggested Code Diff
            </button>
            <button
              onClick={() => setActiveTab("test")}
              className={`px-4 py-2.5 text-xs font-medium border-b-2 transition-colors ${
                activeTab === "test"
                  ? "border-indigo-500 text-indigo-300"
                  : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
            >
              4. Generated Pytest Case
            </button>
          </div>

          {/* Inspector Tab Content Area */}
          <div className="p-6 text-sm">
            {activeTab === "overview" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-3.5 rounded-xl bg-[#121522] border border-[#20263b]">
                    <div className="text-[11px] text-slate-400 uppercase font-semibold">Failing Module</div>
                    <div className="font-mono text-xs text-indigo-300 mt-1">app/db/session.py</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#121522] border border-[#20263b]">
                    <div className="text-[11px] text-slate-400 uppercase font-semibold">Identified Function</div>
                    <div className="font-mono text-xs text-indigo-300 mt-1">get_async_session()</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#121522] border border-[#20263b]">
                    <div className="text-[11px] text-slate-400 uppercase font-semibold">Category</div>
                    <div className="font-mono text-xs text-indigo-300 mt-1">Database / Connection Exhaustion</div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-[#121522] border border-[#20263b]">
                  <h4 className="text-xs font-semibold text-slate-200 mb-2">Submitted Bug Description</h4>
                  <p className="text-xs text-slate-400 leading-relaxed font-mono">
                    Under a load spike of 500 concurrent users streaming SSE endpoints, the PostgreSQL database pool hits pool_size=20 overflow=10 limit. New requests block on TimeoutError. Active connections in pg_stat_activity remain &apos;idle in transaction&apos;.
                  </p>
                </div>
              </div>
            )}

            {activeTab === "rootcause" && (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-indigo-950/20 border border-indigo-500/30">
                  <div className="flex items-center gap-2 mb-2">
                    <Sparkles className="w-4 h-4 text-indigo-400" />
                    <span className="font-semibold text-xs text-indigo-200">
                      Identified Root Cause (Hypothesized — 96% Confidence)
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    FastAPI dependency generator <code className="text-indigo-300 bg-indigo-950/50 px-1 py-0.5 rounded font-mono">get_async_session</code> yielded the session inside a generator loop without wrapping the session release in a mandatory <code className="text-indigo-300 bg-indigo-950/50 px-1 py-0.5 rounded font-mono">finally: await session.close()</code> block. When client connections terminate prematurely, the generator teardown was aborted.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-3.5 rounded-xl bg-[#121522] border border-[#20263b]">
                    <div className="text-[11px] font-semibold text-emerald-400 uppercase mb-1">
                      Observed Facts (From Evidence)
                    </div>
                    <ul className="text-xs text-slate-400 space-y-1 list-disc list-inside font-mono">
                      <li>Postgres pool timeout after 30.0s elapsed</li>
                      <li>ClientDisconnect triggered in Starlette HTTP parser</li>
                      <li>session.commit() never invoked on aborted streams</li>
                    </ul>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#121522] border border-[#20263b]">
                    <div className="text-[11px] font-semibold text-amber-400 uppercase mb-1">
                      Alternative Hypotheses Considered
                    </div>
                    <ul className="text-xs text-slate-400 space-y-1 list-disc list-inside font-mono">
                      <li>Slow query locking rows (Discarded: query runtime &lt; 2ms)</li>
                      <li>PostgreSQL max_connections ceiling (Discarded: DB config=500)</li>
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "diff" && (
              <div className="rounded-xl overflow-hidden border border-[#20263b] font-mono text-xs bg-[#090b12]">
                <div className="bg-[#121522] px-4 py-2 border-b border-[#20263b] flex items-center justify-between text-slate-400">
                  <span className="text-slate-300">app/db/session.py</span>
                  <span className="text-[11px]">Surgical Patch Preview</span>
                </div>
                <div className="p-4 space-y-1 leading-relaxed">
                  <div className="text-slate-400">  async def get_async_session():</div>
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
            )}

            {activeTab === "test" && (
              <div className="rounded-xl overflow-hidden border border-[#20263b] font-mono text-xs bg-[#090b12]">
                <div className="bg-[#121522] px-4 py-2 border-b border-[#20263b] flex items-center justify-between text-slate-400">
                  <span className="text-slate-300">tests/reproduction/test_session_leak.py</span>
                  <span className="text-indigo-400">pytest-asyncio</span>
                </div>
                <div className="p-4 space-y-1 leading-relaxed text-slate-300">
                  <div className="text-slate-400"># Generated by ReproForge Reproduction Engine</div>
                  <div className="text-indigo-400">@pytest.mark.asyncio</div>
                  <div>async def test_session_closed_on_client_disconnect(test_client):</div>
                  <div className="pl-4 text-slate-400"># Simulate premature TCP disconnect during stream</div>
                  <div className="pl-4">with pytest.raises(ClientDisconnect):</div>
                  <div className="pl-8">await test_client.get(&quot;/api/v1/stream&quot;, disconnect_early=True)</div>
                  <div className="pl-4 text-slate-400"># Assert database pool returned to idle baseline</div>
                  <div className="pl-4">pool = engine.pool</div>
                  <div className="pl-4 text-emerald-400">assert pool.checkedout() == 0</div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Feature Cards Section */}
      <section id="features" className="py-20 px-6 max-w-7xl mx-auto border-t border-[#1a1e2d]">
        <div className="text-center mb-14">
          <span className="text-xs font-semibold text-indigo-400 uppercase tracking-wider">
            Engine Capabilities
          </span>
          <h2 className="text-3xl font-bold text-white mt-1">
            Built for Engineers Who Value Root Causes Over Guesswork
          </h2>
          <p className="text-sm text-slate-400 mt-2 max-w-2xl mx-auto">
            ReproForge does not invent facts. It combines evidence extraction, strict hypothesis verification, and automated test reproduction.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="p-6 rounded-2xl bg-[#0e1017] border border-[#1e2235] hover:border-indigo-500/40 transition-all group">
            <div className="w-10 h-10 rounded-xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-4 group-hover:scale-110 transition-transform">
              <Bug className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-white mb-2">Deterministic Evidence Ingestion</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Accepts application logs, Python/JS stack traces, curl commands, and code files. Extracts line numbers, file paths, and masks API tokens automatically.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-[#0e1017] border border-[#1e2235] hover:border-indigo-500/40 transition-all group">
            <div className="w-10 h-10 rounded-xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-4 group-hover:scale-110 transition-transform">
              <Database className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-white mb-2">pgvector RAG Retrieval</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Indexes your architecture docs, API specs, and runbooks. Ground truth is injected into LLM context with verified citations to prevent hallucinated fixes.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-[#0e1017] border border-[#1e2235] hover:border-indigo-500/40 transition-all group">
            <div className="w-10 h-10 rounded-xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-4 group-hover:scale-110 transition-transform">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-white mb-2">Hypothesis Discipline</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Clearly distinguishes observed facts, inferred causes, and suggested fixes. Never claims an issue is confirmed when evidence only supports a hypothesis.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-[#0e1017] border border-[#1e2235] hover:border-indigo-500/40 transition-all group">
            <div className="w-10 h-10 rounded-xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-4 group-hover:scale-110 transition-transform">
              <FileCode className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-white mb-2">Automated Reproduction Tests</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Generates executable pytest or Vitest/Jest reproduction test suites with preconditions, inputs, and assertion checks to prevent regression.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-[#0e1017] border border-[#1e2235] hover:border-indigo-500/40 transition-all group">
            <div className="w-10 h-10 rounded-xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-4 group-hover:scale-110 transition-transform">
              <GitPullRequest className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-white mb-2">Surgical Code Diff Viewer</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Inspect suggested patches side-by-side or in unified diff format with potential side-effect warnings. Never modifies user repositories automatically.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-[#0e1017] border border-[#1e2235] hover:border-indigo-500/40 transition-all group">
            <div className="w-10 h-10 rounded-xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-4 group-hover:scale-110 transition-transform">
              <Lock className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-white mb-2">Zero-Execution Sandbox Policy</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              All logs and snippets are treated as untrusted data. No uploaded code is ever executed on application servers, preserving absolute infrastructure safety.
            </p>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="py-20 px-6 max-w-7xl mx-auto border-t border-[#1a1e2d]">
        <div className="text-center mb-14">
          <span className="text-xs font-semibold text-indigo-400 uppercase tracking-wider">
            Workflow Architecture
          </span>
          <h2 className="text-3xl font-bold text-white mt-1">
            From Production Crash to Verified Fix in 4 Stages
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="p-5 rounded-xl bg-[#0c0e16] border border-[#1e2235]">
            <div className="text-2xl font-mono font-bold text-indigo-500/40 mb-3">01</div>
            <h4 className="text-sm font-semibold text-white mb-1.5">Evidence Submission</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Paste stack traces, raw log files, and failing endpoints. PII and secret tokens are stripped at the edge.
            </p>
          </div>

          <div className="p-5 rounded-xl bg-[#0c0e16] border border-[#1e2235]">
            <div className="text-2xl font-mono font-bold text-indigo-500/40 mb-3">02</div>
            <h4 className="text-sm font-semibold text-white mb-1.5">Contextual RAG Retrieval</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              PostgreSQL pgvector retrieves matching system architecture guides, schemas, and recent commits.
            </p>
          </div>

          <div className="p-5 rounded-xl bg-[#0c0e16] border border-[#1e2235]">
            <div className="text-2xl font-mono font-bold text-indigo-500/40 mb-3">03</div>
            <h4 className="text-sm font-semibold text-white mb-1.5">Multi-Hypothesis Analysis</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Gemini 1.5 analyzes execution paths, identifies the failing function, and ranks alternative hypotheses.
            </p>
          </div>

          <div className="p-5 rounded-xl bg-[#0c0e16] border border-[#1e2235]">
            <div className="text-2xl font-mono font-bold text-indigo-500/40 mb-3">04</div>
            <h4 className="text-sm font-semibold text-white mb-1.5">Reproduction &amp; Patch</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Receive a runnable reproduction test case and surgical diff with quantified confidence scoring.
            </p>
          </div>
        </div>
      </section>

      {/* Security & Technology Section */}
      <section id="security" className="py-20 px-6 max-w-7xl mx-auto border-t border-[#1a1e2d]">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            <span className="text-xs font-semibold text-indigo-400 uppercase tracking-wider">
              Enterprise Ready
            </span>
            <h2 className="text-3xl font-bold text-white mt-1 mb-4">
              Designed for Security-Conscious Engineering Teams
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed mb-6">
              ReproForge never executes uploaded code or commands. Every workspace operates in total data isolation with strict role-based access control.
            </p>

            <div className="space-y-3.5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                <span className="text-xs text-slate-300">
                  <strong className="text-white">Workspace Data Isolation:</strong> Investigations and knowledge documents are strictly partitioned by tenant ID.
                </span>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                <span className="text-xs text-slate-300">
                  <strong className="text-white">Secret Sanitization:</strong> High-entropy tokens, Bearer headers, and database credentials are automatically redacted.
                </span>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                <span className="text-xs text-slate-300">
                  <strong className="text-white">Zero Arbitrary Execution:</strong> Uploaded logs and code are parsed via AST and regex—never executed on the host.
                </span>
              </div>
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-[#0d0f17] border border-[#202538] shadow-xl">
            <div className="text-xs font-semibold text-slate-300 mb-4 flex items-center gap-2">
              <Cpu className="w-4 h-4 text-indigo-400" />
              Technology Stack Architecture
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-[#131622] border border-[#1e2437]">
                <div className="text-slate-400 text-[10px]">Frontend</div>
                <div className="font-semibold text-white mt-0.5">Next.js 15 (JSX / JavaScript)</div>
              </div>
              <div className="p-3 rounded-lg bg-[#131622] border border-[#1e2437]">
                <div className="text-slate-400 text-[10px]">Backend</div>
                <div className="font-semibold text-white mt-0.5">FastAPI &amp; SQLAlchemy 2</div>
              </div>
              <div className="p-3 rounded-lg bg-[#131622] border border-[#1e2437]">
                <div className="text-slate-400 text-[10px]">Vector Database</div>
                <div className="font-semibold text-white mt-0.5">PostgreSQL + pgvector</div>
              </div>
              <div className="p-3 rounded-lg bg-[#131622] border border-[#1e2437]">
                <div className="text-slate-400 text-[10px]">Reasoning Core</div>
                <div className="font-semibold text-white mt-0.5">Google Gemini 1.5 Pro</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#1a1e2d] py-12 px-6 bg-[#06070a] text-xs text-slate-400">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <div className="flex items-center justify-center w-6 h-6 rounded-lg bg-indigo-600 text-white font-bold text-xs">
              RF
            </div>
            <span className="font-medium text-slate-300">ReproForge</span>
            <span className="text-slate-400">• Production AI Bug Investigation Platform</span>
          </div>

          <div className="flex items-center gap-6">
            <Link href="/dashboard" className="hover:text-white transition-colors">Dashboard</Link>
            <Link href="/investigations" className="hover:text-white transition-colors">Investigations</Link>
            <Link href="/knowledge" className="hover:text-white transition-colors">Knowledge Base</Link>
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              className="hover:text-white transition-colors"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
