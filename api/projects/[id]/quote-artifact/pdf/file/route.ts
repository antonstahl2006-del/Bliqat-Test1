import { createServiceFailure } from "@/services/core/service-result";
import { toServiceRouteResponse } from "@/services/core/service-route-response";
import { resolveNeonTenantContext } from "@/services/db/neon-tenant";
import { logServerError } from "@/services/observability/app-logger";
import { getTenantProjectQuoteArtifactPdfFile } from "@/services/quotes/neon-project-quote-artifact-pdf-service";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const tenantContextResult = await resolveNeonTenantContext(request);

  if (!tenantContextResult.ok) {
    return toServiceRouteResponse(tenantContextResult);
  }

  try {
    const { id } = await context.params;
    const url = new URL(request.url);
    const pdfId = url.searchParams.get("pdfId") || undefined;
    const artifactId = url.searchParams.get("artifactId") || undefined;
    const result = await getTenantProjectQuoteArtifactPdfFile(
      tenantContextResult.data,
      id,
      {
        pdfId,
        artifactId,
      },
    );

    if (!result.ok) {
      return toServiceRouteResponse(result);
    }

    return new Response(Buffer.from(result.data.bytes), {
      status: 200,
      headers: {
        "Content-Type": result.data.contentType,
        "Content-Disposition": `attachment; filename="${result.data.fileName}"`,
        "Cache-Control": "no-store",
        "Content-Length": String(result.data.fileSize),
      },
    });
  } catch (error) {
    logServerError("projects.quote-pdf.api.file.failed", error, {
      path: request.url,
    });

    return toServiceRouteResponse(
      createServiceFailure(
        "UNKNOWN",
        "PDF-filen kunde inte hamtas.",
      ),
    );
  }
}
