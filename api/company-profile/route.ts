import { createServiceFailure } from "@/services/core/service-result";
import { toServiceRouteResponse } from "@/services/core/service-route-response";
import { getTenantCompanyProfile, updateTenantCompanyProfile } from "@/services/company/neon-company-service";
import { resolveNeonTenantContext } from "@/services/db/neon-tenant";
import { logServerError } from "@/services/observability/app-logger";
import type { Company } from "@/types/project";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isCompanyPayload(value: unknown): value is { company: Company } {
  return (
    isRecord(value) &&
    isRecord(value.company) &&
    typeof value.company.id === "string" &&
    typeof value.company.name === "string" &&
    (value.company.orgNumber === undefined || typeof value.company.orgNumber === "string") &&
    (value.company.address === undefined || typeof value.company.address === "string") &&
    (value.company.email === undefined || typeof value.company.email === "string") &&
    (value.company.phone === undefined || typeof value.company.phone === "string") &&
    (value.company.logoUrl === undefined || typeof value.company.logoUrl === "string") &&
    (value.company.standardTerms === undefined ||
      (Array.isArray(value.company.standardTerms) &&
        value.company.standardTerms.every((item) => typeof item === "string")))
  );
}

export const runtime = "nodejs";

export async function GET(request: Request) {
  const tenantContextResult = await resolveNeonTenantContext(request);

  if (!tenantContextResult.ok) {
    return toServiceRouteResponse(tenantContextResult);
  }

  const result = await getTenantCompanyProfile(tenantContextResult.data);
  return toServiceRouteResponse(result);
}

export async function PATCH(request: Request) {
  const tenantContextResult = await resolveNeonTenantContext(request);

  if (!tenantContextResult.ok) {
    return toServiceRouteResponse(tenantContextResult);
  }

  try {
    const body = await request.json();

    if (!isCompanyPayload(body)) {
      return toServiceRouteResponse(
        createServiceFailure(
          "VALIDATION_ERROR",
          "Foretagsprofilen hade ogiltigt innehall.",
        ),
      );
    }

    const result = await updateTenantCompanyProfile(tenantContextResult.data, body.company);
    return toServiceRouteResponse(result);
  } catch (error) {
    logServerError("company-profile.api.invalid-payload", error, {
      path: request.url,
    });
    return toServiceRouteResponse(
      createServiceFailure(
        "VALIDATION_ERROR",
        "Det gick inte att tolka foretagsprofilen.",
      ),
    );
  }
}
