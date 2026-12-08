"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { useAuth } from "@/components/auth/AuthProvider";
import { api } from "@/lib/api/client";
import { AlertCircle, Building2, Save, Settings, User } from "lucide-react";

export default function SettingsPage() {
  const { user, activeWorkspace, updateWorkspace } = useAuth();
  const [workspaceDetails, setWorkspaceDetails] = useState({
    key: "",
    workspace: null,
    members: [],
    loading: true,
    error: "",
  });
  const [workspaceNameDraft, setWorkspaceNameDraft] = useState({
    key: "",
    value: "",
  });
  const [actionError, setActionError] = useState({ key: "", message: "" });
  const [saving, setSaving] = useState(false);
  const [saveState, setSaveState] = useState({ key: "", saved: false });
  const workspaceId = activeWorkspace?.id;

  useEffect(() => {
    if (!workspaceId) return;
    let active = true;
    const key = workspaceId;
    Promise.all([
      api.workspaces.get(workspaceId),
      api.workspaces.members(workspaceId),
    ])
      .then(([workspaceResult, memberResults]) => {
        if (!active) return;
        setWorkspaceDetails({
          key,
          workspace: workspaceResult,
          members: memberResults,
          loading: false,
          error: "",
        });
      })
      .catch((requestError) => {
        if (active) {
          setWorkspaceDetails({
            key,
            workspace: null,
            members: [],
            loading: false,
            error: requestError.message,
          });
        }
      });

    return () => {
      active = false;
    };
  }, [workspaceId]);

  const currentDetails = workspaceDetails.key === workspaceId;
  const workspace = currentDetails ? workspaceDetails.workspace : null;
  const members = currentDetails ? workspaceDetails.members : [];
  const loading =
    Boolean(workspaceId) && (!currentDetails || workspaceDetails.loading);
  const workspaceName =
    workspaceNameDraft.key === workspaceId
      ? workspaceNameDraft.value
      : workspace?.name || "";
  const error =
    (actionError.key === workspaceId ? actionError.message : "") ||
    (currentDetails ? workspaceDetails.error : "");
  const saved = saveState.key === workspaceId && saveState.saved;
  const currentMember = members.find((member) => member.user_id === user?.id);
  const canRename = ["owner", "admin"].includes(currentMember?.role);

  const saveWorkspace = async (event) => {
    event.preventDefault();
    if (!workspaceId || !canRename) return;
    setSaving(true);
    setSaveState({ key: workspaceId, saved: false });
    setActionError({ key: workspaceId, message: "" });
    try {
      const updated = await updateWorkspace(workspaceId, workspaceName);
      setWorkspaceDetails((current) =>
        current.key === workspaceId
          ? { ...current, workspace: updated }
          : current
      );
      setWorkspaceNameDraft({ key: workspaceId, value: updated.name });
      setSaveState({ key: workspaceId, saved: true });
    } catch (requestError) {
      setActionError({ key: workspaceId, message: requestError.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <div className="rf-content-page mx-auto max-w-4xl space-y-6">
        <div className="border-b border-[#1a1e2d] pb-4">
          <div className="mb-1 flex items-center gap-2">
            <Settings className="h-5 w-5 text-indigo-400" />
            <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
              Settings
            </h1>
          </div>
          <p className="text-xs text-slate-400">
            Profile and workspace information from the authenticated APIs.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-950/20 p-3 text-xs text-rose-200"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        <section className="space-y-4 rounded-2xl border border-[#1e2235] bg-[#0c0d15] p-6">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
            <User className="h-4 w-4 text-indigo-400" />
            Account
          </h2>
          <dl className="grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-slate-500">Full name</dt>
              <dd className="mt-1 text-sm text-slate-200">{user?.full_name}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Email</dt>
              <dd className="mt-1 text-sm text-slate-200">{user?.email}</dd>
            </div>
          </dl>
          <p className="text-[11px] text-slate-500">
            Profile editing is not available in the current API.
          </p>
        </section>

        <section className="space-y-4 rounded-2xl border border-[#1e2235] bg-[#0c0d15] p-6">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
            <Building2 className="h-4 w-4 text-indigo-400" />
            Active workspace
          </h2>
          {loading ? (
            <p className="text-xs text-slate-400">Loading workspace details…</p>
          ) : !workspace ? (
            <p className="text-xs text-slate-400">No workspace selected.</p>
          ) : (
            <>
              <form onSubmit={saveWorkspace} className="flex flex-col gap-3 sm:flex-row">
                <label className="flex-1 text-xs text-slate-300">
                  Workspace name
                  <input
                    value={workspaceName}
                    onChange={(event) => {
                      setWorkspaceNameDraft({
                        key: workspaceId,
                        value: event.target.value,
                      });
                      setSaveState({ key: workspaceId, saved: false });
                    }}
                    disabled={!canRename}
                    maxLength={200}
                    required
                    className="mt-1.5 block w-full rounded-xl border border-[#252b42] bg-[#10121d] px-3 py-2.5 text-sm text-white disabled:text-slate-400"
                  />
                </label>
                {canRename && (
                  <button
                    type="submit"
                    disabled={saving || loading}
                    className="mt-auto flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs text-white hover:bg-indigo-500 disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {saving ? "Saving…" : saved ? "Saved" : "Save name"}
                  </button>
                )}
              </form>
              <p className="text-[11px] text-slate-500">
                {canRename
                  ? `Your role is ${currentMember.role}; workspace name changes are saved through the workspace API.`
                  : currentMember
                    ? `Your role is ${currentMember.role}; only owners and admins can rename this workspace.`
                    : "Your workspace role could not be determined."}
              </p>
              <div>
                <h3 className="mb-2 text-xs font-medium text-slate-300">
                  Members ({members.length})
                </h3>
                {members.length ? (
                  <ul className="divide-y divide-[#1e2235] rounded-xl border border-[#1e2235]">
                    {members.map((member) => (
                      <li
                        key={member.id}
                        className="flex flex-col justify-between gap-1 px-3 py-2.5 text-xs sm:flex-row sm:items-center"
                      >
                        <span className="text-slate-200">
                          {member.full_name}{" "}
                          {member.user_id === user?.id && (
                            <span className="text-slate-500">(you)</span>
                          )}
                        </span>
                        <span className="text-slate-400">
                          {member.email} · {member.role}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate-500">No members returned.</p>
                )}
              </div>
            </>
          )}
        </section>

        <section className="rounded-2xl border border-[#1e2235] bg-[#0c0d15] p-6">
          <h2 className="text-sm font-semibold text-white">Not available yet</h2>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            AI model selection, API key management, data retention settings,
            invitations, and profile editing do not have corresponding frontend
            APIs. No local-only settings are presented as saved.
          </p>
        </section>
      </div>
    </AppShell>
  );
}
