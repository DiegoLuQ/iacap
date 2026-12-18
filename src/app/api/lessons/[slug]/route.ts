import { PublishStatus } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const topicSlug = request.nextUrl.searchParams.get("topicSlug");

    const lesson = await prisma.lesson.findFirst({
      where: {
        slug,
        status: PublishStatus.PUBLISHED,
        deletedAt: null,
        topic: {
          status: PublishStatus.PUBLISHED,
          deletedAt: null,
          ...(topicSlug ? { slug: topicSlug } : {}),
          level: {
            status: PublishStatus.PUBLISHED,
            deletedAt: null,
            course: {
              status: PublishStatus.PUBLISHED,
              deletedAt: null,
            },
          },
        },
      },
      include: {
        resources: {
          where: { deletedAt: null },
          orderBy: { createdAt: "asc" },
        },
        topic: {
          select: {
            id: true,
            title: true,
            slug: true,
            level: {
              select: {
                id: true,
                title: true,
                slug: true,
                course: { select: { id: true, title: true, slug: true } },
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
  } catch (error) {
    console.error("Error en GET /api/lessons/[slug]:", error);
    return NextResponse.json(
      { error: "Error al obtener la lección." },
      { status: 500 }
    );
  }
}
