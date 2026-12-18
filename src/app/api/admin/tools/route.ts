import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { toolSchema } from "@/lib/validations/schemas";

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  const q = request.nextUrl.searchParams.get("q")?.trim() || "";

  const tools = await prisma.tool.findMany({
    where: {
      deletedAt: null,
      ...(q
        ? {
            OR: [{ name: { contains: q } }, { category: { contains: q } }],
          }
        : {}),
    },
    orderBy: [{ position: "asc" }, { createdAt: "desc" }],
    include: {
      resources: {
        where: { deletedAt: null },
        orderBy: [{ toolPosition: "asc" }, { createdAt: "asc" }],
        select: { id: true },
      },
      levels: {
        where: { deletedAt: null },
        select: { id: true, title: true },
      },
    },
  });

  return NextResponse.json({ tools });
}

export async function POST(request: NextRequest) {
  const csrfError = verifyCsrfOrigin(request);
  if (csrfError) return csrfError;

  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = toolSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Datos inválidos.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const existingSlug = await prisma.tool.findUnique({
      where: { slug: parsed.data.slug },
    });
    if (existingSlug) {
      return NextResponse.json(
        { error: "Ya existe una herramienta con ese slug." },
        { status: 409 }
      );
    }

    const tool = await prisma.$transaction(async (tx) => {
      const created = await tx.tool.create({
        data: {
          name: parsed.data.name,
          slug: parsed.data.slug,
          category: parsed.data.category,
          description: parsed.data.description,
          howToUse: parsed.data.howToUse || null,
          url: parsed.data.url,
          imageUrl: parsed.data.imageUrl || null,
          videoUrl: parsed.data.videoUrl || null,
          images: parsed.data.images
            ? (parsed.data.images as Prisma.InputJsonValue)
            : Prisma.JsonNull,
          content: parsed.data.content
            ? (parsed.data.content as Prisma.InputJsonValue)
            : Prisma.JsonNull,
          status: parsed.data.status,
          position: parsed.data.position,
          ...(parsed.data.levelIds && parsed.data.levelIds.length > 0
            ? {
                levels: {
                  connect: parsed.data.levelIds.map((lid) => ({ id: lid })),
                },
              }
            : {}),
        },
      });

      if (parsed.data.resourceIds && parsed.data.resourceIds.length > 0) {
        await Promise.all(
          parsed.data.resourceIds.map((resId, idx) =>
            tx.resource.updateMany({
              where: { id: resId, deletedAt: null },
              data: { toolId: created.id, toolPosition: idx + 1 },
            })
          )
        );
      }

      return created;
    });

    return NextResponse.json({ tool }, { status: 201 });
  } catch (error) {
    console.error("Error en POST /api/admin/tools:", error);
    return NextResponse.json(
      { error: "Error al crear la herramienta." },
      { status: 500 }
    );
  }
}
