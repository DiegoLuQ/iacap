import { PublishStatus } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const levelSlug = request.nextUrl.searchParams.get("levelSlug");

    const topic = await prisma.topic.findFirst({
      where: {
        slug,
        status: PublishStatus.PUBLISHED,
        deletedAt: null,
        level: {
          status: PublishStatus.PUBLISHED,
          deletedAt: null,
          ...(levelSlug ? { slug: levelSlug } : {}),
          course: {
            status: PublishStatus.PUBLISHED,
            deletedAt: null,
          },
        },
      },
      include: {
        level: {
          select: {
            id: true,
            title: true,
            slug: true,
            course: { select: { id: true, title: true, slug: true } },
          },
        },
        lessons: {
          where: { status: PublishStatus.PUBLISHED, deletedAt: null },
          orderBy: [{ position: "asc" }, { createdAt: "asc" }],
          select: {
            id: true,
            title: true,
            slug: true,
            summary: true,
            estimatedMinutes: true,
            position: true,
            publishedAt: true,
          },
        },
      },
    });

    if (!topic) {
      return NextResponse.json(
        { error: "Tema no encontrado." },
        { status: 404 }
      );
    }

    return NextResponse.json({ topic });
  } catch (error) {
    console.error("Error en GET /api/topics/[slug]:", error);
    return NextResponse.json(
      { error: "Error al obtener el tema." },
      { status: 500 }
    );
  }
}
