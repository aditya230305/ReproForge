"use client";

import React from "react";
import { Code2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function AffectedModulesList({ modules }) {
  return (
    <div className="space-y-3">
      {modules.map((item) => (
        <div key={item.module} className="group">
          <div className="flex items-center justify-between text-xs mb-1">
            <div className="flex items-center gap-1.5 truncate">
              <Code2 className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0" />
              <span className="font-mono text-slate-300 truncate group-hover:text-indigo-300 transition-colors">
                {item.module}
              </span>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0 font-mono text-[11px]">
              <span className="text-slate-400">{item.count} incidents</span>
              <span className="text-indigo-400 font-semibold">{item.percentage}%</span>
            </div>
          </div>
          {/* Progress bar */}
          <div className="w-full h-1.5 bg-[#171b29] rounded-full overflow-hidden">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-500",
                item.severity === "critical"
                  ? "bg-rose-500"
                  : item.severity === "high"
                  ? "bg-amber-500"
                  : "bg-indigo-500"
              )}
              style={{ width: `${item.percentage * 3.5}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
