import { createServiceFailure } from "@/services/core/service-result";
import { toServiceRouteResponse } from "@/services/core/service-route-response";
import { resolveNeonTenantContext } from "@/services/db/neon-tenant";
import {
  getTenantOfferSystemConfig,
  updateTenantOfferSystemConfig,
} from "@/services/settings/neon-offer-system-service";
import { normalizeOfferSystemConfig } from "@/services/settings/offer-system-storage";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export const runtime = "nodejs";

export async function GET(request: Request) {
  const tenantContextResult = await resolveNeonTenantContext(request);

  if (!tenantContextResult.ok) {
    return toServiceRouteResponse(tenantContextResult);
  }

  const result = await getTenantOfferSystemConfig(tenantContextResult.data);
  return toServiceRouteResponse(result);
}

export async function PATCH(request: Request) {
  const tenantContextResult = await resolveNeonTenantContext(request);

  if (!tenantContextResult.ok) {
    return toServiceRouteResponse(tenantContextResult);
  }

  try {
    const body = await request.json();

    if (!isRecord(body) || !isRecord(body.config)) {
      return toServiceRouteResponse(
        createServiceFailure(
          "VALIDATION_ERROR",
          "Offertsystemet kunde inte sparas eftersom payloaden var ogiltig.",
        ),
      );
    }

    const normalizedConfig = normalizeOfferSystemConfig(
      body.config,
      tenantContextResult.data.companyPublicId,
    );
    const result = await updateTenantOfferSystemConfig(
      tenantContextResult.data,
      normalizedConfig,
    );

    return toServiceRouteResponse(result);
  } catch {
    return toServiceRouteResponse(
      createServiceFailure(
        "VALIDATION_ERROR",
        "Det gick inte att tolka offertsystemets innehall.",
      ),
    );
  }
}
