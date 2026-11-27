"use client";

import React from "react";
import { Sidebar } from "./Sidebar";
import { TopNav } from "./TopNav";

export function AppShell({ children }) {
  return (
    <div className="flex h-screen w-full bg-[#08090d] text-slate-100 overflow-hidden font-sans">
      {/* Persistent Sidebar */}
      <Sidebar />

      {/* Main App Container */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <TopNav />
        <main className="flex-1 overflow-y-auto bg-[#08090d] p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
