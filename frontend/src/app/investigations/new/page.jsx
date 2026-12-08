"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { useAuth } from "@/components/auth/AuthProvider";
import { api } from "@/lib/api/client";
import { AlertCircle, ArrowLeft, ArrowRight, Plus } from "lucide-react";
import Link from "next/link";

const SEVERITIES = ["low", "medium", "high", "critical"];

export default function NewInvestigationPage() {
  const router = useRouter();
  const { activeWorkspace } = useAuth();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [severity, setSeverity] = useState("medium");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!activeWorkspace) {
      setError("Select a workspace before creating an investigation.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const investigation = await api.investigations.create(
        activeWorkspace.id,
        { title, description: description || null, severity }
      );
      router.push(`/investigations/${investigation.id}`);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <div className="rf-content-page mx-auto max-w-3xl space-y-6">
        <div className="border-b border-[#1a1e2d] pb-4">
          <Link
            href="/investigations"
            className="mb-3 inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Investigations
          </Link>
          <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
            New Investigation
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Create a workspace-scoped record. Add logs, traces, or other text
            evidence after creation.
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

        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-2xl border border-[#1e2235] bg-[#0c0d15] p-6"
        >
          <div>
            <label
              htmlFor="investigation-title"
              className="mb-1.5 block text-xs font-medium text-slate-300"
            >
              Title
            </label>
            <input
              id="investigation-title"
              required
              minLength={1}
              maxLength={300}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="A concise description of the failure"
              className="w-full rounded-xl border border-[#1f253a] bg-[#121522] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500/50 focus:outline-none"
            />
            <p className="mt-1 text-[10px] text-slate-500">Up to 300 characters.</p>
          </div>

          <div>
            <label
              htmlFor="investigation-description"
              className="mb-1.5 block text-xs font-medium text-slate-300"
            >
              Description <span className="text-slate-500">(optional)</span>
            </label>
            <textarea
              id="investigation-description"
              rows={6}
              maxLength={20000}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Describe the observed behavior and relevant context."
              className="w-full rounded-xl border border-[#1f253a] bg-[#121522] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500/50 focus:outline-none"
            />
            <p className="mt-1 text-[10px] text-slate-500">
              Up to 20,000 characters.
            </p>
          </div>

          <div>
            <label
              htmlFor="investigation-severity"
              className="mb-1.5 block text-xs font-medium text-slate-300"
            >
              Severity
            </label>
            <select
              id="investigation-severity"
              value={severity}
              onChange={(event) => setSeverity(event.target.value)}
              className="w-full rounded-xl border border-[#1f253a] bg-[#121522] px-3 py-2.5 text-sm text-slate-200 focus:outline-none sm:w-64"
            >
              {SEVERITIES.map((value) => (
                <option key={value} value={value}>
                  {value.charAt(0).toUpperCase() + value.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-xl border border-[#252b42] bg-[#111522] p-3 text-xs text-slate-400">
            File upload is not available. After creating the investigation, add
            text evidence and run evidence-grounded analysis on its detail page.
          </div>

          <div className="flex justify-end gap-3 border-t border-[#1e2235] pt-4">
            <Link
              href="/investigations"
              className="rounded-xl border border-[#252b42] px-4 py-2.5 text-xs text-slate-300 hover:bg-[#151928]"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={saving || !activeWorkspace}
              className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-medium text-white transition-colors hover:bg-indigo-500 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {saving ? "Creating…" : "Create investigation"}
              {!saving && <ArrowRight className="h-4 w-4" />}
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
