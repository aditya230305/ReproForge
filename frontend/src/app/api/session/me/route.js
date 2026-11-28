import {
  AUTH_COOKIE,
  backendRequest,
  backendUnavailable,
  clearAuthCookie,
  readJsonResponse,
  upstreamJson,
} from "@/lib/api/server";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const token = request.cookies.get(AUTH_COOKIE)?.value;
  if (!token) {
    return upstreamJson({ detail: "Not authenticated." }, 401);
  }

  let response;
  try {
    response = await backendRequest("auth/me", {
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    return backendUnavailable();
  }

  let payload;
  try {
    payload = await readJsonResponse(response);
  } catch {
    return backendUnavailable();
  }

  const result = upstreamJson(payload, response.status);
  return response.status === 401 ? clearAuthCookie(result) : result;
}
