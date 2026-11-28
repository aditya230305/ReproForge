import {
  AUTH_COOKIE,
  backendRequest,
  backendUnavailable,
  readJsonResponse,
  upstreamJson,
} from "@/lib/api/server";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(request) {
  let credentials;
  try {
    credentials = await request.json();
  } catch {
    return upstreamJson({ detail: "A valid JSON request body is required." }, 400);
  }

  let loginResponse;
  try {
    loginResponse = await backendRequest("auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(credentials),
    });
  } catch {
    return backendUnavailable();
  }

  let tokenData;
  try {
    tokenData = await readJsonResponse(loginResponse);
  } catch {
    return backendUnavailable();
  }
  if (!loginResponse.ok) {
    return upstreamJson(tokenData, loginResponse.status);
  }

  if (
    !tokenData ||
    typeof tokenData.access_token !== "string" ||
    !Number.isSafeInteger(tokenData.expires_in) ||
    tokenData.expires_in <= 0
  ) {
    return backendUnavailable();
  }

  let userResponse;
  try {
    userResponse = await backendRequest("auth/me", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
  } catch {
    return backendUnavailable();
  }

  let user;
  try {
    user = await readJsonResponse(userResponse);
  } catch {
    return backendUnavailable();
  }
  if (!userResponse.ok) {
    return upstreamJson(
      { detail: "The authenticated user profile could not be loaded." },
      502
    );
  }

  const response = NextResponse.json({ user });
  response.cookies.set(AUTH_COOKIE, tokenData.access_token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: tokenData.expires_in,
  });
  return response;
}
