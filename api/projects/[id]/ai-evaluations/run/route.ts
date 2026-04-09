import { createServiceFailure } from "@/services/core/service-result";
import { toServiceRouteResponse } from "@/services/core/service-route-response";
import { resolveNeonTenantContext } from "@/services/db/neon-tenant";
import { logServerError } from "@/services/observability/app-logger";
import { evaluateTenantAiRun } from "@/services/ai/neon-ai-evaluation-service";
import type { AIPipelineType } from "@/types/ai-evaluation";

export const runtime = "nodejs";

type RunEvaluationRequestBody = {
  pipelineType?: AIPipelineType;
  runId?: string;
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
    const body = (await request.json()) as RunEvaluationRequestBody;

    if (!isPipelineType(body.pipelineType)) {
      return toServiceRouteResponse(
        createServiceFailure("VALIDATION_ERROR", "Ange en giltig pipelineType."),
      );
    }

    if (typeof body.runId !== "string" || !body.runId.trim()) {
      return toServiceRouteResponse(
        createServiceFailure("VALIDATION_ERROR", "Ange vilket run som ska utvarderas."),
      );
    }

    const result = await evaluateTenantAiRun(tenantContextResult.data, {
      projectId: id,
      pipelineType: body.pipelineType,
      runId: body.runId.trim(),
      expectedOutput: body.expectedOutput,
    });

    return toServiceRouteResponse(result);
  } catch (error) {
    logServerError("projects.ai-evaluations.api.run.failed", error, {
      path: request.url,
    });

    return toServiceRouteResponse(
      createServiceFailure("UNKNOWN", "AI-utvarderingen kunde inte koras."),
    );
  }
}
