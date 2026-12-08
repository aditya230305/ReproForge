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
        className="rf-auth-error mb-5 flex items-center gap-2 rounded-xl p-3.5 text-sm"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="rf-auth-label block">
          <span className="rf-auth-field-name">Full name</span>
          <input
            type="text"
            autoComplete="name"
            required
            minLength={1}
            maxLength={200}
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            className="rf-auth-input mt-2 block w-full rounded-xl px-3.5 py-3 text-sm"
          />
        </label>
        <label className="rf-auth-label block">
          <span className="rf-auth-field-name">Email address</span>
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="rf-auth-input mt-2 block w-full rounded-xl px-3.5 py-3 text-sm"
          />
        </label>
        <label className="rf-auth-label block">
          Password
          <input
            type="password"
            autoComplete="new-password"
            required
            minLength={12}
            maxLength={128}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="rf-auth-input mt-2 block w-full rounded-xl px-3.5 py-3 text-sm"
          />
          <span className="rf-auth-help mt-1.5 block text-[10px]">
            At least 12 characters; no more than 72 UTF-8 bytes.
          </span>
        </label>
        <label className="rf-auth-label block">
          Confirm password
          <input
            type="password"
            autoComplete="new-password"
            required
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            className="rf-auth-input mt-2 block w-full rounded-xl px-3.5 py-3 text-sm"
          />
        </label>
        <button
          type="submit"
          disabled={submitting}
          className="rf-auth-submit rf-primary-button flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm font-semibold disabled:cursor-wait disabled:opacity-60"
        >
          {submitting ? "Creating account…" : "Create account"}
        </button>
      </form>
      <p className="rf-auth-switch mt-6 text-center text-sm">
        Already registered?{" "}
        <Link href="/login" className="font-semibold">
          Sign in
        </Link>
      </p>
    </AuthFrame>
  );
}
