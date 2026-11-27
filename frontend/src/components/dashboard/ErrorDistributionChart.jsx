"use client";

import React, { useState, useEffect } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

export function ErrorDistributionChart({ data }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="h-64 flex items-center justify-center text-xs text-slate-400">
        Loading chart data...
      </div>
    );
  }

  return (
    <div className="h-64 flex flex-col justify-between">
      <div className="h-44 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip
              contentStyle={{
                backgroundColor: "#111422",
                borderColor: "#252b42",
                borderRadius: "10px",
                color: "#e2e8f0",
                fontSize: "12px",
              }}
              itemStyle={{ color: "#e2e8f0" }}
            />
            <Pie
              data={data}
              dataKey="count"
              nameKey="category"
              cx="50%"
              cy="50%"
              innerRadius={45}
              outerRadius={70}
              paddingAngle={4}
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} stroke="#0c0e16" strokeWidth={2} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Legend */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-1 pt-2 border-t border-[#1e2235] text-[11px]">
        {data.slice(0, 4).map((item) => (
          <div key={item.category} className="flex items-center justify-between text-slate-400">
            <div className="flex items-center gap-1.5 truncate">
              <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }} />
              <span className="truncate">{item.category}</span>
            </div>
            <span className="font-mono text-slate-300 font-medium">{item.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
