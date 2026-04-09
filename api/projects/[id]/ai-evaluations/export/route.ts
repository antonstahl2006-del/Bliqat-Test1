import { createServiceFailure } from "@/services/core/service-result";
import { toServiceRouteResponse } from "@/services/core/service-route-response";
import { resolveNeonTenantContext } from "@/services/db/neon-tenant";
import { logServerError } from "@/services/observability/app-logger";
import { normalizeAIEvaluationFilters } from "@/services/ai/ai-evaluation-filters";
import { exportTenantProjectAIEvaluations } from "@/services/ai/neon-ai-evaluation-insights-service";

export const runtime = "nodejs";

type ExportAIEvaluationsRequestBody = {
  pipelineType?: unknown;
  promptVersion?: unknown;
  model?: unknown;
  startDate?: unknown;
  endDate?: unknown;
  minScore?: unknown;
  maxScore?: unknown;
  evaluationType?: unknown;
  issueCode?: unknown;
  issueCategory?: unknown;
};

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const tenantContextResult = await resolveNeonTenantContext(request);

  if (!tenantContextResult.ok) {
    return toServiceRouteResponse(tenantContextResult);
  }

  try {
    const { id } = await context.params;
    const body = (await request.json().catch(() => ({}))) as ExportAIEvaluationsRequestBody;
    const filtersResult = normalizeAIEvaluationFilters({
      pipelineType: body.pipelineType,
      promptVersion: body.promptVersion,
      model: body.model,
      startDate: body.startDate,
      endDate: body.endDate,
      minScore: body.minScore,
      maxScore: body.maxScore,
      evaluationType: body.evaluationType,
      issueCode: body.issueCode,
      issueCategory: body.issueCategory,
    });

    if (!filtersResult.ok) {
      return toServiceRouteResponse(filtersResult);
    }

    const result = await exportTenantProjectAIEvaluations(
      tenantContextResult.data,
      id,
      filtersResult.data,
    );

    return toServiceRouteResponse(result);
  } catch (error) {
    logServerError("projects.ai-evaluations.api.export.failed", error, {
      path: request.url,
    });

    return toServiceRouteResponse(
      createServiceFailure("UNKNOWN", "AI-utvarderingarna kunde inte exporteras."),
    );
  }
}
