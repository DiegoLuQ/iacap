import { Prisma, PublishStatus } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";

export async function POST(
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

    const suffix = Date.now().toString().slice(-5);
    const copy = await prisma.lesson.create({
      data: {
        topicId: existing.topicId,
        title: `${existing.title} (Copia)`,
        slug: `${existing.slug}-copia-${suffix}`,
        summary: existing.summary,
        imageUrl: existing.imageUrl,
        targetAudience: existing.targetAudience,
        learningObjectives: existing.learningObjectives
          ? (existing.learningObjectives as Prisma.InputJsonValue)
          : Prisma.JsonNull,
        content: existing.content as Prisma.InputJsonValue,
        activity: existing.activity
          ? (existing.activity as Prisma.InputJsonValue)
          : Prisma.JsonNull,
        tools: existing.tools
          ? (existing.tools as Prisma.InputJsonValue)
          : Prisma.JsonNull,
        miniQuiz: existing.miniQuiz
          ? (existing.miniQuiz as Prisma.InputJsonValue)
          : Prisma.JsonNull,
        estimatedMinutes: existing.estimatedMinutes,
        position: existing.position + 1,
        status: PublishStatus.DRAFT,
        publishedAt: null,
      },
    });

    return NextResponse.json({ lesson: copy }, { status: 201 });
  } catch (error) {
    console.error("Error en POST /api/admin/lessons/[id]/duplicate:", error);
    return NextResponse.json(
      { error: "Error al duplicar la lección." },
      { status: 500 }
    );
  }
}
