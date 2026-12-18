import { NextRequest, NextResponse } from "next/server";
import { createAdminSession, verifyPassword } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp, resetRateLimit } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validations/schemas";

export async function POST(request: NextRequest) {
  const csrfError = verifyCsrfOrigin(request);
  if (csrfError) return csrfError;

  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Datos de acceso inválidos.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const ip = getClientIp(request.headers);
    const rateKey = `login:${ip}:${email}`;
    const rate = checkRateLimit(rateKey, 8, 15 * 60 * 1000);

    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Demasiados intentos fallidos. Intenta nuevamente en ${Math.ceil(
            rate.retryAfterSeconds / 60
          )} minutos.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    const adminUser = await prisma.adminUser.findUnique({
      where: { email },
    });

    if (!adminUser || !adminUser.isActive) {
      return NextResponse.json(
        { error: "Credenciales incorrectas." },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(
      adminUser.passwordHash,
      parsed.data.password
    );
    if (!valid) {
      return NextResponse.json(
        { error: "Credenciales incorrectas." },
        { status: 401 }
      );
    }

    resetRateLimit(rateKey);

    await createAdminSession(adminUser.id, {
      userAgent: request.headers.get("user-agent"),
      ipAddress: ip,
    });

    return NextResponse.json({
      user: {
        id: adminUser.id,
        name: adminUser.name,
        email: adminUser.email,
        role: adminUser.role,
      },
    });
  } catch (error) {
    console.error("Error en POST /api/auth/login:", error);
    return NextResponse.json(
      { error: "Error interno al iniciar sesión." },
      { status: 500 }
    );
  }
}
