import { createServiceFailure } from "@/services/core/service-result";
import { toServiceRouteResponse } from "@/services/core/service-route-response";
import {
  getPublicProjectChangeOrder,
  respondToPublicProjectChangeOrder,
  type PublicProjectChangeOrderResponseAction,
} from "@/services/projects/public-project-change-order-service";

export const runtime = "nodejs";

function isResponseAction(value: unknown): value is PublicProjectChangeOrderResponseAction {
  return value === "approve" || value === "reject" || value === "clarify";
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ projectId: string; changeOrderId: string }> },
) {
  const { projectId, changeOrderId } = await context.params;
  const result = await getPublicProjectChangeOrder(projectId, changeOrderId);
  return toServiceRouteResponse(result);
}

export async function POST(
  request: Request,
  context: { params: Promise<{ projectId: string; changeOrderId: string }> },
) {
  try {
    const body = (await request.json()) as Record<string, unknown>;

    if (!isResponseAction(body.response)) {
      return toServiceRouteResponse(
        createServiceFailure(
          "VALIDATION_ERROR",
          "Det gick inte att tolka kundens svar på ändringen.",
        ),
      );
    }

    const { projectId, changeOrderId } = await context.params;
    const result = await respondToPublicProjectChangeOrder(
      projectId,
      changeOrderId,
      body.response,
      typeof body.note === "string" ? body.note : undefined,
    );

    return toServiceRouteResponse(result);
  } catch {
    return toServiceRouteResponse(
      createServiceFailure(
        "VALIDATION_ERROR",
        "Det gick inte att tolka kundens svar på ändringen.",
      ),
    );
  }
}
