import { createServiceFailure } from "@/services/core/service-result";
import { toServiceRouteResponse } from "@/services/core/service-route-response";
import { resolveNeonTenantContext } from "@/services/db/neon-tenant";
import { logServerError, logServerInfo } from "@/services/observability/app-logger";
import { isProjectOfferTemplate } from "@/services/projects/project-api-validation";
import { createTenantProjectCase, listTenantProjects } from "@/services/projects/neon-project-service";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export const runtime = "nodejs";

export async function GET(request: Request) {
  const tenantContextResult = await resolveNeonTenantContext(request);

  if (!tenantContextResult.ok) {
    return toServiceRouteResponse(tenantContextResult);
  }

  const result = await listTenantProjects(tenantContextResult.data);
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
          "Projektet kunde inte skapas eftersom payloaden var ogiltig."
        )
      );
    }

    const incomingTitle =
      typeof body.title === "string" && body.title.trim()
        ? body.title
        : typeof body.name === "string" && body.name.trim()
          ? body.name
          : undefined;

    logServerInfo("project.create.payload", {
      path: request.url,
      tenantId: tenantContextResult.data.tenantId,
      companyPublicId: tenantContextResult.data.companyPublicId,
      hasTitle: typeof body.title === "string",
      hasLegacyName: typeof body.name === "string",
      hasCustomerName: typeof body.customerName === "string",
      hasAddress: typeof body.address === "string",
      hasStreetAddress: typeof body.streetAddress === "string",
      hasPostalCode: typeof body.postalCode === "string",
      hasCity: typeof body.city === "string",
      hasCustomerType: typeof body.customerType === "string",
      hasPersonalIdentityNumber: typeof body.personalIdentityNumber === "string",
      hasOrganizationNumber: typeof body.organizationNumber === "string",
      requestId: tenantContextResult.data.requestId,
    });

    const result = await createTenantProjectCase(tenantContextResult.data, {
      title: incomingTitle ?? "",
      customerName: typeof body.customerName === "string" ? body.customerName : "",
      address: typeof body.address === "string" ? body.address : "",
      streetAddress:
        typeof body.streetAddress === "string" ? body.streetAddress : undefined,
      postalCode:
        typeof body.postalCode === "string" ? body.postalCode : undefined,
      city: typeof body.city === "string" ? body.city : undefined,
      customerType:
        body.customerType === "foretag" || body.customerType === "privatperson"
          ? body.customerType
          : undefined,
      personalIdentityNumber:
        typeof body.personalIdentityNumber === "string" ? body.personalIdentityNumber : undefined,
      organizationNumber:
        typeof body.organizationNumber === "string" ? body.organizationNumber : undefined,
      contactPerson:
        typeof body.contactPerson === "string" ? body.contactPerson : undefined,
      phone: typeof body.phone === "string" ? body.phone : undefined,
      email: typeof body.email === "string" ? body.email : undefined,
      offerTemplate: isProjectOfferTemplate(body.offerTemplate) ? body.offerTemplate : undefined,
    });

    return toServiceRouteResponse(result, { successStatus: 201 });
  } catch (error) {
    logServerError("projects.api.create.invalid-payload", error, {
      path: request.url,
    });
    return toServiceRouteResponse(
      createServiceFailure(
        "VALIDATION_ERROR",
        "Det gick inte att tolka projektets innehåll."
      )
    );
  }
}
