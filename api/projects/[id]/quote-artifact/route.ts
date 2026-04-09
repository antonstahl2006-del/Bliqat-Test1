import { createServiceFailure } from "@/services/core/service-result";
import { toServiceRouteResponse } from "@/services/core/service-route-response";
import { resolveNeonTenantContext } from "@/services/db/neon-tenant";
import { logServerError } from "@/services/observability/app-logger";
import { getTenantProjectQuoteArtifactState } from "@/services/quotes/neon-project-quote-artifact-service";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const tenantContextResult = await resolveNeonTenantContext(request);

  if (!tenantContextResult.ok) {
    return toServiceRouteResponse(tenantContextResult);
  }

  try {
    const { id } = await context.params;
    const result = await getTenantProjectQuoteArtifactState(
      tenantContextResult.data,
      id,
    );
    return toServiceRouteResponse(result);
  } catch (error) {
    logServerError("projects.quote-artifact.api.read.failed", error, {
      path: request.url,
    });

    return toServiceRouteResponse(
      createServiceFailure(
        "UNKNOWN",
        "Exportversionens status kunde inte hamtas.",
      ),
    );
  }
}
