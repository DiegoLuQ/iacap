import { NextRequest, NextResponse } from "next/server";
import { revokeCurrentSession } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/csrf";

export async function POST(request: NextRequest) {
  const csrfError = verifyCsrfOrigin(request);
  if (csrfError) return csrfError;

  try {
    await revokeCurrentSession();
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error en POST /api/auth/logout:", error);
    return NextResponse.json(
      { error: "Error al cerrar sesión." },
      { status: 500 }
    );
  }
}
