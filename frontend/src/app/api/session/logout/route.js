import { clearAuthCookie, upstreamJson } from "@/lib/api/server";

export const dynamic = "force-dynamic";

export async function POST() {
  const response = upstreamJson(
    {
      message:
        "Signed out on this device. Existing access tokens remain valid until they expire.",
    },
    200
  );
  return clearAuthCookie(response);
}
