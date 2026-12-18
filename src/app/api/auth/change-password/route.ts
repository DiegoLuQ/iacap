import { NextRequest, NextResponse } from "next/server";
import {
  createAdminSession,
  hashPassword,
  requireAdminApi,
  revokeAllAdminSessions,
  verifyPassword,
} from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { getClientIp } from "@/lib/rate-limit";
import { changePasswordSchema } from "@/lib/validations/schemas";

export async function POST(request: NextRequest) {
  const csrfError = verifyCsrfOrigin(request);
  if (csrfError) return csrfError;

  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = changePasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Datos inválidos.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const user = await prisma.adminUser.findUnique({
      where: { id: auth.admin.user.id },
    });
    if (!user) {
      return NextResponse.json(
        { error: "Usuario no encontrado." },
        { status: 404 }
      );
    }

    const valid = await verifyPassword(
      user.passwordHash,
      parsed.data.currentPassword
    );
    if (!valid) {
      return NextResponse.json(
        { error: "La contraseña actual es incorrecta." },
        { status: 400 }
      );
    }

    const newHash = await hashPassword(parsed.data.newPassword);
    await prisma.adminUser.update({
      where: { id: user.id },
      data: { passwordHash: newHash },
    });

    // Revoke all previous sessions and create a fresh one for the current admin
    await revokeAllAdminSessions(user.id);
    await createAdminSession(user.id, {
      userAgent: request.headers.get("user-agent"),
      ipAddress: getClientIp(request.headers),
    });

    return NextResponse.json({
      ok: true,
      message: "Contraseña actualizada y sesiones anteriores revocadas.",
    });
  } catch (error) {
    console.error("Error en POST /api/auth/change-password:", error);
    return NextResponse.json(
      { error: "Error al actualizar la contraseña." },
      { status: 500 }
    );
  }
}
