import { randomUUID } from "crypto";
import { createServiceFailure } from "@/services/core/service-result";
import { toServiceRouteResponse } from "@/services/core/service-route-response";
import { logDomainFailure, logServerError, logServerInfo } from "@/services/observability/app-logger";
import { processQueuedAIJobs } from "@/services/ai/neon-ai-job-worker-service";

export const runtime = "nodejs";

type ProcessAIJobsRequestBody = {
  workerId?: string;
  jobId?: string;
  batchId?: string;
  limit?: number;
};

function isWorkerAuthorized(request: Request) {
  const configuredSecret = process.env.AI_WORKER_SECRET;
  const providedSecret = request.headers.get("x-ai-worker-secret")?.trim();

  if (!configuredSecret || !providedSecret || providedSecret !== configuredSecret) {
    return false;
  }

  return true;
}

export async function POST(request: Request) {
  if (!isWorkerAuthorized(request)) {
    const failure = createServiceFailure(
      "UNAUTHENTICATED",
      "Workeranropet saknar giltig autentisering.",
    );

    logDomainFailure("ai.worker.auth.rejected", failure.error.code, failure.error.message, {
      path: request.url,
    });

    return toServiceRouteResponse(failure);
  }

  try {
    let body: ProcessAIJobsRequestBody = {};

    try {
      body = (await request.json()) as ProcessAIJobsRequestBody;
    } catch {
      body = {};
    }

    const workerId = body.workerId?.trim() || `ai-worker-${randomUUID()}`;
    const result = await processQueuedAIJobs({
      workerId,
      jobId: body.jobId?.trim() || undefined,
      batchId: body.batchId?.trim() || undefined,
      limit: typeof body.limit === "number" ? body.limit : undefined,
    });

    if (result.ok) {
      logServerInfo("ai.worker.batch.completed", {
        path: request.url,
        workerId,
        processedCount: result.data.processedCount,
        recoveredStaleCount: result.data.recoveredStaleCount,
      });
    }

    return toServiceRouteResponse(result);
  } catch (error) {
    logServerError("ai.worker.batch.failed", error, {
      path: request.url,
    });

    return toServiceRouteResponse(
      createServiceFailure("UNKNOWN", "AI-workern kunde inte bearbeta koade jobb."),
    );
  }
}
