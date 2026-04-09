import { createServiceFailure } from "@/services/core/service-result";
import { toServiceRouteResponse } from "@/services/core/service-route-response";
import { resolveNeonTenantContext } from "@/services/db/neon-tenant";
import { logServerError } from "@/services/observability/app-logger";
import { rerunTenantProjectAIEvaluations } from "@/services/ai/neon-ai-evaluation-insights-service";
import type { AIPipelineType } from "@/types/ai-evaluation";

export const runtime = "nodejs";

type RerunAIEvaluationsRequestBody = {
  pipelineType?: AIPipelineType;
  runIds?: unknown;
  expectedOutput?: unknown;
};

function isPipelineType(value: unknown): value is AIPipelineType {
  return value === "analysis" || value === "work_items" || value === "quote_draft";
}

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
    const body = (await request.json().catch(() => ({}))) as RerunAIEvaluationsRequestBody;

    if (!isPipelineType(body.pipelineType)) {
      return toServiceRouteResponse(
        createServiceFailure("VALIDATION_ERROR", "Ange en giltig pipelineType."),
      );
    }

    if (!Array.isArray(body.runIds)) {
      return toServiceRouteResponse(
        createServiceFailure("VALIDATION_ERROR", "Ange vilka runs som ska utvarderas pa nytt."),
      );
    }

    const result = await rerunTenantProjectAIEvaluations(tenantContextResult.data, {
      projectId: id,
      pipelineType: body.pipelineType,
      runIds: body.runIds.filter((runId): runId is string => typeof runId === "string"),
      expectedOutput: body.expectedOutput,
    });

    return toServiceRouteResponse(result);
  } catch (error) {
    logServerError("projects.ai-evaluations.api.rerun.failed", error, {
      path: request.url,
    });

    return toServiceRouteResponse(
      createServiceFailure("UNKNOWN", "AI-utvarderingarna kunde inte koras om."),
    );
  }
}
