"use client";

import React from "react";
import Link from "next/link";
import { Sparkles, ArrowRight } from "lucide-react";

export function RecentFindingsFeed({ findings }) {
  return (
    <div className="space-y-3">
      {findings.map((finding) => (
        <div
          key={finding.id}
          className="p-3.5 rounded-xl bg-[#0f121d] border border-[#1e2335] hover:border-indigo-500/40 transition-all group"
        >
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-1.5 text-indigo-300 font-medium text-xs">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              <span className="truncate">{finding.title}</span>
            </div>
            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              {finding.confidence}% confidence
            </span>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">
            {finding.rootCauseSnippet}
          </p>

          <div className="flex items-center justify-between mt-2 pt-2 border-t border-[#191d2c] text-[11px]">
            <span className="text-slate-400">{finding.timestamp}</span>
            <Link
              href={`/investigations/${finding.investigationId}`}
              className="flex items-center gap-1 text-indigo-400 hover:text-indigo-300 transition-colors font-medium"
            >
              <span>Inspect details</span>
              <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
        </div>
      ))}
    </div>
  );
}
