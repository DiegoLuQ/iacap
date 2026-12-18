import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { evaluationSchema } from "@/lib/validations/schemas";

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  const level = request.nextUrl.searchParams.get("level") || undefined;

  const evaluations = await prisma.evaluation.findMany({
    where: {
      deletedAt: null,
      ...(level === "BASICO" || level === "NORMAL" || level === "AVANZADO"
        ? { level }
        : {}),
    },
    orderBy: [{ createdAt: "desc" }],
    include: {
      course: { select: { id: true, title: true } },
      _count: {
        select: {
          questions: true,
          attempts: true,
        },
      },
    },
  });

  return NextResponse.json({ evaluations });
}

export async function POST(request: NextRequest) {
  const csrfError = verifyCsrfOrigin(request);
  if (csrfError) return csrfError;

  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = evaluationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Revisa los datos de la evaluación.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const existingSlug = await prisma.evaluation.findUnique({
      where: { slug: parsed.data.slug },
    });
    if (existingSlug) {
      return NextResponse.json(
        { error: "Ya existe una evaluación con ese slug." },
        { status: 409 }
      );
    }

    const evaluation = await prisma.evaluation.create({
      data: {
        title: parsed.data.title,
        slug: parsed.data.slug,
        description: parsed.data.description,
        level: parsed.data.level,
        courseId: parsed.data.courseId || null,
        status: parsed.data.status,
        questions: {
          create: parsed.data.questions.map((q, qIdx) => ({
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
      include: {
        questions: { include: { options: true } },
      },
    });

    return NextResponse.json({ evaluation }, { status: 201 });
  } catch (error) {
    console.error("Error en POST /api/admin/evaluations:", error);
    return NextResponse.json(
      { error: "Error al crear la evaluación." },
      { status: 500 }
    );
  }
}
