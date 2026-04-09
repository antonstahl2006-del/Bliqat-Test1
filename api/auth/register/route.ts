import { NextResponse } from "next/server";
import { createServiceFailure } from "@/services/core/service-result";
import { toServiceRouteResponse } from "@/services/core/service-route-response";
import {
  authSessionCookieName,
  canIssueAuthSessions,
  encodeAuthSessionCookieValue,
  getAuthSessionCookieOptions,
} from "@/services/auth/auth-session";
import { registerAuthenticatedUser } from "@/services/auth/server-auth-service";
import { logServerError } from "@/services/observability/app-logger";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    if (!canIssueAuthSessions()) {
      return toServiceRouteResponse(
        createServiceFailure(
          "STORAGE_ERROR",
          "Sessionshemligheten saknas. Kontot kan inte skapas just nu.",
        ),
      );
    }

    const body = await request.json();

    if (!isRecord(body)) {
      return toServiceRouteResponse(
        createServiceFailure("VALIDATION_ERROR", "Registreringens innehall var ogiltigt."),
      );
    }

    const result = await registerAuthenticatedUser({
      companyName: typeof body.companyName === "string" ? body.companyName : "",
      name: typeof body.name === "string" ? body.name : "",
      email: typeof body.email === "string" ? body.email : "",
      password: typeof body.password === "string" ? body.password : "",
      confirmPassword: typeof body.confirmPassword === "string" ? body.confirmPassword : "",
    });

    const response = toServiceRouteResponse(result, { successStatus: 201 });

    if (result.ok) {
      const cookieValue = encodeAuthSessionCookieValue(result.data);

      if (!cookieValue) {
        return toServiceRouteResponse(
          createServiceFailure(
            "STORAGE_ERROR",
            "Sessionshemligheten saknas. Kontot skapades men sessionen kunde inte utfdardas.",
          ),
        );
      }

      response.cookies.set(authSessionCookieName, cookieValue, getAuthSessionCookieOptions());
    }

    return response;
  } catch (error) {
    logServerError("auth.register.invalid-payload", error, {
      path: request.url,
    });
    return NextResponse.json(
      createServiceFailure("VALIDATION_ERROR", "Det gick inte att tolka registreringen."),
      { status: 400 },
    );
  }
}
