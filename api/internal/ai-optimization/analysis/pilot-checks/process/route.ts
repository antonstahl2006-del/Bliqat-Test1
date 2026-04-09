import { processDueTenantAnalysisPilotChecks } from "@/services/ai/neon-tenant-analysis-pilot-service";
import { createServiceFailure } from "@/services/core/service-result";
import { toServiceRouteResponse } from "@/services/core/service-route-response";
import { logDomainFailure, logServerError, logServerInfo } from "@/services/observability/app-logger";

export const runtime = "nodejs";

type ProcessPilotChecksBody = {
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
      "Pilotcheck-workern saknar giltig autentisering.",
    );

    logDomainFailure("ai.analysis.pilot_check.auth.rejected", failure.error.code, failure.error.message, {
      path: request.url,
    });

    return toServiceRouteResponse(failure);
  }

  try {
    const body = (await request.json().catch(() => ({}))) as ProcessPilotChecksBody;
    const result = await processDueTenantAnalysisPilotChecks({
      limit: parseLimit(body.limit),
      requestId: request.headers.get("x-request-id")?.trim() || undefined,
    });

    if (result.ok) {
      logServerInfo("ai.analysis.pilot_check.completed", {
        path: request.url,
        processedCount: result.data.processedCount,
        completedCount: result.data.checks.length,
      });
    }

    return toServiceRouteResponse(result);
  } catch (error) {
    logServerError("ai.analysis.pilot_check.process.failed", error, {
      path: request.url,
    });

    return toServiceRouteResponse(
      createServiceFailure(
        "UNKNOWN",
        "Piloternas nattliga sakerhetskontroller kunde inte bearbetas.",
      ),
    );
  }
}
