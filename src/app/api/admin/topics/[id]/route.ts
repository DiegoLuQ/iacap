import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { topicSchema } from "@/lib/validations/schemas";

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
    const existing = await prisma.topic.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Tema no encontrado." },
        { status: 404 }
      );
    }

    const body = await request.json();
    const parsed = topicSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Datos inválidos.", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const targetLevelId = parsed.data.levelId ?? existing.levelId;
    const targetSlug = parsed.data.slug ?? existing.slug;
    if (targetLevelId !== existing.levelId || targetSlug !== existing.slug) {
      const conflict = await prisma.topic.findUnique({
        where: { levelId_slug: { levelId: targetLevelId, slug: targetSlug } },
      });
      if (conflict && conflict.id !== id) {
        return NextResponse.json(
          { error: "Ya existe un tema con ese slug en el nivel seleccionado." },
          { status: 409 }
        );
      }
    }

    const { gallery, coverImage, ...rest } = parsed.data;
    const topic = await prisma.topic.update({
      where: { id },
      data: {
        ...rest,
        ...(coverImage !== undefined ? { coverImage: coverImage || null } : {}),
        ...(gallery !== undefined
          ? {
              gallery: gallery
                ? (gallery as Prisma.InputJsonValue)
                : Prisma.JsonNull,
            }
          : {}),
      },
    });

    return NextResponse.json({ topic });
  } catch (error) {
    console.error("Error en PATCH /api/admin/topics/[id]:", error);
    return NextResponse.json(
      { error: "Error al actualizar el tema." },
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
    const existing = await prisma.topic.findFirst({
      where: { id, deletedAt: null },
      include: {
        _count: { select: { lessons: { where: { deletedAt: null } } } },
      },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Tema no encontrado." },
        { status: 404 }
      );
    }

    if (existing._count.lessons > 0) {
      return NextResponse.json(
        {
          error:
            "No se puede eliminar el tema porque tiene lecciones asociadas. Elimina o mueve sus lecciones primero.",
        },
        { status: 409 }
      );
    }

    await prisma.topic.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        slug: `${existing.slug}-deleted-${Date.now()}`,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error en DELETE /api/admin/topics/[id]:", error);
    return NextResponse.json(
      { error: "Error al eliminar el tema." },
      { status: 500 }
    );
  }
}
