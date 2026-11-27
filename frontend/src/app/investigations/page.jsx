"use client";

import React from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { RecentInvestigationsTable } from "@/components/dashboard/RecentInvestigationsTable";
import { MOCK_INVESTIGATIONS } from "@/lib/mockData";
import { Plus, SearchCode } from "lucide-react";

export default function InvestigationsListPage() {
  return (
    <AppShell>
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#1a1e2d]">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <SearchCode className="w-5 h-5 text-indigo-400" />
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                Investigations Directory
              </h1>
            </div>
            <p className="text-xs text-slate-400">
              Browse, filter, and inspect all application failure reproductions across your workspace.
            </p>
          </div>

          <Link
            href="/investigations/new"
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium shadow-md shadow-indigo-600/25 transition-all self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Investigation</span>
          </Link>
        </div>

        {/* Master Table */}
        <RecentInvestigationsTable investigations={MOCK_INVESTIGATIONS} />
      </div>
    </AppShell>
  );
}
