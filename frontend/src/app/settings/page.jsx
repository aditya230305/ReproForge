"use client";

import React, { useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import {
  Settings,
  ShieldCheck,
  User,
  Key,
  Database,
  Lock,
  Building2,
  CheckCircle2,
  Check,
  Save,
} from "lucide-react";

export default function SettingsPage() {
  const [name, setName] = useState("Aditya Kumar");
  const [email, setEmail] = useState("kumaraditya230305@gmail.com");
  const [workspace, setWorkspace] = useState("Acme Production");
  const [model, setModel] = useState("gemini-1.5-pro");
  const [retentionDays, setRetentionDays] = useState("90");
  const [saved, setSaved] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <AppShell>
      <div className="space-y-6 max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#1a1e2d]">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Settings className="w-5 h-5 text-indigo-400" />
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                Platform Settings
              </h1>
            </div>
            <p className="text-xs text-slate-400">
              Manage your profile, workspaces, AI model configuration, and enterprise security policies.
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-6">
          {/* Section 1: User Profile */}
          <div className="p-6 rounded-2xl bg-[#0c0d15] border border-[#1e2235] space-y-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <User className="w-4 h-4 text-indigo-400" />
              User Profile
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#121522] border border-[#1f253a] text-xs text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Email Address</label>
                <input
                  type="email"
                  value={email}
                  disabled
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0a0c13] border border-[#1f253a] text-xs text-slate-400 cursor-not-allowed"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Workspace Settings */}
          <div className="p-6 rounded-2xl bg-[#0c0d15] border border-[#1e2235] space-y-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Building2 className="w-4 h-4 text-indigo-400" />
              Workspace Configuration
            </h3>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Active Workspace Name</label>
              <input
                type="text"
                value={workspace}
                onChange={(e) => setWorkspace(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#121522] border border-[#1f253a] text-xs text-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Data Retention Period</label>
              <select
                value={retentionDays}
                onChange={(e) => setRetentionDays(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#121522] border border-[#1f253a] text-xs text-slate-200 focus:outline-none"
              >
                <option value="30">30 Days (Compliant Clean)</option>
                <option value="90">90 Days (Standard Enterprise)</option>
                <option value="365">365 Days (Extended Audit)</option>
                <option value="unlimited">Unlimited (Keep all records)</option>
              </select>
            </div>
          </div>

          {/* Section 3: AI Model & API Configuration */}
          <div className="p-6 rounded-2xl bg-[#0c0d15] border border-[#1e2235] space-y-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Key className="w-4 h-4 text-indigo-400" />
              AI Engine &amp; LLM Configuration Status
            </h3>

            <div className="p-3.5 rounded-xl bg-[#121522] border border-[#1f253a] space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-300 font-medium">Google Gemini API:</span>
                <span className="font-mono text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Configured in Backend (.env)
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                API keys are securely held on the FastAPI backend and never exposed to the client browser.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Primary LLM Provider</label>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#121522] border border-[#1f253a] text-xs text-slate-200 focus:outline-none"
              >
                <option value="gemini-1.5-pro">Google Gemini 1.5 Pro (Recommended for Root-Cause Analysis)</option>
                <option value="gemini-1.5-flash">Google Gemini 1.5 Flash (Ultra-fast triage)</option>
              </select>
            </div>
          </div>

          {/* Section 4: Security Policy */}
          <div className="p-6 rounded-2xl bg-[#0c0d15] border border-[#1e2235] space-y-3">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Lock className="w-4 h-4 text-emerald-400" />
              Security &amp; Zero-Execution Policy
            </h3>
            <ul className="text-xs text-slate-400 space-y-1.5 list-disc list-inside">
              <li>Uploaded code snippets and logs are never executed on host servers.</li>
              <li>Secret masking automatically strips JWTs, Bearer headers, and database credentials.</li>
              <li>Workspace data isolation enforced at the database query layer.</li>
            </ul>
          </div>

          {/* Submit */}
          <div className="flex items-center justify-end">
            <button
              type="submit"
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs shadow-md shadow-indigo-600/25 transition-all"
            >
              {saved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
              <span>{saved ? "Settings Saved" : "Save Changes"}</span>
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
