import { Prisma, PublishStatus } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/utils";
import { topicImportSchema } from "@/lib/validations/schemas";

export async function POST(request: NextRequest) {
  const csrfError = verifyCsrfOrigin(request);
  if (csrfError) return csrfError;

  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = topicImportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "El JSON no cumple con la estructura esperada.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const targetLevelId = data.levelId?.trim();
    if (!targetLevelId) {
      return NextResponse.json(
        { error: "Debes seleccionar un nivel de destino." },
        { status: 400 }
      );
    }

    const level = await prisma.level.findFirst({
      where: { id: targetLevelId, deletedAt: null },
      select: { id: true },
    });
    if (!level) {
      return NextResponse.json(
        { error: "El nivel seleccionado no existe." },
        { status: 404 }
      );
    }

    const topicSlug = data.slug || slugify(data.title);
    if (!topicSlug) {
      return NextResponse.json(
        { error: "No se pudo generar un slug válido para el tema." },
        { status: 400 }
      );
    }

    // Update existing topic if topicId is provided
    if (data.topicId) {
      const existingById = await prisma.topic.findFirst({
        where: { id: data.topicId, deletedAt: null },
      });
      if (!existingById) {
        return NextResponse.json(
          { error: "El tema indicado por topicId no existe." },
          { status: 404 }
        );
      }

      const slugConflict = await prisma.topic.findUnique({
        where: {
          levelId_slug: { levelId: targetLevelId, slug: topicSlug },
        },
      });
      if (slugConflict && slugConflict.id !== existingById.id) {
        return NextResponse.json(
          {
            error: `Otro tema ya usa el slug "${topicSlug}" en este nivel.`,
          },
          { status: 409 }
        );
      }

      const result = await prisma.$transaction(async (tx) => {
        const updatedTopic = await tx.topic.update({
          where: { id: existingById.id },
          data: {
            levelId: targetLevelId,
            title: data.title,
            slug: topicSlug,
            description: data.description,
            coverImage: data.coverImage || null,
            gallery: data.gallery
              ? (data.gallery as Prisma.InputJsonValue)
              : Prisma.JsonNull,
            status: data.status,
            position: data.position,
          },
        });

        let lessonsUpdated = 0;
        let lessonsCreated = 0;

        for (let i = 0; i < data.lessons.length; i++) {
          const l = data.lessons[i];
          const lSlug = l.slug || slugify(l.title) || `leccion-${i + 1}`;
          const existingLesson = l.id
            ? await tx.lesson.findFirst({
                where: { id: l.id, topicId: updatedTopic.id, deletedAt: null },
              })
            : await tx.lesson.findFirst({
                where: {
                  topicId: updatedTopic.id,
                  slug: lSlug,
                  deletedAt: null,
                },
              });

          if (existingLesson) {
            await tx.lesson.update({
              where: { id: existingLesson.id },
              data: {
                title: l.title,
                slug: lSlug,
                summary: l.summary,
                imageUrl: l.imageUrl || null,
                targetAudience: l.targetAudience || null,
                learningObjectives: l.learningObjectives
                  ? (l.learningObjectives as Prisma.InputJsonValue)
                  : Prisma.JsonNull,
                estimatedMinutes: l.estimatedMinutes,
                position: l.position ?? i + 1,
                status: l.status,
                publishedAt:
                  l.status === PublishStatus.PUBLISHED
                    ? existingLesson.publishedAt ?? new Date()
                    : null,
                content: l.content as Prisma.InputJsonValue,
                activity: l.activity
                  ? (l.activity as Prisma.InputJsonValue)
                  : Prisma.JsonNull,
                tools: l.tools
                  ? (l.tools as Prisma.InputJsonValue)
                  : Prisma.JsonNull,
                miniQuiz: l.miniQuiz
                  ? (l.miniQuiz as Prisma.InputJsonValue)
                  : Prisma.JsonNull,
              },
            });
            lessonsUpdated++;
          } else {
            await tx.lesson.create({
              data: {
                topicId: updatedTopic.id,
                title: l.title,
                slug: lSlug,
                summary: l.summary,
                imageUrl: l.imageUrl || null,
                targetAudience: l.targetAudience || null,
                learningObjectives: l.learningObjectives
                  ? (l.learningObjectives as Prisma.InputJsonValue)
                  : Prisma.JsonNull,
                estimatedMinutes: l.estimatedMinutes,
                position: l.position ?? i + 1,
                status: l.status,
                publishedAt:
                  l.status === PublishStatus.PUBLISHED ? new Date() : null,
                content: l.content as Prisma.InputJsonValue,
                activity: l.activity
                  ? (l.activity as Prisma.InputJsonValue)
                  : Prisma.JsonNull,
                tools: l.tools
                  ? (l.tools as Prisma.InputJsonValue)
                  : Prisma.JsonNull,
                miniQuiz: l.miniQuiz
                  ? (l.miniQuiz as Prisma.InputJsonValue)
                  : Prisma.JsonNull,
              },
            });
            lessonsCreated++;
          }
        }

        return {
          mode: "updated",
          topic: updatedTopic,
          lessonsCreated,
          lessonsUpdated,
        };
      });

      return NextResponse.json(result, { status: 200 });
    }

    // Create new topic
    const existingTopic = await prisma.topic.findUnique({
      where: {
        levelId_slug: {
          levelId: targetLevelId,
          slug: topicSlug,
        },
      },
    });
    if (existingTopic) {
      return NextResponse.json(
        { error: `Ya existe un tema con el slug "${topicSlug}" en este nivel.` },
        { status: 409 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const createdTopic = await tx.topic.create({
        data: {
          levelId: targetLevelId,
          title: data.title,
          slug: topicSlug,
          description: data.description,
          coverImage: data.coverImage || null,
          gallery: data.gallery
            ? (data.gallery as Prisma.InputJsonValue)
            : Prisma.JsonNull,
          status: data.status,
          position: data.position,
        },
      });

      const usedLessonSlugs = new Set<string>();
      for (let i = 0; i < data.lessons.length; i++) {
        const l = data.lessons[i];
        let lSlug = l.slug || slugify(l.title) || `leccion-${i + 1}`;
        if (usedLessonSlugs.has(lSlug)) {
          lSlug = `${lSlug}-${i + 1}`;
        }
        usedLessonSlugs.add(lSlug);

        await tx.lesson.create({
          data: {
            topicId: createdTopic.id,
            title: l.title,
            slug: lSlug,
            summary: l.summary,
            imageUrl: l.imageUrl || null,
            targetAudience: l.targetAudience || null,
            learningObjectives: l.learningObjectives
              ? (l.learningObjectives as Prisma.InputJsonValue)
              : Prisma.JsonNull,
            estimatedMinutes: l.estimatedMinutes,
            position: l.position ?? i + 1,
            status: l.status,
            publishedAt:
              l.status === PublishStatus.PUBLISHED ? new Date() : null,
            content: l.content as Prisma.InputJsonValue,
            activity: l.activity
              ? (l.activity as Prisma.InputJsonValue)
              : Prisma.JsonNull,
            tools: l.tools
              ? (l.tools as Prisma.InputJsonValue)
              : Prisma.JsonNull,
            miniQuiz: l.miniQuiz
              ? (l.miniQuiz as Prisma.InputJsonValue)
              : Prisma.JsonNull,
          },
        });
      }

      return {
        mode: "created",
        topic: createdTopic,
        lessonsCreated: data.lessons.length,
        lessonsUpdated: 0,
      };
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("Error en POST /api/admin/topics/import:", error);
    return NextResponse.json(
      { error: "Error interno al importar el tema y sus lecciones." },
      { status: 500 }
    );
  }
}
