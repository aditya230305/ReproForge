"use client";

import React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { ActivityTrendChart } from "@/components/dashboard/ActivityTrendChart";
import { ErrorDistributionChart } from "@/components/dashboard/ErrorDistributionChart";
import { AffectedModulesList } from "@/components/dashboard/AffectedModulesList";
import {
  MOCK_ACTIVITY_TRENDS,
  MOCK_CATEGORY_DISTRIBUTION,
  MOCK_AFFECTED_MODULES,
  MOCK_METRICS,
} from "@/lib/mockData";
import { BarChart3, TrendingUp, AlertTriangle, ShieldCheck, CheckCircle2 } from "lucide-react";

export default function AnalyticsPage() {
  return (
    <AppShell>
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#1a1e2d]">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <BarChart3 className="w-5 h-5 text-indigo-400" />
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                Reliability &amp; Error Telemetry Analytics
              </h1>
            </div>
            <p className="text-xs text-slate-400">
              Aggregated failure patterns, MTTR metrics, and reproduction reliability trends across services.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono px-2 py-1 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              Real-time DB Aggregation
            </span>
          </div>
        </div>

        {/* Top KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-[#0c0d15] border border-[#1e2235]">
            <span className="text-xs text-slate-400">Mean Time To Repro</span>
            <div className="text-2xl font-bold font-mono text-white mt-1">1.4h</div>
            <span className="text-[10px] text-emerald-400">68% faster than manual triage</span>
          </div>
          <div className="p-4 rounded-2xl bg-[#0c0d15] border border-[#1e2235]">
            <span className="text-xs text-slate-400">Hypothesis Accuracy</span>
            <div className="text-2xl font-bold font-mono text-emerald-400 mt-1">92.4%</div>
            <span className="text-[10px] text-slate-400">Verified by user resolutions</span>
          </div>
          <div className="p-4 rounded-2xl bg-[#0c0d15] border border-[#1e2235]">
            <span className="text-xs text-slate-400">Total Incidents Analyzed</span>
            <div className="text-2xl font-bold font-mono text-indigo-300 mt-1">
              {MOCK_METRICS.totalInvestigations}
            </div>
            <span className="text-[10px] text-slate-400">Across 3 environments</span>
          </div>
          <div className="p-4 rounded-2xl bg-[#0c0d15] border border-[#1e2235]">
            <span className="text-xs text-slate-400">Automated Pytest Suites</span>
            <div className="text-2xl font-bold font-mono text-violet-400 mt-1">28</div>
            <span className="text-[10px] text-slate-400">Exported to CI/CD pipelines</span>
          </div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 p-5 rounded-2xl bg-[#0c0d15] border border-[#1e2235]">
            <h3 className="text-sm font-semibold text-white mb-4">
              Incident Frequency vs Resolved Rate
            </h3>
            <ActivityTrendChart data={MOCK_ACTIVITY_TRENDS} />
          </div>

          <div className="p-5 rounded-2xl bg-[#0c0d15] border border-[#1e2235]">
            <h3 className="text-sm font-semibold text-white mb-4">Error Category Breakdown</h3>
            <ErrorDistributionChart data={MOCK_CATEGORY_DISTRIBUTION} />
          </div>
        </div>

        {/* Affected Modules */}
        <div className="p-5 rounded-2xl bg-[#0c0d15] border border-[#1e2235]">
          <h3 className="text-sm font-semibold text-white mb-4">
            Most Affected Codebase Modules &amp; Failure Concentration
          </h3>
          <AffectedModulesList modules={MOCK_AFFECTED_MODULES} />
        </div>
      </div>
    </AppShell>
  );
}
