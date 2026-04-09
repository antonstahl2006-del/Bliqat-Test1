import { createServiceFailure } from "@/services/core/service-result";
import { toServiceRouteResponse } from "@/services/core/service-route-response";
import {
  getPublicQuote,
  respondToPublicQuote,
  type PublicQuoteResponseAction,
} from "@/services/quotes/public-quote-view-service";

export const runtime = "nodejs";

function isResponseAction(value: unknown): value is PublicQuoteResponseAction {
  return value === "accept" || value === "reject";
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> },
) {
  const { token } = await context.params;
  const result = await getPublicQuote(token);
  return toServiceRouteResponse(result);
}

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> },
) {
  try {
    const body = (await request.json()) as Record<string, unknown>;

    if (!isResponseAction(body.response)) {
      return toServiceRouteResponse(
        createServiceFailure(
          "VALIDATION_ERROR",
          "Det gick inte att tolka kundens svar på offerten.",
        ),
      );
    }

    const { token } = await context.params;
    const result = await respondToPublicQuote(
      token,
      body.response,
      typeof body.reason === "string" ? body.reason : undefined,
    );

    return toServiceRouteResponse(result);
  } catch {
    return toServiceRouteResponse(
      createServiceFailure(
        "VALIDATION_ERROR",
        "Det gick inte att tolka kundens svar på offerten.",
      ),
    );
  }
}
