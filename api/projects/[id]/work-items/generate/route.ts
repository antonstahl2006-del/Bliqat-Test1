import { scheduleAIJobExecution } from "@/services/ai/ai-job-execution-scheduler";
import { createServiceFailure } from "@/services/core/service-result";
import { toServiceRouteResponse } from "@/services/core/service-route-response";
import { resolveNeonTenantContext } from "@/services/db/neon-tenant";
import { logServerError, logServerInfo } from "@/services/observability/app-logger";
import {
  queueTenantProjectWorkItemsJob,
} from "@/services/ai/neon-project-work-item-generation-service";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const requestStartedAt = performance.now();
  const tenantContextResult = await resolveNeonTenantContext(request);

  if (!tenantContextResult.ok) {
    return toServiceRouteResponse(tenantContextResult);
  }

  try {
    const { id } = await context.params;
    logServerInfo("project.work-items.api.generate.requested", {
      path: request.url,
      projectId: id,
      tenantId: tenantContextResult.data.tenantId,
      requestId: tenantContextResult.data.requestId,
    });
    const triggerResult = await queueTenantProjectWorkItemsJob(tenantContextResult.data, id);
    let schedulerResult:
      | Awaited<ReturnType<typeof scheduleAIJobExecution>>
      | undefined;

    if (triggerResult.ok && !triggerResult.data.deduplicated) {
      schedulerResult = await scheduleAIJobExecution({
        jobId: triggerResult.data.job.id,
        requestId: tenantContextResult.data.requestId,
      });
    }

    logServerInfo("project.work-items.api.generate.responded", {
      path: request.url,
      projectId: id,
      tenantId: tenantContextResult.data.tenantId,
      requestId: tenantContextResult.data.requestId,
      deduplicated: triggerResult.ok ? triggerResult.data.deduplicated : undefined,
      schedulerMode: schedulerResult?.mode,
      schedulerReason: schedulerResult?.reason,
      durationMs: Math.round((performance.now() - requestStartedAt) * 100) / 100,
    });

    return toServiceRouteResponse(triggerResult);
  } catch (error) {
    logServerError("projects.work-items.api.generate.failed", error, {
      path: request.url,
    });

    return toServiceRouteResponse(
      createServiceFailure("UNKNOWN", "Momentgenereringen kunde inte startas.")
    );
  }
}
