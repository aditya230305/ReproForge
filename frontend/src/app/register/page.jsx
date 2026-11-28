"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { AuthFrame } from "@/components/auth/AuthFrame";
import { useAuth } from "@/components/auth/AuthProvider";

export default function RegisterPage() {
  const router = useRouter();
  const { register, authStatus } = useAuth();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (authStatus === "authenticated") {
      router.replace("/dashboard");
    }
  }, [authStatus, router]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (new TextEncoder().encode(password).length > 72) {
      setError("Password must not exceed 72 UTF-8 bytes.");
      return;
    }

    setSubmitting(true);
    try {
      await register(fullName, email, password);
      router.replace("/login?registered=1");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthFrame
      title="Create your account"
      description="Registration also creates your personal workspace."
    >
      {error && (
        <div
          role="alert"
          className="mb-4 flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-950/20 p-3 text-xs text-rose-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block text-xs font-medium text-slate-300">
          Full name
          <input
            type="text"
            autoComplete="name"
            required
            minLength={1}
            maxLength={200}
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            className="mt-1.5 block w-full rounded-xl border border-[#252b42] bg-[#10121d] px-3 py-2.5 text-sm text-white focus:border-indigo-500/50 focus:outline-none"
          />
        </label>
        <label className="block text-xs font-medium text-slate-300">
          Email
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="mt-1.5 block w-full rounded-xl border border-[#252b42] bg-[#10121d] px-3 py-2.5 text-sm text-white focus:border-indigo-500/50 focus:outline-none"
          />
        </label>
        <label className="block text-xs font-medium text-slate-300">
          Password
          <input
            type="password"
            autoComplete="new-password"
            required
            minLength={12}
            maxLength={128}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mt-1.5 block w-full rounded-xl border border-[#252b42] bg-[#10121d] px-3 py-2.5 text-sm text-white focus:border-indigo-500/50 focus:outline-none"
          />
          <span className="mt-1 block text-[10px] text-slate-500">
            At least 12 characters; no more than 72 UTF-8 bytes.
          </span>
        </label>
        <label className="block text-xs font-medium text-slate-300">
          Confirm password
          <input
            type="password"
            autoComplete="new-password"
            required
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            className="mt-1.5 block w-full rounded-xl border border-[#252b42] bg-[#10121d] px-3 py-2.5 text-sm text-white focus:border-indigo-500/50 focus:outline-none"
          />
        </label>
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
        >
          {submitting ? "Creating account…" : "Create account"}
        </button>
      </form>
      <p className="mt-5 text-center text-xs text-slate-400">
        Already registered?{" "}
        <Link href="/login" className="text-indigo-300 hover:text-indigo-200">
          Sign in
        </Link>
      </p>
    </AuthFrame>
  );
}
