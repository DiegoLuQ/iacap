import { NextRequest, NextResponse } from "next/server";
import { isCookieSecure } from "@/lib/auth";
import { PARTICIPANT_COOKIE_NAME } from "@/lib/participant";
import { prisma } from "@/lib/prisma";
import { formatRut } from "@/lib/rut";
import {
  participantEnterSchema,
  participantLoginSchema,
} from "@/lib/validations/schemas";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const mode = body?.mode === "login" ? "login" : "register";

    let participant;

    if (mode === "login") {
      const parsed = participantLoginSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          {
            error: "Ingresa un RUT chileno válido (ej. 11.111.111-1).",
            details: parsed.error.flatten().fieldErrors,
          },
          { status: 400 }
        );
      }

      const formattedRut = formatRut(parsed.data.rut);
      const existing = await prisma.participant.findUnique({
        where: { rut: formattedRut },
      });

      if (!existing) {
        return NextResponse.json(
          {
            error:
              "No encontramos una cuenta con ese RUT. Crea tu cuenta ingresando tu RUT y nombre.",
            notFound: true,
          },
          { status: 404 }
        );
      }

      participant = await prisma.participant.update({
        where: { id: existing.id },
        data: { lastAccessAt: new Date() },
        select: { id: true, rut: true, fullName: true },
      });
    } else {
      const parsed = participantEnterSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          {
            error: "Datos inválidos.",
            details: parsed.error.flatten().fieldErrors,
          },
          { status: 400 }
        );
      }

      const formattedRut = formatRut(parsed.data.rut);
      const fullName = parsed.data.fullName.trim();

      participant = await prisma.participant.upsert({
        where: { rut: formattedRut },
        update: {
          fullName,
          lastAccessAt: new Date(),
        },
        create: {
          rut: formattedRut,
          fullName,
          lastAccessAt: new Date(),
        },
        select: {
          id: true,
          rut: true,
          fullName: true,
        },
      });
    }

    const response = NextResponse.json({ participant }, { status: 200 });
    response.cookies.set(
      PARTICIPANT_COOKIE_NAME,
      JSON.stringify({ id: participant.id, rut: participant.rut }),
      {
        httpOnly: true,
        secure: isCookieSecure(),
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
      }
    );

    return response;
  } catch (error) {
    console.error("Error en POST /api/participants/enter:", error);
    return NextResponse.json(
      { error: "No se pudo registrar el ingreso." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(PARTICIPANT_COOKIE_NAME);
  return response;
}
