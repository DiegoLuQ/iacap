import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { toolSchema } from "@/lib/validations/schemas";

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
    const existing = await prisma.tool.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Herramienta no encontrada." },
        { status: 404 }
      );
    }

    const body = await request.json();
    const parsed = toolSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Datos inválidos.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    if (parsed.data.slug && parsed.data.slug !== existing.slug) {
      const conflict = await prisma.tool.findUnique({
        where: { slug: parsed.data.slug },
      });
      if (conflict && conflict.id !== id) {
        return NextResponse.json(
          { error: "Ya existe otra herramienta con ese slug." },
          { status: 409 }
        );
      }
    }

    const { resourceIds, levelIds, ...rest } = parsed.data;

    const tool = await prisma.$transaction(async (tx) => {
      const updated = await tx.tool.update({
        where: { id },
        data: {
          ...rest,
          images:
            rest.images === undefined
              ? undefined
              : rest.images
              ? (rest.images as Prisma.InputJsonValue)
              : Prisma.JsonNull,
          content:
            rest.content === undefined
              ? undefined
              : rest.content
              ? (rest.content as Prisma.InputJsonValue)
              : Prisma.JsonNull,
          ...(levelIds !== undefined
            ? {
                levels: {
                  set: (levelIds ?? []).map((lid) => ({ id: lid })),
                },
              }
            : {}),
        },
      });

      if (resourceIds !== undefined) {
        const ids = resourceIds ?? [];
        await tx.resource.updateMany({
          where: {
            toolId: id,
            ...(ids.length > 0 ? { id: { notIn: ids } } : {}),
          },
          data: { toolId: null, toolPosition: 0 },
        });

        if (ids.length > 0) {
          await Promise.all(
            ids.map((resId, idx) =>
              tx.resource.updateMany({
                where: { id: resId, deletedAt: null },
                data: { toolId: id, toolPosition: idx + 1 },
              })
            )
          );
        }
      }

      return updated;
    });

    return NextResponse.json({ tool });
  } catch (error) {
    console.error("Error en PATCH /api/admin/tools/[id]:", error);
    return NextResponse.json(
      { error: "Error al actualizar la herramienta." },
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
  const existing = await prisma.tool.findFirst({
    where: { id, deletedAt: null },
  });
  if (!existing) {
    return NextResponse.json(
      { error: "Herramienta no encontrada." },
      { status: 404 }
    );
  }

  await prisma.tool.update({
    where: { id },
    data: {
      deletedAt: new Date(),
      slug: `${existing.slug}-deleted-${Date.now()}`,
    },
  });

  return NextResponse.json({ ok: true });
}
