import { PublishStatus } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { isCookieSecure } from "@/lib/auth";
import { PARTICIPANT_COOKIE_NAME } from "@/lib/participant";
import { prisma } from "@/lib/prisma";
import { formatRut } from "@/lib/rut";
import { evaluationSubmitSchema } from "@/lib/validations/schemas";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;

  try {
    const evaluation = await prisma.evaluation.findFirst({
      where: {
        slug,
        status: PublishStatus.PUBLISHED,
        deletedAt: null,
      },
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

    const body = await request.json();
    const parsed = evaluationSubmitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Revisa tu RUT, nombre y respuestas.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const formattedRut = formatRut(parsed.data.rut);
    const fullName = parsed.data.fullName.trim();

    const answerMap = new Map<string, string>();
    for (const ans of parsed.data.answers) {
      answerMap.set(ans.questionId, ans.optionId);
    }

    if (answerMap.size < evaluation.questions.length) {
      return NextResponse.json(
        { error: "Debes responder todas las preguntas antes de enviar." },
        { status: 400 }
      );
    }

    let score = 0;
    const feedback = evaluation.questions.map((q) => {
      const selectedId = answerMap.get(q.id);
      const selectedOption = q.options.find((o) => o.id === selectedId);
      const correctOption = q.options.find((o) => o.isCorrect);
      const isCorrect = Boolean(selectedOption?.isCorrect);
      if (isCorrect) score += 1;

      return {
        questionId: q.id,
        prompt: q.prompt,
        selectedOptionId: selectedOption?.id ?? null,
        selectedOptionText: selectedOption?.text ?? "",
        isCorrect,
        pointsEarned: isCorrect ? 1 : 0,
        explanation: !isCorrect ? selectedOption?.explanation ?? null : null,
        correctOptionText: correctOption?.text ?? "",
      };
    });

    const participant = await prisma.participant.upsert({
      where: { rut: formattedRut },
      update: { fullName, lastAccessAt: new Date() },
      create: { rut: formattedRut, fullName, lastAccessAt: new Date() },
    });

    const attempt = await prisma.evaluationAttempt.create({
      data: {
        evaluationId: evaluation.id,
        participantId: participant.id,
        rut: formattedRut,
        fullName,
        score,
        totalQuestions: evaluation.questions.length,
        answers: feedback,
      },
    });

    const response = NextResponse.json({
      attemptId: attempt.id,
      rut: formattedRut,
      fullName,
      score,
      totalQuestions: evaluation.questions.length,
      feedback,
    });

    response.cookies.set(
      PARTICIPANT_COOKIE_NAME,
      JSON.stringify({ id: participant.id, rut: participant.rut }),
      {
        httpOnly: true,
        secure: isCookieSecure(),
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
      }
    );

    return response;
  } catch (error) {
    console.error("Error en POST /api/evaluations/[slug]/submit:", error);
    return NextResponse.json(
      { error: "Error al procesar la evaluación." },
      { status: 500 }
    );
  }
}
