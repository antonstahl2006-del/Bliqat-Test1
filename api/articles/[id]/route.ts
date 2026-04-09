import type { UpdateArticleInput } from "@/services/contracts/domain-service-contracts";
import { createServiceFailure } from "@/services/core/service-result";
import { toServiceRouteResponse } from "@/services/core/service-route-response";
import { resolveNeonTenantContext } from "@/services/db/neon-tenant";
import {
  deleteTenantArticle,
  updateTenantArticle,
} from "@/services/articles/neon-article-service";
import { logServerError } from "@/services/observability/app-logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStoreHeaders = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function toUpdateArticleInput(value: Record<string, unknown>): UpdateArticleInput {
  const input: UpdateArticleInput = {};

  if ("companyId" in value && typeof value.companyId === "string") {
    input.companyId = value.companyId;
  }

  if ("name" in value && typeof value.name === "string") {
    input.name = value.name;
  }

  if (
    "type" in value &&
    (value.type === "arbetsuppgifter" ||
      value.type === "material" ||
      value.type === "fordon" ||
      value.type === "ersattningar")
  ) {
    input.type = value.type;
  }

  if ("category" in value && typeof value.category === "string") {
    input.category = value.category;
  }

  if ("price" in value && (typeof value.price === "number" || value.price === null)) {
    input.price = typeof value.price === "number" ? value.price : null;
  }

  if ("unit" in value && typeof value.unit === "string") {
    input.unit = value.unit;
  }

  if ("description" in value && typeof value.description === "string") {
    input.description = value.description;
  }

  if ("cost" in value && (typeof value.cost === "number" || value.cost === null)) {
    input.cost = typeof value.cost === "number" ? value.cost : null;
  }

  if ("vatRate" in value && typeof value.vatRate === "number") {
    input.vatRate = value.vatRate;
  }

  if ("isRotEligible" in value && typeof value.isRotEligible === "boolean") {
    input.isRotEligible = value.isRotEligible;
  }

  if ("isWageBased" in value && typeof value.isWageBased === "boolean") {
    input.isWageBased = value.isWageBased;
  }

  if (
    "wageCompensation" in value &&
    (typeof value.wageCompensation === "number" || value.wageCompensation === null)
  ) {
    input.wageCompensation =
      typeof value.wageCompensation === "number" ? value.wageCompensation : null;
  }

  if ("wageCode" in value && typeof value.wageCode === "string") {
    input.wageCode = value.wageCode;
  }

  if ("isActive" in value && typeof value.isActive === "boolean") {
    input.isActive = value.isActive;
  }

  return input;
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const tenantContextResult = await resolveNeonTenantContext(request);

  if (!tenantContextResult.ok) {
    return toServiceRouteResponse(tenantContextResult, { headers: noStoreHeaders });
  }

  try {
    const body = await request.json();

    if (!isRecord(body)) {
      return toServiceRouteResponse(
        createServiceFailure("VALIDATION_ERROR", "Artikeln hade ogiltigt innehåll."),
        { headers: noStoreHeaders },
      );
    }

    const { id } = await context.params;
    const result = await updateTenantArticle(
      tenantContextResult.data,
      id,
      toUpdateArticleInput(body),
    );
    return toServiceRouteResponse(result, { headers: noStoreHeaders });
  } catch (error) {
    logServerError("articles.api.update.failed", error, {
      path: request.url,
    });

    return toServiceRouteResponse(
      createServiceFailure("VALIDATION_ERROR", "Det gick inte att tolka artikeln."),
      { headers: noStoreHeaders },
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const tenantContextResult = await resolveNeonTenantContext(request);

  if (!tenantContextResult.ok) {
    return toServiceRouteResponse(tenantContextResult, { headers: noStoreHeaders });
  }

  try {
    const { id } = await context.params;
    const result = await deleteTenantArticle(tenantContextResult.data, id);
    return toServiceRouteResponse(result, { headers: noStoreHeaders });
  } catch (error) {
    logServerError("articles.api.delete.failed", error, {
      path: request.url,
    });

    return toServiceRouteResponse(
      createServiceFailure("UNKNOWN", "Det gick inte att ta bort artikeln."),
      { headers: noStoreHeaders },
    );
  }
}
