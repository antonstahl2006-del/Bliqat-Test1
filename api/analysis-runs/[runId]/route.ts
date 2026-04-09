import { createServiceFailure } from "@/services/core/service-result";
import { toServiceRouteResponse } from "@/services/core/service-route-response";
import { resolveNeonTenantContext } from "@/services/db/neon-tenant";
import { getTenantProjectAnalysisRunStatusById } from "@/services/ai/neon-project-analysis-service";
import { logServerError } from "@/services/observability/app-logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStoreHeaders = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

export async function GET(
  request: Request,
  context: { params: Promise<{ runId: string }> },
) {
  const tenantContextResult = await resolveNeonTenantContext(request);

  if (!tenantContextResult.ok) {
    return toServiceRouteResponse(tenantContextResult, {
      headers: noStoreHeaders,
    });
  }

  try {
    const { runId } = await context.params;
    const result = await getTenantProjectAnalysisRunStatusById(
      tenantContextResult.data,
      runId,
    );

    return toServiceRouteResponse(result, {
      headers: noStoreHeaders,
    });
  } catch (error) {
    logServerError("analysis.status.api.read.failed", error, {
      path: request.url,
    });

    return toServiceRouteResponse(
      createServiceFailure("UNKNOWN", "Analyskorningens status kunde inte hamtas."),
      {
        headers: noStoreHeaders,
      },
    );
  }
}
