"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, ChevronDown, Check, Building2, LogOut } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";

export function TopNav() {
  const router = useRouter();
  const {
    user,
    workspaces,
    activeWorkspace,
    selectWorkspace,
    createWorkspace,
    logout,
  } = useAuth();
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);
  const [newWorkspaceName, setNewWorkspaceName] = useState("");
  const [workspaceError, setWorkspaceError] = useState("");
  const [creatingWorkspace, setCreatingWorkspace] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const handleCreateWorkspace = async (event) => {
    event.preventDefault();
    setWorkspaceError("");
    setCreatingWorkspace(true);
    try {
      await createWorkspace(newWorkspaceName);
      setNewWorkspaceName("");
      setWorkspaceMenuOpen(false);
    } catch (error) {
      setWorkspaceError(error.message);
    } finally {
      setCreatingWorkspace(false);
    }
  };

  const handleLogout = async () => {
    setLogoutError("");
    try {
      await logout();
      router.replace("/login");
    } catch (error) {
      setLogoutError(error.message);
    }
  };

  return (
    <header className="h-16 border-b border-[#1e2235] bg-[#0c0d14]/90 backdrop-blur-md px-6 flex items-center justify-between z-20">
      <div className="relative">
        <button
          onClick={() => setWorkspaceMenuOpen((open) => !open)}
          aria-expanded={workspaceMenuOpen}
          className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-[#141724] border border-[#22283d] hover:border-indigo-500/40 text-xs font-medium text-slate-200 transition-all shadow-sm"
        >
          <Building2 className="w-3.5 h-3.5 text-indigo-400" />
          <span>{activeWorkspace?.name || "Loading workspace…"}</span>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
        </button>

        {workspaceMenuOpen && (
          <div className="absolute left-0 mt-2 w-72 rounded-xl bg-[#121522] border border-[#252b42] shadow-2xl p-1.5 z-50">
            <div className="px-2.5 py-1.5 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
              Your Workspaces
            </div>
            {workspaces.map((workspace) => (
              <button
                key={workspace.id}
                onClick={() => {
                  selectWorkspace(workspace.id);
                  setWorkspaceMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs transition-colors ${
                  activeWorkspace?.id === workspace.id
                    ? "bg-indigo-600/20 text-indigo-300 font-medium"
                    : "text-slate-300 hover:bg-[#1a1f33]"
                }`}
              >
                <span className="truncate">{workspace.name}</span>
                {activeWorkspace?.id === workspace.id && (
                  <Check className="w-3.5 h-3.5 text-indigo-400" />
                )}
              </button>
            ))}
            <form
              onSubmit={handleCreateWorkspace}
              className="mt-2 border-t border-[#202538] pt-2"
            >
              <label className="sr-only" htmlFor="new-workspace-name">
                New workspace name
              </label>
              <div className="flex gap-2">
                <input
                  id="new-workspace-name"
                  value={newWorkspaceName}
                  onChange={(event) => setNewWorkspaceName(event.target.value)}
                  maxLength={200}
                  required
                  placeholder="Create a workspace"
                  className="min-w-0 flex-1 rounded-lg bg-[#0c0d14] px-2.5 py-2 text-xs text-white placeholder:text-slate-500 border border-[#252b42]"
                />
                <button
                  type="submit"
                  disabled={creatingWorkspace}
                  className="rounded-lg bg-indigo-600 px-2.5 text-xs text-white hover:bg-indigo-500 disabled:opacity-50"
                >
                  {creatingWorkspace ? "…" : "Add"}
                </button>
              </div>
              {workspaceError && (
                <p role="alert" className="px-1 pt-2 text-[11px] text-rose-300">
                  {workspaceError}
                </p>
              )}
            </form>
          </div>
        )}
      </div>

      <div className="flex items-center gap-3">
        {logoutError && (
          <span role="alert" className="max-w-48 text-[11px] text-rose-300">
            {logoutError}
          </span>
        )}
        <span className="hidden sm:inline text-xs text-slate-400">{user?.full_name}</span>
        <Link
          href="/investigations/new"
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-medium shadow-md shadow-indigo-600/25 transition-all"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Investigation</span>
        </Link>
        <button
          onClick={handleLogout}
          className="flex items-center gap-1.5 rounded-xl border border-[#202538] bg-[#121522] px-3 py-1.5 text-xs text-slate-300 hover:text-white"
          title="Sign out"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Sign out</span>
        </button>
      </div>
    </header>
  );
}
