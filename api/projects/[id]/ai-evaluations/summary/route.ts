import { createServiceFailure } from "@/services/core/service-result";
import { toServiceRouteResponse } from "@/services/core/service-route-response";
import { resolveNeonTenantContext } from "@/services/db/neon-tenant";
import { logServerError } from "@/services/observability/app-logger";
import { normalizeAIEvaluationFilters } from "@/services/ai/ai-evaluation-filters";
import { getTenantProjectAIEvaluationSummary } from "@/services/ai/neon-ai-evaluation-insights-service";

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
    const searchParams = new URL(request.url).searchParams;
    const filtersResult = normalizeAIEvaluationFilters({
      pipelineType: searchParams.get("pipelineType") ?? undefined,
      promptVersion: searchParams.get("promptVersion") ?? undefined,
      model: searchParams.get("model") ?? undefined,
      startDate: searchParams.get("startDate") ?? undefined,
      endDate: searchParams.get("endDate") ?? undefined,
      minScore: searchParams.get("minScore") ?? undefined,
      maxScore: searchParams.get("maxScore") ?? undefined,
      evaluationType: searchParams.get("evaluationType") ?? undefined,
      issueCode: searchParams.get("issueCode") ?? undefined,
      issueCategory: searchParams.get("issueCategory") ?? undefined,
    });

    if (!filtersResult.ok) {
      return toServiceRouteResponse(filtersResult);
    }

    const result = await getTenantProjectAIEvaluationSummary(
      tenantContextResult.data,
      id,
      filtersResult.data,
    );

    return toServiceRouteResponse(result);
  } catch (error) {
    logServerError("projects.ai-evaluations.api.summary.failed", error, {
      path: request.url,
    });

    return toServiceRouteResponse(
      createServiceFailure("UNKNOWN", "AI-utvarderingssammanfattningen kunde inte hamtas."),
    );
  }
}
