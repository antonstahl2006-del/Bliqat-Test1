import { createServiceFailure } from "@/services/core/service-result";
import { toServiceRouteResponse } from "@/services/core/service-route-response";
import { resolveNeonTenantContext } from "@/services/db/neon-tenant";
import { logServerError } from "@/services/observability/app-logger";
import { getTenantProjectAIJobState } from "@/services/ai/neon-ai-job-service";
import type { AIJobType } from "@/types/ai-job";

export const runtime = "nodejs";

function parseJobType(value: string | null): AIJobType | undefined {
  if (
    value === "project_analysis" ||
    value === "analysis_experiment_candidate" ||
    value === "analysis_work_items_shadow_check" ||
    value === "analysis_evaluation_rerun" ||
    value === "work_items_evaluation_rerun" ||
    value === "quote_draft_evaluation_rerun" ||
    value === "work_item_generation" ||
    value === "quote_draft_generation" ||
    value === "quote_artifact_generation" ||
    value === "quote_pdf_generation"
  ) {
    return value;
  }

  return undefined;
}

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
    const url = new URL(request.url);
    const requestedType = url.searchParams.get("type");
    const jobType = parseJobType(requestedType);

    if (requestedType && !jobType) {
      return toServiceRouteResponse(
        createServiceFailure("VALIDATION_ERROR", "Okand AI-jobbtyp.")
      );
    }

    const result = await getTenantProjectAIJobState(tenantContextResult.data, id, jobType);
    return toServiceRouteResponse(result);
  } catch (error) {
    logServerError("projects.ai-jobs.api.read.failed", error, {
      path: request.url,
    });

    return toServiceRouteResponse(
      createServiceFailure("UNKNOWN", "AI-jobbstatus kunde inte hamtas.")
    );
  }
}
