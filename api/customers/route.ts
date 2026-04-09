import { createServiceFailure } from "@/services/core/service-result";
import { toServiceRouteResponse } from "@/services/core/service-route-response";
import { resolveNeonTenantContext } from "@/services/db/neon-tenant";
import { logServerError } from "@/services/observability/app-logger";
import {
  createTenantCustomer,
  listTenantCustomers,
} from "@/services/customers/neon-customer-service";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export const runtime = "nodejs";

export async function GET(request: Request) {
  const tenantContextResult = await resolveNeonTenantContext(request);

  if (!tenantContextResult.ok) {
    return toServiceRouteResponse(tenantContextResult);
  }

  const result = await listTenantCustomers(tenantContextResult.data);
  return toServiceRouteResponse(result);
}

export async function POST(request: Request) {
  const tenantContextResult = await resolveNeonTenantContext(request);

  if (!tenantContextResult.ok) {
    return toServiceRouteResponse(tenantContextResult);
  }

  try {
    const body = await request.json();

    if (!isRecord(body)) {
      return toServiceRouteResponse(
        createServiceFailure(
          "VALIDATION_ERROR",
          "Kunden kunde inte skapas eftersom payloaden var ogiltig."
        )
      );
    }

    const result = await createTenantCustomer(tenantContextResult.data, {
      name: typeof body.name === "string" ? body.name : "",
      email: typeof body.email === "string" ? body.email : undefined,
      phone: typeof body.phone === "string" ? body.phone : undefined,
      address: typeof body.address === "string" ? body.address : undefined,
      note: typeof body.note === "string" ? body.note : undefined,
    });

    return toServiceRouteResponse(result, { successStatus: 201 });
  } catch (error) {
    logServerError("customers.api.invalid-payload", error, {
      path: request.url,
    });
    return toServiceRouteResponse(
      createServiceFailure(
        "VALIDATION_ERROR",
        "Det gick inte att tolka kundens innehåll."
      )
    );
  }
}
