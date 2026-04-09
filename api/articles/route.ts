import type { CreateArticleInput } from "@/services/contracts/domain-service-contracts";
import { createServiceFailure } from "@/services/core/service-result";
import { toServiceRouteResponse } from "@/services/core/service-route-response";
import { resolveNeonTenantContext } from "@/services/db/neon-tenant";
import {
  createTenantArticle,
  listTenantArticles,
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

function toCreateArticleInput(value: Record<string, unknown>): CreateArticleInput {
  return {
    companyId: typeof value.companyId === "string" ? value.companyId : undefined,
    name: typeof value.name === "string" ? value.name : "",
    type: String(value.type ?? "") as CreateArticleInput["type"],
    category: typeof value.category === "string" ? value.category : undefined,
    price: typeof value.price === "number" ? value.price : null,
    unit: typeof value.unit === "string" ? value.unit : "",
    description: typeof value.description === "string" ? value.description : undefined,
    cost: typeof value.cost === "number" ? value.cost : null,
    vatRate: typeof value.vatRate === "number" ? value.vatRate : Number.NaN,
    isRotEligible:
      typeof value.isRotEligible === "boolean" ? value.isRotEligible : undefined,
    isWageBased: typeof value.isWageBased === "boolean" ? value.isWageBased : false,
    wageCompensation:
      typeof value.wageCompensation === "number" ? value.wageCompensation : null,
    wageCode: typeof value.wageCode === "string" ? value.wageCode : undefined,
    isActive: typeof value.isActive === "boolean" ? value.isActive : true,
  };
}

export async function GET(request: Request) {
  const tenantContextResult = await resolveNeonTenantContext(request);

  if (!tenantContextResult.ok) {
    return toServiceRouteResponse(tenantContextResult, { headers: noStoreHeaders });
  }

  const result = await listTenantArticles(tenantContextResult.data);
  return toServiceRouteResponse(result, { headers: noStoreHeaders });
}

export async function POST(request: Request) {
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

    const result = await createTenantArticle(
      tenantContextResult.data,
      toCreateArticleInput(body),
    );
    return toServiceRouteResponse(result, {
      successStatus: 201,
      headers: noStoreHeaders,
    });
  } catch (error) {
    logServerError("articles.api.create.failed", error, {
      path: request.url,
    });

    return toServiceRouteResponse(
      createServiceFailure("VALIDATION_ERROR", "Det gick inte att tolka artikeln."),
      { headers: noStoreHeaders },
    );
  }
}
