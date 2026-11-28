"use client";

import React, { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { Sidebar } from "./Sidebar";
import { TopNav } from "./TopNav";

export function AppShell({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const {
    authStatus,
    sessionError,
    retrySession,
    workspaceLoading,
    workspaceError,
    workspaces,
    refreshWorkspaces,
  } = useAuth();

  useEffect(() => {
    if (authStatus === "unauthenticated") {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [authStatus, pathname, router]);

  if (authStatus === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#08090d] text-sm text-slate-400">
        Checking your session…
      </div>
    );
  }

  if (authStatus === "error") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#08090d] text-center">
        <p className="text-sm text-rose-300">{sessionError}</p>
        <button
          onClick={retrySession}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm text-white hover:bg-indigo-500"
        >
          Retry
        </button>
      </div>
    );
  }

  if (authStatus !== "authenticated") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#08090d] text-sm text-slate-400">
        Redirecting to sign in…
      </div>
    );
  }

  if (workspaceLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#08090d] text-sm text-slate-400">
        Loading your workspaces…
      </div>
    );
  }

  if (workspaceError && workspaces.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#08090d] text-center">
        <p role="alert" className="text-sm text-rose-300">
          {workspaceError}
        </p>
        <button
          onClick={refreshWorkspaces}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm text-white hover:bg-indigo-500"
        >
          Retry
        </button>
      </div>
    );
  }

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
