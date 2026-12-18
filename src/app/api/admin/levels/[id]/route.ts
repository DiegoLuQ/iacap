import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { levelSchema } from "@/lib/validations/schemas";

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
    const existing = await prisma.level.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Nivel no encontrado." },
        { status: 404 }
      );
    }

    const body = await request.json();
    const parsed = levelSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Datos inválidos.", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const targetCourseId = parsed.data.courseId ?? existing.courseId;
    const targetSlug = parsed.data.slug ?? existing.slug;
    if (targetCourseId !== existing.courseId || targetSlug !== existing.slug) {
      const conflict = await prisma.level.findUnique({
        where: { courseId_slug: { courseId: targetCourseId, slug: targetSlug } },
      });
      if (conflict && conflict.id !== id) {
        return NextResponse.json(
          { error: "Ya existe un nivel con ese slug en la capacitación seleccionada." },
          { status: 409 }
        );
      }
    }

    const level = await prisma.level.update({
      where: { id },
      data: parsed.data,
    });

    return NextResponse.json({ level });
  } catch (error) {
    console.error("Error en PATCH /api/admin/levels/[id]:", error);
    return NextResponse.json(
      { error: "Error al actualizar el nivel." },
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
    const existing = await prisma.level.findFirst({
      where: { id, deletedAt: null },
      include: {
        _count: { select: { topics: { where: { deletedAt: null } } } },
      },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Nivel no encontrado." },
        { status: 404 }
      );
    }

    if (existing._count.topics > 0) {
      return NextResponse.json(
        {
          error:
            "No se puede eliminar el nivel porque tiene temas asociados. Elimina o mueve sus temas primero.",
        },
        { status: 409 }
      );
    }

    await prisma.level.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        slug: `${existing.slug}-deleted-${Date.now()}`,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error en DELETE /api/admin/levels/[id]:", error);
    return NextResponse.json(
      { error: "Error al eliminar el nivel." },
      { status: 500 }
    );
  }
}
