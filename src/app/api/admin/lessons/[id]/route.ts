import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { lessonSchema } from "@/lib/validations/schemas";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const lesson = await prisma.lesson.findFirst({
    where: { id, deletedAt: null },
    include: {
      resources: { where: { deletedAt: null }, orderBy: { createdAt: "asc" } },
      topic: {
        select: {
          id: true,
          title: true,
          level: {
            select: {
              id: true,
              title: true,
              course: { select: { id: true, title: true } },
            },
          },
        },
      },
    },
  });

  if (!lesson) {
    return NextResponse.json(
      { error: "Lección no encontrada." },
      { status: 404 }
    );
  }
  return NextResponse.json({ lesson });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const csrfError = verifyCsrfOrigin(request);
  if (csrfError) return csrfError;

  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;

  try {
    const existing = await prisma.lesson.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Lección no encontrada." },
        { status: 404 }
      );
    }

    const body = await request.json();
    const parsed = lessonSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Datos inválidos.", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const targetTopicId = parsed.data.topicId ?? existing.topicId;
    const targetSlug = parsed.data.slug ?? existing.slug;
    if (targetTopicId !== existing.topicId || targetSlug !== existing.slug) {
      const conflict = await prisma.lesson.findUnique({
        where: { topicId_slug: { topicId: targetTopicId, slug: targetSlug } },
      });
      if (conflict && conflict.id !== id) {
        return NextResponse.json(
          { error: "Ya existe una lección con ese slug en el tema seleccionado." },
          { status: 409 }
        );
      }
    }

    const nextStatus = parsed.data.status ?? existing.status;
    let publishedAt = existing.publishedAt;
    if (nextStatus === "PUBLISHED" && !existing.publishedAt) {
      publishedAt = new Date();
    } else if (nextStatus === "DRAFT") {
      publishedAt = null;
    }

    const lesson = await prisma.lesson.update({
      where: { id },
      data: {
        ...parsed.data,
        content: parsed.data.content as Prisma.InputJsonValue | undefined,
        learningObjectives:
          parsed.data.learningObjectives === undefined
            ? undefined
            : parsed.data.learningObjectives
            ? (parsed.data.learningObjectives as Prisma.InputJsonValue)
            : Prisma.JsonNull,
        activity:
          parsed.data.activity === undefined
            ? undefined
            : parsed.data.activity
            ? (parsed.data.activity as Prisma.InputJsonValue)
            : Prisma.JsonNull,
        tools:
          parsed.data.tools === undefined
            ? undefined
            : parsed.data.tools
            ? (parsed.data.tools as Prisma.InputJsonValue)
            : Prisma.JsonNull,
        miniQuiz:
          parsed.data.miniQuiz === undefined
            ? undefined
            : parsed.data.miniQuiz
            ? (parsed.data.miniQuiz as Prisma.InputJsonValue)
            : Prisma.JsonNull,
        publishedAt,
      },
    });

    return NextResponse.json({ lesson });
  } catch (error) {
    console.error("Error en PATCH /api/admin/lessons/[id]:", error);
    return NextResponse.json(
      { error: "Error al actualizar la lección." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const csrfError = verifyCsrfOrigin(request);
  if (csrfError) return csrfError;

  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;

  try {
    const existing = await prisma.lesson.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Lección no encontrada." },
        { status: 404 }
      );
    }

    await prisma.$transaction([
      prisma.resource.updateMany({
        where: { lessonId: id },
        data: { lessonId: null },
      }),
      prisma.lesson.update({
        where: { id },
        data: {
          deletedAt: new Date(),
          slug: `${existing.slug}-deleted-${Date.now()}`,
        },
      }),
    ]);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error en DELETE /api/admin/lessons/[id]:", error);
    return NextResponse.json(
      { error: "Error al eliminar la lección." },
      { status: 500 }
    );
  }
}
