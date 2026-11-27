"use client";

import React from "react";
import {
  SearchCode,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Sparkles,
} from "lucide-react";

export function DashboardMetrics({ metrics }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Total Investigations */}
      <div className="p-4 rounded-2xl bg-[#0d0f17] border border-[#1e2235] hover:border-[#2a314d] transition-colors">
        <div className="flex items-center justify-between text-slate-400 mb-2">
          <span className="text-xs font-medium">Total Investigations</span>
          <div className="p-1.5 rounded-lg bg-[#161a29] text-indigo-400">
            <SearchCode className="w-4 h-4" />
          </div>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-bold font-mono text-white">
            {metrics.totalInvestigations}
          </span>
          <span className="text-[11px] text-emerald-400 font-medium">+14% this week</span>
        </div>
        <div className="mt-2 text-[11px] text-slate-400 flex items-center gap-1.5">
          <Clock className="w-3 h-3 text-slate-400" />
          <span>Avg resolution: {metrics.avgResolutionHours}h</span>
        </div>
      </div>

      {/* Open Investigations */}
      <div className="p-4 rounded-2xl bg-[#0d0f17] border border-[#1e2235] hover:border-[#2a314d] transition-colors">
        <div className="flex items-center justify-between text-slate-400 mb-2">
          <span className="text-xs font-medium">Active / Open</span>
          <div className="p-1.5 rounded-lg bg-[#161a29] text-amber-400">
            <AlertCircle className="w-4 h-4" />
          </div>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-bold font-mono text-amber-400">
            {metrics.openInvestigations}
          </span>
          <span className="text-[11px] text-slate-400 font-mono">under review</span>
        </div>
        <div className="mt-2 text-[11px] text-slate-400 flex items-center gap-1.5">
          <Sparkles className="w-3 h-3 text-indigo-400" />
          <span>Hypotheses in progress</span>
        </div>
      </div>

      {/* Resolved Investigations */}
      <div className="p-4 rounded-2xl bg-[#0d0f17] border border-[#1e2235] hover:border-[#2a314d] transition-colors">
        <div className="flex items-center justify-between text-slate-400 mb-2">
          <span className="text-xs font-medium">Resolved &amp; Verified</span>
          <div className="p-1.5 rounded-lg bg-[#161a29] text-emerald-400">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-bold font-mono text-emerald-400">
            {metrics.resolvedInvestigations}
          </span>
          <span className="text-[11px] text-emerald-400 font-mono">
            {Math.round((metrics.resolvedInvestigations / metrics.totalInvestigations) * 100)}% fix rate
          </span>
        </div>
        <div className="mt-2 text-[11px] text-slate-400 flex items-center gap-1.5">
          <span>Reproduction test suites saved</span>
        </div>
      </div>

      {/* Critical Errors */}
      <div className="p-4 rounded-2xl bg-[#0d0f17] border border-rose-950/40 hover:border-rose-800/60 transition-colors">
        <div className="flex items-center justify-between text-slate-400 mb-2">
          <span className="text-xs font-medium text-rose-300">Critical Severity</span>
          <div className="p-1.5 rounded-lg bg-rose-950/30 text-rose-400">
            <AlertTriangle className="w-4 h-4" />
          </div>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-bold font-mono text-rose-400">
            {metrics.criticalErrors}
          </span>
          <span className="text-[11px] text-rose-400/80 font-mono">needs attention</span>
        </div>
        <div className="mt-2 text-[11px] text-slate-400 flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
          <span>High impact on prod</span>
        </div>
      </div>
    </div>
  );
}
