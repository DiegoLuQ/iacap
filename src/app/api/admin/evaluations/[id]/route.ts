import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { evaluationSchema } from "@/lib/validations/schemas";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const evaluation = await prisma.evaluation.findFirst({
    where: { id, deletedAt: null },
    include: {
      questions: {
        orderBy: { position: "asc" },
        include: {
          options: { orderBy: { position: "asc" } },
        },
      },
    },
  });

  if (!evaluation) {
    return NextResponse.json(
      { error: "Evaluación no encontrada." },
      { status: 404 }
    );
  }

  return NextResponse.json({ evaluation });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const csrfError = verifyCsrfOrigin(request);
  if (csrfError) return csrfError;

  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;

  try {
    const existing = await prisma.evaluation.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Evaluación no encontrada." },
        { status: 404 }
      );
    }

    const body = await request.json();

    // Quick status toggle support
    if (
      Object.keys(body).length === 1 &&
      (body.status === "DRAFT" || body.status === "PUBLISHED")
    ) {
      const updated = await prisma.evaluation.update({
        where: { id },
        data: { status: body.status },
      });
      return NextResponse.json({ evaluation: updated });
    }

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

    if (parsed.data.slug !== existing.slug) {
      const conflict = await prisma.evaluation.findUnique({
        where: { slug: parsed.data.slug },
      });
      if (conflict && conflict.id !== id) {
        return NextResponse.json(
          { error: "Ya existe otra evaluación con ese slug." },
          { status: 409 }
        );
      }
    }

    const evaluation = await prisma.$transaction(async (tx) => {
      await tx.evaluationQuestion.deleteMany({
        where: { evaluationId: id },
      });

      return tx.evaluation.update({
        where: { id },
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
      });
    });

    return NextResponse.json({ evaluation });
  } catch (error) {
    console.error("Error en PATCH /api/admin/evaluations/[id]:", error);
    return NextResponse.json(
      { error: "Error al actualizar la evaluación." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const csrfError = verifyCsrfOrigin(request);
  if (csrfError) return csrfError;

  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const existing = await prisma.evaluation.findFirst({
    where: { id, deletedAt: null },
  });
  if (!existing) {
    return NextResponse.json(
      { error: "Evaluación no encontrada." },
      { status: 404 }
    );
  }

  await prisma.evaluation.update({
    where: { id },
    data: {
      deletedAt: new Date(),
      slug: `${existing.slug}-deleted-${Date.now()}`,
    },
  });

  return NextResponse.json({ ok: true });
}
