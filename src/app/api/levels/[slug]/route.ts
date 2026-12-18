import { PublishStatus } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const courseSlug = request.nextUrl.searchParams.get("courseSlug");

    const level = await prisma.level.findFirst({
      where: {
        slug,
        status: PublishStatus.PUBLISHED,
        deletedAt: null,
        course: {
          status: PublishStatus.PUBLISHED,
          deletedAt: null,
          ...(courseSlug ? { slug: courseSlug } : {}),
        },
      },
      include: {
        course: { select: { id: true, title: true, slug: true } },
        topics: {
          where: { status: PublishStatus.PUBLISHED, deletedAt: null },
          orderBy: [{ position: "asc" }, { createdAt: "asc" }],
          include: {
            _count: {
              select: {
                lessons: {
                  where: { status: PublishStatus.PUBLISHED, deletedAt: null },
                },
              },
            },
          },
        },
      },
    });

    if (!level) {
      return NextResponse.json(
        { error: "Nivel no encontrado." },
        { status: 404 }
      );
    }

    return NextResponse.json({ level });
  } catch (error) {
    console.error("Error en GET /api/levels/[slug]:", error);
    return NextResponse.json(
      { error: "Error al obtener el nivel." },
      { status: 500 }
    );
  }
}
