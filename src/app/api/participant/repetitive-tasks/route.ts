import { NextRequest, NextResponse } from "next/server";
import { verifyCsrfOrigin } from "@/lib/csrf";
import { getCurrentParticipant } from "@/lib/participant";
import { prisma } from "@/lib/prisma";
import { repetitiveTaskSchema } from "@/lib/validations/schemas";

export async function GET() {
  const participant = await getCurrentParticipant();
  if (!participant) {
    return NextResponse.json(
      { error: "Debes ingresar con tu RUT para ver tus tareas." },
      { status: 401 }
    );
  }

  const tasks = await prisma.repetitiveTask.findMany({
    where: { participantId: participant.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      taskText: true,
      frequency: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ tasks });
}

export async function POST(request: NextRequest) {
  const csrfError = verifyCsrfOrigin(request);
  if (csrfError) return csrfError;

  const participant = await getCurrentParticipant();
  if (!participant) {
    return NextResponse.json(
      { error: "Debes ingresar con tu RUT para enviar una tarea." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const parsed = repetitiveTaskSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return NextResponse.json(
        { error: firstIssue ? firstIssue.message : "Datos inválidos." },
        { status: 400 }
      );
    }

    const task = await prisma.repetitiveTask.create({
      data: {
        participantId: participant.id,
        rut: participant.rut,
        fullName: participant.fullName,
        taskText: parsed.data.taskText,
        frequency: parsed.data.frequency?.trim() || null,
      },
      select: {
        id: true,
        taskText: true,
        frequency: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ task }, { status: 201 });
  } catch (error) {
    console.error("Error en POST /api/participant/repetitive-tasks:", error);
    return NextResponse.json(
      { error: "No se pudo guardar tu comentario." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const csrfError = verifyCsrfOrigin(request);
  if (csrfError) return csrfError;

  const participant = await getCurrentParticipant();
  if (!participant) {
    return NextResponse.json(
      { error: "Debes ingresar con tu RUT." },
      { status: 401 }
    );
  }

  const id = request.nextUrl.searchParams.get("id")?.trim() || "";
  if (!id) {
    return NextResponse.json(
      { error: "Debes indicar el ID de la tarea." },
      { status: 400 }
    );
  }

  await prisma.repetitiveTask.deleteMany({
    where: { id, participantId: participant.id },
  });

  return NextResponse.json({ ok: true });
}
