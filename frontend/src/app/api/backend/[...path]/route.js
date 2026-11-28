import {
  AUTH_COOKIE,
  backendRequest,
  backendUnavailable,
  clearAuthCookie,
} from "@/lib/api/server";
import { readBoundedBody } from "@/lib/api/bounded-body.mjs";
import { isAllowedBackendRoute } from "@/lib/api/proxy-routes.mjs";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
const MAX_PROXY_BODY_BYTES = 6 * 1024 * 1024;

async function proxy(request, context) {
  const { path } = await context.params;
  const method = request.method.toUpperCase();
  if (!isAllowedBackendRoute(path, method)) {
    return NextResponse.json({ detail: "Not found." }, { status: 404 });
  }
  if (!["GET", "HEAD"].includes(method)) {
    const origin = request.headers.get("origin");
    if (
      (origin && origin !== request.nextUrl.origin) ||
      request.headers.get("sec-fetch-site") === "cross-site"
    ) {
      return NextResponse.json(
        { detail: "Cross-origin requests are not allowed." },
        { status: 403 }
      );
    }
  }

  const token = request.cookies.get(AUTH_COOKIE)?.value;
  if (!token) {
    return NextResponse.json({ detail: "Not authenticated." }, { status: 401 });
  }

  const headers = new Headers({
    Authorization: `Bearer ${token}`,
  });
  const contentType = request.headers.get("content-type");
  if (contentType) headers.set("Content-Type", contentType);

  let body;
  if (method !== "GET" && method !== "HEAD") {
    const contentLength = Number(request.headers.get("content-length"));
    if (Number.isFinite(contentLength) && contentLength > MAX_PROXY_BODY_BYTES) {
      return NextResponse.json(
        { detail: "The request body exceeds the proxy size limit." },
        { status: 413 }
      );
    }
    try {
      body = await readBoundedBody(request.body, MAX_PROXY_BODY_BYTES);
    } catch {
      return NextResponse.json(
        { detail: "The request body could not be read." },
        { status: 400 }
      );
    }
    if (body === null) {
      return NextResponse.json(
        { detail: "The request body exceeds the proxy size limit." },
        { status: 413 }
      );
    }
  }

  let response;
  try {
    const suffix = request.nextUrl.search;
    response = await backendRequest(`${path.join("/")}${suffix}`, {
      method,
      headers,
      body,
      signal: request.signal,
    });
  } catch {
    return backendUnavailable();
  }

  let responseBody;
  try {
    responseBody = await response.text();
  } catch {
    return backendUnavailable();
  }

  const responseHeaders = new Headers();
  const upstreamContentType = response.headers.get("content-type");
  if (upstreamContentType) {
    responseHeaders.set("Content-Type", upstreamContentType);
  }
  const result = new NextResponse(responseBody || null, {
    status: response.status,
    headers: responseHeaders,
  });
  return response.status === 401 ? clearAuthCookie(result) : result;
}

export const GET = proxy;
export const POST = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
