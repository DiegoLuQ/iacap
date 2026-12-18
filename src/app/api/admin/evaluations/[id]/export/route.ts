import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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
      course: { select: { title: true } },
      questions: {
        orderBy: { position: "asc" },
        select: {
          prompt: true,
          options: {
            orderBy: { position: "asc" },
            select: {
              text: true,
              isCorrect: true,
              explanation: true,
            },
          },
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

  return NextResponse.json({
    _instrucciones:
      "JSON exportado desde AiCap. Puedes analizar o modificar esta evaluación (manteniendo evaluationId para actualizarla, o quitándolo para crear una nueva). Cada pregunta debe tener entre 3 y 5 alternativas, exactamente 1 con isCorrect: true, y las incorrectas con explanation.",
    evaluationId: evaluation.id,
    title: evaluation.title,
    slug: evaluation.slug,
    description: evaluation.description,
    level: evaluation.level,
    courseId: evaluation.courseId,
    status: evaluation.status,
    questions: evaluation.questions,
  });
}
