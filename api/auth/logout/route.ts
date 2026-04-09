import { NextResponse } from "next/server";
import { createServiceSuccess } from "@/services/core/service-result";
import { authSessionCookieName, getAuthSessionCookieOptions } from "@/services/auth/auth-session";

export const runtime = "nodejs";

export async function POST() {
  const response = NextResponse.json(createServiceSuccess(null), {
    status: 200,
  });

  response.cookies.set(authSessionCookieName, "", {
    ...getAuthSessionCookieOptions(),
    maxAge: 0,
  });

  return response;
}
