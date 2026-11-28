import {
  backendRequest,
  backendUnavailable,
  readJsonResponse,
  upstreamJson,
} from "@/lib/api/server";

export const dynamic = "force-dynamic";

export async function POST(request) {
  let registration;
  try {
    registration = await request.json();
  } catch {
    return upstreamJson({ detail: "A valid JSON request body is required." }, 400);
  }

  let response;
  try {
    response = await backendRequest("auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(registration),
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
  return upstreamJson(payload, response.status);
}
