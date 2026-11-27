"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { DashboardMetrics } from "@/components/dashboard/DashboardMetrics";
import { RecentInvestigationsTable } from "@/components/dashboard/RecentInvestigationsTable";
import { ErrorDistributionChart } from "@/components/dashboard/ErrorDistributionChart";
import { ActivityTrendChart } from "@/components/dashboard/ActivityTrendChart";
import { AffectedModulesList } from "@/components/dashboard/AffectedModulesList";
import { RecentFindingsFeed } from "@/components/dashboard/RecentFindingsFeed";
import { DashboardEmptyState } from "@/components/dashboard/DashboardEmptyState";
import {
  MOCK_METRICS,
  MOCK_INVESTIGATIONS,
  MOCK_ACTIVITY_TRENDS,
  MOCK_CATEGORY_DISTRIBUTION,
  MOCK_AFFECTED_MODULES,
  MOCK_RECENT_FINDINGS,
} from "@/lib/mockData";
import {
  Plus,
  BarChart2,
  PieChart,
  Code2,
  Sparkles,
  ToggleLeft,
  ToggleRight,
  RefreshCw,
} from "lucide-react";

export default function DashboardPage() {
  const [isEmptyState, setIsEmptyState] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
    }, 600);
  };

  return (
    <AppShell>
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Dashboard Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#1a1e2d]">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                Investigation Overview
              </h1>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                LIVE CLUSTER
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Real-time failure triage, automated root-cause hypotheses, and reproduction telemetry.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* View State Toggle (Demo vs Empty State) */}
            <button
              onClick={() => setIsEmptyState(!isEmptyState)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#121522] border border-[#202538] hover:border-[#2b324b] text-xs text-slate-400 hover:text-slate-200 transition-colors"
              title="Toggle between populated demo data and fresh empty workspace"
            >
              {isEmptyState ? (
                <ToggleLeft className="w-4 h-4 text-slate-400" />
              ) : (
                <ToggleRight className="w-4 h-4 text-indigo-400" />
              )}
              <span>{isEmptyState ? "Empty State View" : "Populated Data View"}</span>
            </button>

            {/* Refresh Button */}
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="p-2 rounded-xl bg-[#121522] border border-[#202538] text-slate-400 hover:text-white hover:border-[#2b324b] transition-colors"
              title="Refresh telemetry"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-indigo-400" : ""}`} />
            </button>

            {/* Quick Create CTA */}
            <Link
              href="/investigations/new"
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium shadow-md shadow-indigo-600/25 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Investigation</span>
            </Link>
          </div>
        </div>

        {/* Dynamic Content: Empty State vs Full Dashboard */}
        {isEmptyState ? (
          <div className="rounded-2xl border border-[#1e2235] bg-[#0c0d15] p-6">
            <DashboardEmptyState onSeedDemo={() => setIsEmptyState(false)} />
          </div>
        ) : (
          <>
            {/* Top Stat Metrics */}
            <DashboardMetrics metrics={MOCK_METRICS} />

            {/* Main Visual Analytics Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Activity Trend Chart (2 columns on lg) */}
              <div className="lg:col-span-2 p-5 rounded-2xl bg-[#0c0d15] border border-[#1e2235] shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <BarChart2 className="w-4 h-4 text-indigo-400" />
                    <h3 className="text-sm font-semibold text-white">Investigation Activity</h3>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400">Past 14 Days</span>
                </div>
                <ActivityTrendChart data={MOCK_ACTIVITY_TRENDS} />
              </div>

              {/* Error Category Distribution (1 column on lg) */}
              <div className="p-5 rounded-2xl bg-[#0c0d15] border border-[#1e2235] shadow-sm flex flex-col justify-between">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <PieChart className="w-4 h-4 text-indigo-400" />
                    <h3 className="text-sm font-semibold text-white">Error Categories</h3>
                  </div>
                  <span className="text-[11px] font-mono text-indigo-400">7 Classes</span>
                </div>
                <ErrorDistributionChart data={MOCK_CATEGORY_DISTRIBUTION} />
              </div>
            </div>

            {/* Bottom Row: Affected Modules & Recent AI Findings */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Most Frequently Affected Modules */}
              <div className="p-5 rounded-2xl bg-[#0c0d15] border border-[#1e2235] shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Code2 className="w-4 h-4 text-indigo-400" />
                    <h3 className="text-sm font-semibold text-white">Most Affected Modules</h3>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400">High Blast Radius</span>
                </div>
                <AffectedModulesList modules={MOCK_AFFECTED_MODULES} />
              </div>

              {/* Recent AI Findings Feed (2 columns) */}
              <div className="lg:col-span-2 p-5 rounded-2xl bg-[#0c0d15] border border-[#1e2235] shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-indigo-400" />
                    <h3 className="text-sm font-semibold text-white">Recent AI Root Cause Insights</h3>
                  </div>
                  <span className="text-[11px] font-mono text-emerald-400">Gemini 1.5 Analyzed</span>
                </div>
                <RecentFindingsFeed findings={MOCK_RECENT_FINDINGS} />
              </div>
            </div>

            {/* Recent Investigations Master Table */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold text-white">Active Investigations</h3>
                  <p className="text-xs text-slate-400">
                    Filter, inspect hypotheses, and trigger reproduction test suites.
                  </p>
                </div>
                <Link
                  href="/investigations"
                  className="text-xs text-indigo-400 hover:text-indigo-300 font-medium"
                >
                  View all 28 &rarr;
                </Link>
              </div>

              <RecentInvestigationsTable investigations={MOCK_INVESTIGATIONS} />
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
