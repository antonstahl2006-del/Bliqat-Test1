import { dispatchAIJobWorker } from "@/services/ai/ai-job-worker-dispatcher";
import { processDueTenantAIRegressionSchedules } from "@/services/ai/neon-tenant-ai-benchmark-service";
import { createServiceFailure } from "@/services/core/service-result";
import { toServiceRouteResponse } from "@/services/core/service-route-response";
import { logDomainFailure, logServerError, logServerInfo } from "@/services/observability/app-logger";

export const runtime = "nodejs";

type ProcessRegressionSchedulesRequestBody = {
  limit?: unknown;
};

function isAuthorized(request: Request) {
  const configuredSecret = process.env.AI_WORKER_SECRET;
  const providedSecret = request.headers.get("x-ai-worker-secret")?.trim();

  return Boolean(configuredSecret && providedSecret && configuredSecret === providedSecret);
}

function parseLimit(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }

  return undefined;
}

export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    const failure = createServiceFailure(
      "UNAUTHENTICATED",
      "Schemaworkern saknar giltig autentisering.",
    );

    logDomainFailure("ai.regression-schedule.auth.rejected", failure.error.code, failure.error.message, {
      path: request.url,
    });

    return toServiceRouteResponse(failure);
  }

  try {
    const body = (await request.json().catch(() => ({}))) as ProcessRegressionSchedulesRequestBody;
    const result = await processDueTenantAIRegressionSchedules({
      limit: parseLimit(body.limit),
      requestId: request.headers.get("x-request-id")?.trim() || undefined,
    });

    if (result.ok) {
      for (const item of result.data.triggered) {
        if (item.benchmarkRun.linkedRerunBatchId && item.benchmarkRun.queuedCount > 0) {
          void dispatchAIJobWorker({
            batchId: item.benchmarkRun.linkedRerunBatchId,
            requestId: request.headers.get("x-request-id")?.trim() || undefined,
            limit: Math.min(item.benchmarkRun.queuedCount, 10),
          });
        }
      }

      logServerInfo("ai.optimization.regression_schedule.completed", {
        path: request.url,
        processedCount: result.data.processedCount,
        triggeredCount: result.data.triggered.length,
      });
    }

    return toServiceRouteResponse(result);
  } catch (error) {
    logServerError("ai.optimization.regression_schedule.process.failed", error, {
      path: request.url,
    });

    return toServiceRouteResponse(
      createServiceFailure(
        "UNKNOWN",
        "Schemalagda regressionskorningar kunde inte bearbetas.",
      ),
    );
  }
}
