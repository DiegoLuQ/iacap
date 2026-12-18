import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/utils";
import { toolImportSchema } from "@/lib/validations/schemas";

export async function POST(request: NextRequest) {
  const csrfError = verifyCsrfOrigin(request);
  if (csrfError) return csrfError;

  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = toolImportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "El JSON no cumple con la estructura de Herramienta esperada.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const toolSlug = data.slug || slugify(data.name);
    if (!toolSlug) {
      return NextResponse.json(
        { error: "No se pudo generar un slug válido." },
        { status: 400 }
      );
    }

    if (data.toolId) {
      const existing = await prisma.tool.findFirst({
        where: { id: data.toolId, deletedAt: null },
      });
      if (!existing) {
        return NextResponse.json(
          { error: "La herramienta indicada por toolId no existe." },
          { status: 404 }
        );
      }

      if (toolSlug !== existing.slug) {
        const conflict = await prisma.tool.findUnique({
          where: { slug: toolSlug },
        });
        if (conflict && conflict.id !== existing.id) {
          return NextResponse.json(
            { error: `Otra herramienta ya usa el slug "${toolSlug}".` },
            { status: 409 }
          );
        }
      }

      const tool = await prisma.tool.update({
        where: { id: existing.id },
        data: {
          name: data.name,
          slug: toolSlug,
          category: data.category,
          description: data.description,
          howToUse: data.howToUse || null,
          url: data.url,
          imageUrl: data.imageUrl || null,
          videoUrl: data.videoUrl || null,
          images: data.images
            ? (data.images as Prisma.InputJsonValue)
            : Prisma.JsonNull,
          content: data.content
            ? (data.content as Prisma.InputJsonValue)
            : Prisma.JsonNull,
          status: data.status,
          position: data.position,
          ...(data.levelIds !== undefined
            ? {
                levels: {
                  set: (data.levelIds ?? []).map((lid) => ({ id: lid })),
                },
              }
            : {}),
        },
      });

      return NextResponse.json({ mode: "updated", tool }, { status: 200 });
    }

    const existingSlug = await prisma.tool.findUnique({
      where: { slug: toolSlug },
    });
    if (existingSlug) {
      return NextResponse.json(
        { error: `Ya existe una herramienta con el slug "${toolSlug}".` },
        { status: 409 }
      );
    }

    const tool = await prisma.tool.create({
      data: {
        name: data.name,
        slug: toolSlug,
        category: data.category,
        description: data.description,
        howToUse: data.howToUse || null,
        url: data.url,
        imageUrl: data.imageUrl || null,
        videoUrl: data.videoUrl || null,
        images: data.images
          ? (data.images as Prisma.InputJsonValue)
          : Prisma.JsonNull,
        content: data.content
          ? (data.content as Prisma.InputJsonValue)
          : Prisma.JsonNull,
        status: data.status,
        position: data.position,
        ...(data.levelIds && data.levelIds.length > 0
          ? {
              levels: {
                connect: data.levelIds.map((lid) => ({ id: lid })),
              },
            }
          : {}),
      },
    });

    return NextResponse.json({ mode: "created", tool }, { status: 201 });
  } catch (error) {
    console.error("Error en POST /api/admin/tools/import:", error);
    return NextResponse.json(
      { error: "Error interno al importar la herramienta." },
      { status: 500 }
    );
  }
}
