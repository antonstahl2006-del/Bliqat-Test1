import { createServiceFailure } from "@/services/core/service-result";
import { toServiceRouteResponse } from "@/services/core/service-route-response";
import { resolveNeonTenantContext } from "@/services/db/neon-tenant";
import { logServerError } from "@/services/observability/app-logger";
import { normalizeAnalysisOptimizationFilters } from "@/services/ai/ai-evaluation-filters";
import { compareTenantAnalysisPromptVersions } from "@/services/ai/neon-analysis-optimization-service";

export const runtime = "nodejs";

function normalizeRequiredPromptVersion(value: string | null) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export async function GET(request: Request) {
  const tenantContextResult = await resolveNeonTenantContext(request);

  if (!tenantContextResult.ok) {
    return toServiceRouteResponse(tenantContextResult);
  }

  try {
    const searchParams = new URL(request.url).searchParams;
    const promptVersionA = normalizeRequiredPromptVersion(
      searchParams.get("promptVersionA"),
    );
    const promptVersionB = normalizeRequiredPromptVersion(
      searchParams.get("promptVersionB"),
    );

    if (!promptVersionA || !promptVersionB) {
      return toServiceRouteResponse(
        createServiceFailure(
          "VALIDATION_ERROR",
          "Ange bade promptVersionA och promptVersionB for jamforelsen.",
        ),
      );
    }

    const filtersResult = normalizeAnalysisOptimizationFilters({
      model: searchParams.get("model") ?? undefined,
      startDate: searchParams.get("startDate") ?? undefined,
      endDate: searchParams.get("endDate") ?? undefined,
      minScore: searchParams.get("minScore") ?? undefined,
      maxScore: searchParams.get("maxScore") ?? undefined,
      evaluationType: searchParams.get("evaluationType") ?? undefined,
      issueCode: searchParams.get("issueCode") ?? undefined,
      issueCategory: searchParams.get("issueCategory") ?? undefined,
      scoreBand: searchParams.get("scoreBand") ?? undefined,
    });

    if (!filtersResult.ok) {
      return toServiceRouteResponse(filtersResult);
    }

    const result = await compareTenantAnalysisPromptVersions(
      tenantContextResult.data,
      promptVersionA,
      promptVersionB,
      filtersResult.data,
    );

    return toServiceRouteResponse(result);
  } catch (error) {
    logServerError("tenant.analysis-optimization.api.compare.failed", error, {
      path: request.url,
    });

    return toServiceRouteResponse(
      createServiceFailure("UNKNOWN", "Analysoptimeringens promptjamforelse kunde inte hamtas."),
    );
  }
}
