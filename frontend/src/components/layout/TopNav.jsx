"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, LogOut, Plus, Boxes } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";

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
    <header className="sticky top-0 z-20 flex min-h-[62px] items-center justify-between gap-3 border-b border-[#30312c] bg-[#111210]/95 px-4 backdrop-blur sm:px-6 lg:px-10">
      <div className="relative min-w-0">
        <button onClick={() => setMenuOpen((open) => !open)} aria-expanded={menuOpen} className="flex max-w-[58vw] items-center gap-2 rounded-md px-2 py-2 text-sm hover:bg-[#20211d] sm:max-w-none">
          <Boxes size={16} className="shrink-0 text-[#c7ef71]" /><span className="truncate font-medium">{activeWorkspace?.name || "Select workspace"}</span><ChevronDown size={15} className="shrink-0 text-[#9b9c91]" />
        </button>
        {menuOpen && <div className="absolute left-0 top-full mt-2 w-[min(320px,calc(100vw-32px))] rounded-xl border border-[#383932] bg-[#20211d] p-2 shadow-2xl">
          <p className="px-2 py-2 text-[10px] font-semibold uppercase tracking-[.13em] text-[#9b9c91]">Your workspaces</p>
          <div className="max-h-56 overflow-y-auto">{workspaces.map((workspace) => <button key={workspace.id} onClick={() => { selectWorkspace(workspace.id); setMenuOpen(false); }} className="flex w-full items-center justify-between rounded-md px-2.5 py-2.5 text-left text-sm hover:bg-[#2b2c26]"><span className="truncate">{workspace.name}</span>{activeWorkspace?.id === workspace.id && <Check size={15} className="text-[#c7ef71]" />}</button>)}</div>
          <form onSubmit={addWorkspace} className="mt-2 border-t border-[#383932] pt-3">
            <label htmlFor="new-workspace-name" className="sr-only">New workspace name</label><div className="flex gap-2"><input id="new-workspace-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={200} required placeholder="Workspace name" className="min-w-0 flex-1 px-3 py-2 text-sm" /><button disabled={busy} className="rounded-md bg-[#c7ef71] px-3 text-sm font-semibold text-[#222817] disabled:opacity-50">{busy ? "…" : "Add"}</button></div>{error && <p role="alert" className="px-1 pt-2 text-xs text-rose-300">{error}</p>}
          </form>
        </div>}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {logoutError && <span role="alert" className="hidden max-w-48 text-xs text-rose-300 lg:block">{logoutError}</span>}
        <span className="hidden text-xs text-[#9b9c91] xl:block">{user?.full_name}</span>
        <Link href="/investigations/new" className="flex items-center gap-1.5 rounded-md bg-[#c7ef71] px-3 py-2 text-xs font-semibold text-[#222817] transition-colors hover:bg-[#d7f794]"><Plus size={15} /><span className="hidden sm:inline">New investigation</span><span className="sm:hidden">New</span></Link>
        <button onClick={signOut} title="Sign out" aria-label="Sign out" className="grid h-9 w-9 place-items-center rounded-md border border-[#383932] text-[#aaa99f] hover:bg-[#20211d] hover:text-white"><LogOut size={16} /></button>
      </div>
    </header>
  );
}
