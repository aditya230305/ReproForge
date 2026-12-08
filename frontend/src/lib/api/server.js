import { NextResponse } from "next/server";

export const AUTH_COOKIE = "reproforge_access_token";

export function backendUrl(path) {
  const configuredUrl =
    process.env.BACKEND_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "http://localhost:8000/api/v1";
  const base = new URL(configuredUrl);
  const configuredPath = base.pathname.replace(/\/+$/, "");
  const apiPath = configuredPath.endsWith("/api/v1")
    ? configuredPath
    : `${configuredPath}/api/v1`;
  const basePath = `${apiPath}/`;
  base.pathname = basePath;
  return new URL(path.replace(/^\/+/, ""), base);
}

export function backendRequest(path, options = {}) {
  return fetch(backendUrl(path), {
    ...options,
    cache: "no-store",
    redirect: "manual",
  });
}

export async function readJsonResponse(response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    throw new Error("The backend returned an invalid JSON response.");
  }
}

export function upstreamJson(payload, status) {
  return NextResponse.json(payload, { status });
}

export function backendUnavailable() {
  return upstreamJson(
    {
      detail:
        "Could not reach the API service. Check that Vercel BACKEND_API_URL points to the Render service, then retry.",
    },
    502
  );
}

export function clearAuthCookie(response) {
  response.cookies.set(AUTH_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
