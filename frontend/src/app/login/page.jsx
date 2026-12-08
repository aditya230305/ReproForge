"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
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
  const [showPassword, setShowPassword] = useState(false);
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
          className="rf-auth-status mb-5 rounded-xl p-3.5 text-sm"
        >
          Account created. Sign in to continue.
        </p>
      )}
      {error && (
        <div
          role="alert"
          className="rf-auth-error mb-5 flex items-center gap-2 rounded-xl p-3.5 text-sm"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-5">
        <label className="rf-auth-label block">
          <span className="rf-auth-field-name"><Mail size={14}/> Email address</span>
          <input
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="rf-auth-input mt-2 block w-full rounded-xl px-3.5 py-3 text-sm"
          />
        </label>
        <label className="rf-auth-label block">
          <span className="rf-auth-field-name"><LockKeyhole size={14}/> Password</span>
          <span className="rf-auth-password-wrap mt-2 flex items-center rounded-xl">
            <input
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="rf-auth-input min-w-0 flex-1 rounded-xl px-3.5 py-3 text-sm"
            />
            <button type="button" className="rf-auth-reveal" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? <EyeOff size={16}/> : <Eye size={16}/>}</button>
          </span>
        </label>
        <button
          type="submit"
          disabled={submitting}
          className="rf-auth-submit rf-primary-button flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm font-semibold disabled:cursor-wait disabled:opacity-60"
        >
          {submitting ? "Signing in…" : "Sign in to your workspace"}
          {!submitting && <ArrowRight size={15}/>}
        </button>
      </form>
      <p className="rf-auth-switch mt-6 text-center text-sm">
        New to ReproForge?{" "}
        <Link href="/register" className="font-semibold">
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
