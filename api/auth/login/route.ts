import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { createServiceFailure } from "@/services/core/service-result";
import { toServiceRouteResponse } from "@/services/core/service-route-response";
import {
  authSessionCookieName,
  canIssueAuthSessions,
  encodeAuthSessionCookieValue,
  getAuthSessionCookieOptions,
} from "@/services/auth/auth-session";
import { loginAuthenticatedUser } from "@/services/auth/server-auth-service";
import { hasDatabaseUrl } from "@/services/db/neon-client";
import { logDomainFailure, logServerError, logServerInfo } from "@/services/observability/app-logger";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export const runtime = "nodejs";

export async function POST(request: Request) {
  const requestId = request.headers.get("x-request-id")?.trim() || randomUUID();

  try {
    if (!canIssueAuthSessions()) {
      logDomainFailure(
        "auth.login.route.session_secret_missing",
        "STORAGE_ERROR",
        "Sessionshemligheten saknas. Inloggningen kan inte fortsatta just nu.",
        {
          path: request.url,
          requestId,
          hasDatabaseUrl: hasDatabaseUrl(),
        },
      );
      return toServiceRouteResponse(
        createServiceFailure(
          "STORAGE_ERROR",
          "Sessionshemligheten saknas. Inloggningen kan inte fortsatta just nu.",
        ),
      );
    }

    const body = await request.json();

    if (!isRecord(body)) {
      logDomainFailure(
        "auth.login.route.invalid_body",
        "VALIDATION_ERROR",
        "Inloggningens innehall var ogiltigt.",
        {
          path: request.url,
          requestId,
          hasDatabaseUrl: hasDatabaseUrl(),
        },
      );
      return toServiceRouteResponse(
        createServiceFailure("VALIDATION_ERROR", "Inloggningens innehall var ogiltigt."),
      );
    }

    const email = typeof body.email === "string" ? body.email : "";
    const password = typeof body.password === "string" ? body.password : "";

    logServerInfo("auth.login.route.received", {
      path: request.url,
      requestId,
      hasDatabaseUrl: hasDatabaseUrl(),
      email,
      emailProvided: Boolean(email.trim()),
      passwordProvided: Boolean(password),
    });

    const result = await loginAuthenticatedUser({ email, password });

    const response = toServiceRouteResponse(result);

    if (result.ok) {
      logServerInfo("auth.login.route.succeeded", {
        path: request.url,
        requestId,
        userId: result.data.id,
        tenantId: result.data.tenantId,
        companyId: result.data.companyPublicId,
      });

      const cookieValue = encodeAuthSessionCookieValue(result.data);

      if (!cookieValue) {
        logDomainFailure(
          "auth.login.route.session_cookie_encoding_failed",
          "STORAGE_ERROR",
          "Sessionshemligheten saknas. Inloggningen kan inte fortsatta just nu.",
          {
            path: request.url,
            requestId,
            userId: result.data.id,
          },
        );
        return toServiceRouteResponse(
          createServiceFailure(
            "STORAGE_ERROR",
            "Sessionshemligheten saknas. Inloggningen kan inte fortsatta just nu.",
          ),
        );
      }

      response.cookies.set(authSessionCookieName, cookieValue, getAuthSessionCookieOptions());
    }

    if (!result.ok) {
      logDomainFailure("auth.login.route.failed", result.error.code, result.error.message, {
        path: request.url,
        requestId,
        email,
      });
    }

    return response;
  } catch (error) {
    logServerError("auth.login.invalid-payload", error, {
      path: request.url,
      requestId,
    });
    return NextResponse.json(
      createServiceFailure("VALIDATION_ERROR", "Det gick inte att tolka inloggningen."),
      { status: 400 },
    );
  }
}
