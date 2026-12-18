import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/utils";
import { evaluationImportSchema } from "@/lib/validations/schemas";

export async function POST(request: NextRequest) {
  const csrfError = verifyCsrfOrigin(request);
  if (csrfError) return csrfError;

  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = evaluationImportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "El JSON no cumple con la estructura de evaluación esperada.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const evalSlug = data.slug || slugify(data.title);
    if (!evalSlug) {
      return NextResponse.json(
        { error: "No se pudo generar un slug válido." },
        { status: 400 }
      );
    }

    // Update existing evaluation if evaluationId is provided
    if (data.evaluationId) {
      const existing = await prisma.evaluation.findFirst({
        where: { id: data.evaluationId, deletedAt: null },
      });
      if (!existing) {
        return NextResponse.json(
          { error: "La evaluación indicada por evaluationId no existe." },
          { status: 404 }
        );
      }

      if (evalSlug !== existing.slug) {
        const conflict = await prisma.evaluation.findUnique({
          where: { slug: evalSlug },
        });
        if (conflict && conflict.id !== existing.id) {
          return NextResponse.json(
            { error: `Otra evaluación ya usa el slug "${evalSlug}".` },
            { status: 409 }
          );
        }
      }

      const evaluation = await prisma.$transaction(async (tx) => {
        await tx.evaluationQuestion.deleteMany({
          where: { evaluationId: existing.id },
        });

        return tx.evaluation.update({
          where: { id: existing.id },
          data: {
            title: data.title,
            slug: evalSlug,
            description: data.description,
            level: data.level,
            courseId: data.courseId || null,
            status: data.status,
            questions: {
              create: data.questions.map((q, qIdx) => ({
                prompt: q.prompt,
                position: qIdx + 1,
                options: {
                  create: q.options.map((opt, oIdx) => ({
                    text: opt.text,
                    isCorrect: opt.isCorrect,
                    explanation: opt.isCorrect ? null : opt.explanation || null,
                    position: oIdx + 1,
                  })),
                },
              })),
            },
          },
        });
      });

      return NextResponse.json(
        {
          mode: "updated",
          evaluation,
          questionsCount: data.questions.length,
        },
        { status: 200 }
      );
    }

    // Create new evaluation
    const existingSlug = await prisma.evaluation.findUnique({
      where: { slug: evalSlug },
    });
    if (existingSlug) {
      return NextResponse.json(
        { error: `Ya existe una evaluación con el slug "${evalSlug}".` },
        { status: 409 }
      );
    }

    const evaluation = await prisma.evaluation.create({
      data: {
        title: data.title,
        slug: evalSlug,
        description: data.description,
        level: data.level,
        courseId: data.courseId || null,
        status: data.status,
        questions: {
          create: data.questions.map((q, qIdx) => ({
            prompt: q.prompt,
            position: qIdx + 1,
            options: {
              create: q.options.map((opt, oIdx) => ({
                text: opt.text,
                isCorrect: opt.isCorrect,
                explanation: opt.isCorrect ? null : opt.explanation || null,
                position: oIdx + 1,
              })),
            },
          })),
        },
      },
    });

    return NextResponse.json(
      {
        mode: "created",
        evaluation,
        questionsCount: data.questions.length,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error en POST /api/admin/evaluations/import:", error);
    return NextResponse.json(
      { error: "Error interno al importar la evaluación." },
      { status: 500 }
    );
  }
}
