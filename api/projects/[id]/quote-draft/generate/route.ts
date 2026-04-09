import { dispatchAIJobWorker } from "@/services/ai/ai-job-worker-dispatcher";
import { createServiceFailure } from "@/services/core/service-result";
import { toServiceRouteResponse } from "@/services/core/service-route-response";
import { resolveNeonTenantContext } from "@/services/db/neon-tenant";
import { logServerError } from "@/services/observability/app-logger";
import {
  queueTenantProjectQuoteDraftJob,
} from "@/services/ai/neon-project-quote-draft-generation-service";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const tenantContextResult = await resolveNeonTenantContext(request);

  if (!tenantContextResult.ok) {
    return toServiceRouteResponse(tenantContextResult);
  }

  try {
    const { id } = await context.params;
    const triggerResult = await queueTenantProjectQuoteDraftJob(tenantContextResult.data, id);

    if (triggerResult.ok && !triggerResult.data.deduplicated) {
      void dispatchAIJobWorker({
        jobId: triggerResult.data.job.id,
        requestId: tenantContextResult.data.requestId,
      });
    }

    return toServiceRouteResponse(triggerResult);
  } catch (error) {
    logServerError("projects.quote-draft.api.generate.failed", error, {
      path: request.url,
    });

    return toServiceRouteResponse(
      createServiceFailure("UNKNOWN", "Offertutkastet kunde inte genereras.")
    );
  }
}
