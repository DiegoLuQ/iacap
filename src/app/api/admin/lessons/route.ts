import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { lessonSchema } from "@/lib/validations/schemas";

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  const q = request.nextUrl.searchParams.get("q")?.trim() || "";
  const courseId = request.nextUrl.searchParams.get("courseId") || "";
  const levelId = request.nextUrl.searchParams.get("levelId") || "";
  const topicId = request.nextUrl.searchParams.get("topicId") || "";
  const page = Math.max(1, Number(request.nextUrl.searchParams.get("page") || 1));
  const limit = Math.min(50, Math.max(1, Number(request.nextUrl.searchParams.get("limit") || 20)));

  const where: Prisma.LessonWhereInput = {
    deletedAt: null,
    ...(q ? { title: { contains: q } } : {}),
    ...(topicId ? { topicId } : {}),
    topic: {
      deletedAt: null,
      ...(levelId ? { levelId } : {}),
      level: {
        deletedAt: null,
        ...(courseId ? { courseId } : {}),
        course: { deletedAt: null },
      },
    },
  };

  const [lessons, total] = await Promise.all([
    prisma.lesson.findMany({
      where,
      orderBy: [{ updatedAt: "desc" }],
      skip: (page - 1) * limit,
      take: limit,
      include: {
        topic: {
          select: {
            id: true,
            title: true,
            level: {
              select: {
                id: true,
                title: true,
                course: { select: { id: true, title: true } },
              },
            },
          },
        },
        _count: { select: { resources: { where: { deletedAt: null } } } },
      },
    }),
    prisma.lesson.count({ where }),
  ]);

  return NextResponse.json({
    lessons,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

export async function POST(request: NextRequest) {
  const csrfError = verifyCsrfOrigin(request);
  if (csrfError) return csrfError;

  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = lessonSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Datos inválidos.", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const duplicate = await prisma.lesson.findUnique({
      where: {
        topicId_slug: {
          topicId: parsed.data.topicId,
          slug: parsed.data.slug,
        },
      },
    });
    if (duplicate) {
      return NextResponse.json(
        { error: "Ya existe una lección con ese slug en este tema." },
        { status: 409 }
      );
    }

    const lesson = await prisma.lesson.create({
      data: {
        topicId: parsed.data.topicId,
        title: parsed.data.title,
        slug: parsed.data.slug,
        summary: parsed.data.summary,
        imageUrl: parsed.data.imageUrl || null,
        targetAudience: parsed.data.targetAudience || null,
        learningObjectives: parsed.data.learningObjectives
          ? (parsed.data.learningObjectives as Prisma.InputJsonValue)
          : Prisma.JsonNull,
        content: parsed.data.content as Prisma.InputJsonValue,
        activity: parsed.data.activity
          ? (parsed.data.activity as Prisma.InputJsonValue)
          : Prisma.JsonNull,
        tools: parsed.data.tools
          ? (parsed.data.tools as Prisma.InputJsonValue)
          : Prisma.JsonNull,
        miniQuiz: parsed.data.miniQuiz
          ? (parsed.data.miniQuiz as Prisma.InputJsonValue)
          : Prisma.JsonNull,
        estimatedMinutes: parsed.data.estimatedMinutes,
        position: parsed.data.position,
        status: parsed.data.status,
        publishedAt: parsed.data.status === "PUBLISHED" ? new Date() : null,
      },
    });

    return NextResponse.json({ lesson }, { status: 201 });
  } catch (error) {
    console.error("Error en POST /api/admin/lessons:", error);
    return NextResponse.json(
      { error: "Error al crear la lección." },
      { status: 500 }
    );
  }
}
