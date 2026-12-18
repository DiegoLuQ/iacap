import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { courseSchema } from "@/lib/validations/schemas";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const course = await prisma.course.findFirst({
    where: { id, deletedAt: null },
    include: {
      categories: {
        orderBy: { name: "asc" },
        select: { id: true, name: true, slug: true },
      },
    },
  });

  if (!course) {
    return NextResponse.json(
      { error: "Capacitación no encontrada." },
      { status: 404 }
    );
  }
  return NextResponse.json({ course });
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
    const existing = await prisma.course.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Capacitación no encontrada." },
        { status: 404 }
      );
    }

    const body = await request.json();
    const parsed = courseSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Datos inválidos.", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    if (parsed.data.slug && parsed.data.slug !== existing.slug) {
      const slugTaken = await prisma.course.findUnique({
        where: { slug: parsed.data.slug },
      });
      if (slugTaken) {
        return NextResponse.json(
          { error: "El slug ya está en uso por otra capacitación." },
          { status: 409 }
        );
      }
    }

    const { categoryIds, ...courseData } = parsed.data;

    const course = await prisma.course.update({
      where: { id },
      data: {
        ...courseData,
        ...(categoryIds !== undefined
          ? {
              categories: {
                set: categoryIds.map((catId) => ({ id: catId })),
              },
            }
          : {}),
      },
      include: {
        categories: {
          orderBy: { name: "asc" },
          select: { id: true, name: true, slug: true },
        },
      },
    });

    return NextResponse.json({ course });
  } catch (error) {
    console.error("Error en PATCH /api/admin/courses/[id]:", error);
    return NextResponse.json(
      { error: "Error al actualizar la capacitación." },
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
    const existing = await prisma.course.findFirst({
      where: { id, deletedAt: null },
      include: {
        _count: { select: { levels: { where: { deletedAt: null } } } },
      },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Capacitación no encontrada." },
        { status: 404 }
      );
    }

    if (existing._count.levels > 0) {
      return NextResponse.json(
        {
          error:
            "No se puede eliminar la capacitación porque tiene niveles asociados. Elimina o mueve sus niveles primero.",
        },
        { status: 409 }
      );
    }

    await prisma.course.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        slug: `${existing.slug}-deleted-${Date.now()}`,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error en DELETE /api/admin/courses/[id]:", error);
    return NextResponse.json(
      { error: "Error al eliminar la capacitación." },
      { status: 500 }
    );
  }
}
