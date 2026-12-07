"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, LogOut, Plus, Boxes } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { ThemeToggle } from "./ThemeToggle";

export function TopNav() {
  const router = useRouter();
  const { user, workspaces, activeWorkspace, selectWorkspace, createWorkspace, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const addWorkspace = async (event) => {
    event.preventDefault(); setError(""); setBusy(true);
    try { await createWorkspace(name); setName(""); setMenuOpen(false); }
    catch (requestError) { setError(requestError.message); }
    finally { setBusy(false); }
  };

  const signOut = async () => {
    setLogoutError("");
    try { await logout(); router.replace("/login"); }
    catch (requestError) { setLogoutError(requestError.message); }
  };

  return (
    <header className="rf-topnav sticky top-0 z-20 flex min-h-[62px] items-center justify-between gap-3 border-b px-4 backdrop-blur sm:px-6 lg:px-10">
      <div className="relative min-w-0">
        <button onClick={() => setMenuOpen((open) => !open)} aria-expanded={menuOpen} className="flex max-w-[58vw] items-center gap-2 rounded-md px-2 py-2 text-sm sm:max-w-none">
          <Boxes size={16} className="rf-shell-muted shrink-0" /><span className="truncate font-medium">{activeWorkspace?.name || "Select workspace"}</span><ChevronDown size={15} className="rf-shell-muted shrink-0" />
        </button>
        {menuOpen && <div className="rf-popover absolute left-0 top-full mt-2 w-[min(320px,calc(100vw-32px))] rounded-xl border p-2 shadow-2xl">
          <p className="rf-shell-muted px-2 py-2 text-[10px] font-semibold uppercase tracking-[.13em]">Your workspaces</p>
          <div className="max-h-56 overflow-y-auto">{workspaces.map((workspace) => <button key={workspace.id} onClick={() => { selectWorkspace(workspace.id); setMenuOpen(false); }} className="flex w-full items-center justify-between rounded-md px-2.5 py-2.5 text-left text-sm"><span className="truncate">{workspace.name}</span>{activeWorkspace?.id === workspace.id && <Check size={15} className="rf-shell-muted" />}</button>)}</div>
          <form onSubmit={addWorkspace} className="mt-2 border-t pt-3">
            <label htmlFor="new-workspace-name" className="sr-only">New workspace name</label><div className="flex gap-2"><input id="new-workspace-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={200} required placeholder="Workspace name" className="min-w-0 flex-1 px-3 py-2 text-sm" /><button disabled={busy} className="rounded-md bg-[#c7ef71] px-3 text-sm font-semibold text-[#222817] disabled:opacity-50">{busy ? "…" : "Add"}</button></div>{error && <p role="alert" className="px-1 pt-2 text-xs text-rose-300">{error}</p>}
          </form>
        </div>}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {logoutError && <span role="alert" className="hidden max-w-48 text-xs text-rose-300 lg:block">{logoutError}</span>}
        <span className="rf-shell-muted hidden text-xs xl:block">{user?.full_name}</span>
        <ThemeToggle />
        <Link href="/investigations/new" className="rf-primary-button flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold transition-colors"><Plus size={15} /><span className="hidden sm:inline">New investigation</span><span className="sm:hidden">New</span></Link>
        <button onClick={signOut} title="Sign out" aria-label="Sign out" className="rf-theme-button grid h-9 w-9 place-items-center rounded-md border"><LogOut size={16} /></button>
      </div>
    </header>
  );
}
