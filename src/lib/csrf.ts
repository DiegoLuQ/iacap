import { NextRequest, NextResponse } from "next/server";

export function verifyCsrfOrigin(request: NextRequest): NextResponse | null {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return null;
  }

  const origin = request.headers.get("origin");
  const host =
    request.headers.get("x-forwarded-host") || request.headers.get("host");

  // If origin header is present (browser fetch/form), ensure it matches host
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host) {
        return NextResponse.json(
          { error: "Solicitud rechazada por validación CSRF." },
          { status: 403 }
        );
      }
    } catch {
      return NextResponse.json(
        { error: "Origen de solicitud inválido." },
        { status: 403 }
      );
    }
  }

  return null;
}
