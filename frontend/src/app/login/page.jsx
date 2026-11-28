"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { AuthFrame } from "@/components/auth/AuthFrame";
import { useAuth } from "@/components/auth/AuthProvider";

function safeNextPath(value) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return "/dashboard";
  }
  const destination = new URL(value, window.location.origin);
  if (destination.origin === window.location.origin) {
    return `${destination.pathname}${destination.search}${destination.hash}`;
  }
  return "/dashboard";
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, authStatus } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const registered = searchParams.get("registered") === "1";

  useEffect(() => {
    if (authStatus === "authenticated" && !submitted) {
      router.replace("/dashboard");
    }
  }, [authStatus, router, submitted]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setSubmitted(true);
    setError("");
    try {
      await login(email, password);
      router.replace(safeNextPath(searchParams.get("next")));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthFrame
      title="Sign in"
      description="Sign in to access your workspace investigations and evidence."
    >
      {registered && (
        <p
          role="status"
          className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-3 text-xs text-emerald-200"
        >
          Account created. Sign in to continue.
        </p>
      )}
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
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mt-1.5 block w-full rounded-xl border border-[#252b42] bg-[#10121d] px-3 py-2.5 text-sm text-white focus:border-indigo-500/50 focus:outline-none"
          />
        </label>
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
        >
          {submitting ? "Signing in…" : "Sign in"}
        </button>
      </form>
      <p className="mt-5 text-center text-xs text-slate-400">
        New to ReproForge?{" "}
        <Link href="/register" className="text-indigo-300 hover:text-indigo-200">
          Create an account
        </Link>
      </p>
    </AuthFrame>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <AuthFrame
          title="Sign in"
          description="Sign in to access your workspace investigations and evidence."
        >
          <p className="text-center text-xs text-slate-400">Loading sign-in…</p>
        </AuthFrame>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
