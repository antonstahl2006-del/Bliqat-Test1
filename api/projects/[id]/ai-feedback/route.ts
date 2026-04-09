import { createServiceFailure } from "@/services/core/service-result";
import { toServiceRouteResponse } from "@/services/core/service-route-response";
import { resolveNeonTenantContext } from "@/services/db/neon-tenant";
import { logServerError } from "@/services/observability/app-logger";
import { recordTenantAiFeedback } from "@/services/ai/neon-ai-evaluation-service";
import type { AIEvaluationEditedField, AIPipelineType } from "@/types/ai-evaluation";

export const runtime = "nodejs";

type RecordFeedbackRequestBody = {
  pipelineType?: AIPipelineType;
  runId?: string;
  rating?: number;
  feedbackText?: string;
  editedFields?: AIEvaluationEditedField[];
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
    const body = (await request.json()) as RecordFeedbackRequestBody;

    if (!isPipelineType(body.pipelineType)) {
      return toServiceRouteResponse(
        createServiceFailure("VALIDATION_ERROR", "Ange en giltig pipelineType."),
      );
    }

    if (typeof body.runId !== "string" || !body.runId.trim()) {
      return toServiceRouteResponse(
        createServiceFailure("VALIDATION_ERROR", "Ange vilket run feedbacken galler."),
      );
    }

    if (typeof body.rating !== "number") {
      return toServiceRouteResponse(
        createServiceFailure("VALIDATION_ERROR", "Ange ett betyg mellan 1 och 5."),
      );
    }

    const result = await recordTenantAiFeedback(tenantContextResult.data, {
      projectId: id,
      pipelineType: body.pipelineType,
      runId: body.runId.trim(),
      rating: body.rating,
      feedbackText: body.feedbackText,
      editedFields: body.editedFields,
      expectedOutput: body.expectedOutput,
    });

    return toServiceRouteResponse(result);
  } catch (error) {
    logServerError("projects.ai-feedback.api.failed", error, {
      path: request.url,
    });

    return toServiceRouteResponse(
      createServiceFailure("UNKNOWN", "AI-feedbacken kunde inte sparas."),
    );
  }
}
