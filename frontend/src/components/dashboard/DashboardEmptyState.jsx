"use client";

import React from "react";
import Link from "next/link";
import { Terminal, Plus, Sparkles, BookOpen } from "lucide-react";

export function DashboardEmptyState({ onSeedDemo }) {
  return (
    <div className="py-16 px-6 text-center max-w-lg mx-auto">
      <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 mb-5 shadow-lg shadow-indigo-600/10">
        <Terminal className="w-7 h-7" />
      </div>

      <h3 className="text-lg font-bold text-white mb-2">
        No active investigations in this workspace
      </h3>

      <p className="text-xs text-slate-400 leading-relaxed mb-6">
        Submit error logs, Python/JS stack traces, or failing API request payloads to launch your first root-cause investigation with automated test generation.
      </p>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
        <Link
          href="/investigations/new"
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs shadow-md shadow-indigo-600/25 transition-all"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Investigation</span>
        </Link>

        {onSeedDemo && (
          <button
            onClick={onSeedDemo}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#141724] hover:bg-[#1d2235] text-slate-300 font-medium text-xs border border-[#232940] transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span>Load Demo Incidents</span>
          </button>
        )}

        <Link
          href="/knowledge"
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-slate-400 hover:text-white text-xs transition-colors"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Knowledge Base</span>
        </Link>
      </div>
    </div>
  );
}
