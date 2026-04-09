import { toServiceRouteResponse } from "@/services/core/service-route-response";
import { getAuthenticatedSession } from "@/services/auth/server-auth-service";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const result = await getAuthenticatedSession(request);
  return toServiceRouteResponse(result);
}
