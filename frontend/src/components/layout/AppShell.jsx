"use client";

import React, { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { Sidebar } from "./Sidebar";
import { TopNav } from "./TopNav";

function StatusScreen({ title, detail, action, onAction, busy = false }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#111210] px-5 text-[#eeeee8]">
      <section className="w-full max-w-md rounded-2xl border border-[#30312c] bg-[#191a17] p-7 text-center">
        <div className="mx-auto mb-5 grid h-11 w-11 place-items-center rounded-xl bg-[#c7ef71] text-lg font-semibold text-[#222817]">R</div>
        <h1 className="text-lg font-semibold">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-[#9b9c91]">{detail}</p>
        {action && <button onClick={onAction} disabled={busy} className="mt-5 rounded-lg bg-[#c7ef71] px-4 py-2.5 text-sm font-semibold text-[#222817] disabled:opacity-60">{busy ? "Retrying…" : action}</button>}
      </section>
    </main>
  );
}

export function AppShell({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const { authStatus, sessionError, retrySession, workspaceLoading, workspaceError, workspaces, refreshWorkspaces } = useAuth();

  useEffect(() => {
    if (authStatus === "unauthenticated") router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [authStatus, pathname, router]);

  if (authStatus === "loading") return <StatusScreen title="Checking your session" detail="Connecting to your ReproForge account…" busy />;
  if (authStatus === "error") return <StatusScreen title="Can’t reach the application server" detail={`${sessionError} Check that the backend is running and BACKEND_API_URL points to it, then retry.`} action="Retry connection" onAction={retrySession} />;
  if (authStatus !== "authenticated") return <StatusScreen title="Taking you to sign in" detail="Your session has ended or you are not signed in." busy />;
  if (workspaceLoading) return <StatusScreen title="Loading your workspace" detail="Fetching the workspaces available to your account…" busy />;
  if (workspaceError && workspaces.length === 0) return <StatusScreen title="Your workspaces didn’t load" detail={workspaceError} action="Try again" onAction={refreshWorkspaces} />;

  return (
    <div className="min-h-screen bg-[#111210] text-[#eeeee8] md:flex">
      <Sidebar />
      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <TopNav />
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
          <div className="mx-auto w-full max-w-[1440px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
