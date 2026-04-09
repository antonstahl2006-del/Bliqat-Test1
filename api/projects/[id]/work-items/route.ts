import { createServiceFailure } from "@/services/core/service-result";
import { toServiceRouteResponse } from "@/services/core/service-route-response";
import { resolveNeonTenantContext } from "@/services/db/neon-tenant";
import { logServerError } from "@/services/observability/app-logger";
import { getTenantProjectWorkItemState } from "@/services/ai/neon-project-work-item-generation-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStoreHeaders = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const tenantContextResult = await resolveNeonTenantContext(request);

  if (!tenantContextResult.ok) {
    return toServiceRouteResponse(tenantContextResult);
  }

  try {
    const { id } = await context.params;
    const result = await getTenantProjectWorkItemState(tenantContextResult.data, id);
    return toServiceRouteResponse(result, {
      headers: noStoreHeaders,
    });
  } catch (error) {
    logServerError("projects.work-items.api.read.failed", error, {
      path: request.url,
    });

    return toServiceRouteResponse(
      createServiceFailure("UNKNOWN", "Momentstatus kunde inte hamtas."),
      {
        headers: noStoreHeaders,
      },
    );
  }
}
