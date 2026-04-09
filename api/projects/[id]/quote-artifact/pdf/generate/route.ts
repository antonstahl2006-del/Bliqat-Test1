import { dispatchAIJobWorker } from "@/services/ai/ai-job-worker-dispatcher";
import { createServiceFailure } from "@/services/core/service-result";
import { toServiceRouteResponse } from "@/services/core/service-route-response";
import { resolveNeonTenantContext } from "@/services/db/neon-tenant";
import { logServerError } from "@/services/observability/app-logger";
import { queueTenantProjectQuoteArtifactPdfJob } from "@/services/quotes/neon-project-quote-artifact-pdf-service";

export const runtime = "nodejs";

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
    const body = (await request.json().catch(() => null)) as
      | { artifactId?: string }
      | null;
    const triggerResult = await queueTenantProjectQuoteArtifactPdfJob(
      tenantContextResult.data,
      id,
      body?.artifactId,
    );

    if (triggerResult.ok && !triggerResult.data.deduplicated) {
      void dispatchAIJobWorker({
        jobId: triggerResult.data.job.id,
        requestId: tenantContextResult.data.requestId,
      });
    }

    return toServiceRouteResponse(triggerResult);
  } catch (error) {
    logServerError("projects.quote-pdf.api.generate.failed", error, {
      path: request.url,
    });

    return toServiceRouteResponse(
      createServiceFailure(
        "UNKNOWN",
        "PDF-genereringen kunde inte startas.",
      ),
    );
  }
}
