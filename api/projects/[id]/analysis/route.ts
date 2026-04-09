import { randomUUID } from "crypto";
import { getProjectAnalysisRuntimeConfigStatus, validateProjectAnalysisRuntimeConfig } from "@/services/ai/project-analysis-runtime-config";
import { scheduleAIJobExecution } from "@/services/ai/ai-job-execution-scheduler";
import { createServiceFailure } from "@/services/core/service-result";
import { toServiceRouteResponse } from "@/services/core/service-route-response";
import { resolveNeonTenantContext } from "@/services/db/neon-tenant";
import {
  logDomainFailure,
  logServerError,
  logServerInfo,
} from "@/services/observability/app-logger";
import {
  getTenantProjectAnalysisState,
  queueTenantProjectAnalysisJob,
} from "@/services/ai/neon-project-analysis-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStoreHeaders = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const tenantContextResult = await resolveNeonTenantContext(request);

  if (!tenantContextResult.ok) {
    return toServiceRouteResponse(tenantContextResult);
  }

  const { id } = await context.params;
  const result = await getTenantProjectAnalysisState(tenantContextResult.data, id);
  return toServiceRouteResponse(result, {
    headers: noStoreHeaders,
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const requestStartedAt = performance.now();
  const requestId = request.headers.get("x-request-id")?.trim() || randomUUID();
  let stage = "resolve_tenant_context";
  let projectId: string | undefined;
  const tenantContextResult = await resolveNeonTenantContext(request);

  if (!tenantContextResult.ok) {
    return toServiceRouteResponse(tenantContextResult);
  }

  try {
    stage = "read_params";
    const { id } = await context.params;
    projectId = id;
    const runtimeConfigStatus = getProjectAnalysisRuntimeConfigStatus();
    logServerInfo("project.analysis.api.requested", {
      path: request.url,
      projectId: id,
      tenantId: tenantContextResult.data.tenantId,
      requestId: tenantContextResult.data.requestId,
      hasDatabaseUrl: runtimeConfigStatus.hasDatabaseUrl,
      hasOpenAIApiKey: runtimeConfigStatus.hasOpenAIApiKey,
      openAIBaseUrl: runtimeConfigStatus.openAIBaseUrl,
    });
    stage = "validate_runtime_config";
    const runtimeConfigResult = validateProjectAnalysisRuntimeConfig();

    if (!runtimeConfigResult.ok) {
      logDomainFailure(
        "project.analysis.api.config_failed",
        runtimeConfigResult.error.code,
        runtimeConfigResult.error.message,
        {
          path: request.url,
          projectId: id,
          tenantId: tenantContextResult.data.tenantId,
          requestId: tenantContextResult.data.requestId,
          stage,
        },
      );

      return toServiceRouteResponse(runtimeConfigResult, {
        headers: noStoreHeaders,
      });
    }

    stage = "queue_analysis_job";
    const triggerResult = await queueTenantProjectAnalysisJob(tenantContextResult.data, id);

    if (triggerResult.ok && !triggerResult.data.deduplicated && triggerResult.data.job) {
      stage = "schedule_worker";
      await scheduleAIJobExecution({
        jobId: triggerResult.data.job.id,
        requestId: tenantContextResult.data.requestId,
      });
    }

    logServerInfo("project.analysis.api.responded", {
      path: request.url,
      projectId: id,
      tenantId: tenantContextResult.data.tenantId,
      requestId: tenantContextResult.data.requestId,
      deduplicated: triggerResult.ok ? triggerResult.data.deduplicated : undefined,
      durationMs: Math.round((performance.now() - requestStartedAt) * 100) / 100,
    });

    return toServiceRouteResponse(triggerResult, {
      headers: noStoreHeaders,
    });
  } catch (error) {
    logServerError("projects.analysis.api.failed", error, {
      path: request.url,
      projectId,
      requestId,
      tenantId: tenantContextResult.ok ? tenantContextResult.data.tenantId : undefined,
      stage,
      hasOpenAIApiKey: getProjectAnalysisRuntimeConfigStatus().hasOpenAIApiKey,
    });

    return toServiceRouteResponse(
      createServiceFailure("ANALYSIS_ERROR", "Projektanalysen kunde inte startas."),
      {
        headers: noStoreHeaders,
      },
    );
  }
}
