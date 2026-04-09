import { createServiceFailure } from "@/services/core/service-result";
import { toServiceRouteResponse } from "@/services/core/service-route-response";
import { resolveNeonTenantContext } from "@/services/db/neon-tenant";
import { logServerError } from "@/services/observability/app-logger";
import { getTenantProjectQuoteArtifactPdfState } from "@/services/quotes/neon-project-quote-artifact-pdf-service";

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
    const url = new URL(request.url);
    const artifactId = url.searchParams.get("artifactId") || undefined;
    const result = await getTenantProjectQuoteArtifactPdfState(
      tenantContextResult.data,
      id,
      artifactId,
    );
    return toServiceRouteResponse(result);
  } catch (error) {
    logServerError("projects.quote-pdf.api.read.failed", error, {
      path: request.url,
    });

    return toServiceRouteResponse(
      createServiceFailure(
        "UNKNOWN",
        "PDF-statusen kunde inte hamtas.",
      ),
    );
  }
}
