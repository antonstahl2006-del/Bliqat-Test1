import { toServiceRouteResponse } from "@/services/core/service-route-response";
import { resolveNeonTenantContext } from "@/services/db/neon-tenant";
import { getTenantCustomerSummaryById } from "@/services/customers/neon-customer-service";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const tenantContextResult = await resolveNeonTenantContext(request);

  if (!tenantContextResult.ok) {
    return toServiceRouteResponse(tenantContextResult);
  }

  const { id } = await context.params;
  const result = await getTenantCustomerSummaryById(tenantContextResult.data, id);
  return toServiceRouteResponse(result);
}
