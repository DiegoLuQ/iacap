import { PublishStatus } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentParticipant } from "@/lib/participant";
import { prisma } from "@/lib/prisma";

interface StoredMiniQuizOption {
  text: string;
  isCorrect: boolean;
  explanation?: string | null;
}

interface StoredMiniQuizQuestion {
  prompt: string;
  options: StoredMiniQuizOption[];
}

const submitMiniQuizSchema = z.object({
  lessonId: z.string().min(1),
  answers: z.array(
    z.object({
      questionIndex: z.number().int().min(0),
      selectedText: z.string().min(1),
    })
  ),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const participant = await getCurrentParticipant();
  if (!participant) {
    return NextResponse.json(
      { error: "Debes identificarte con tu RUT y nombre para guardar tu avance." },
      { status: 401 }
    );
  }

  try {
    const { slug } = await context.params;
    const body = await request.json();
    const parsed = submitMiniQuizSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Respuestas inválidas." },
        { status: 400 }
      );
    }

    const lesson = await prisma.lesson.findFirst({
      where: {
        id: parsed.data.lessonId,
        slug,
        status: PublishStatus.PUBLISHED,
        deletedAt: null,
      },
      select: {
        id: true,
        miniQuiz: true,
      },
    });

    if (!lesson || !Array.isArray(lesson.miniQuiz)) {
      return NextResponse.json(
        { error: "Mini evaluación no encontrada para esta lección." },
        { status: 404 }
      );
    }

    const questions = lesson.miniQuiz as unknown as StoredMiniQuizQuestion[];
    if (questions.length === 0) {
      return NextResponse.json(
        { error: "Esta lección no tiene mini evaluación configurada." },
        { status: 400 }
      );
    }

    const answerMap = new Map<number, string>();
    for (const ans of parsed.data.answers) {
      answerMap.set(ans.questionIndex, ans.selectedText);
    }

    if (answerMap.size < questions.length) {
      return NextResponse.json(
        { error: "Responde todas las preguntas antes de verificar." },
        { status: 400 }
      );
    }

    let score = 0;
    const feedback = questions.map((q, qIdx) => {
      const selectedText = answerMap.get(qIdx) || "";
      const pickedOpt = q.options.find((o) => o.text === selectedText);
      const isCorrect = Boolean(pickedOpt?.isCorrect);
      if (isCorrect) score += 1;

      return {
        questionIndex: qIdx,
        selectedText,
        isCorrect,
        explanation: !isCorrect ? pickedOpt?.explanation ?? null : null,
      };
    });

    const totalQuestions = questions.length;
    const passed = score === totalQuestions;

    await prisma.lessonQuizAttempt.create({
      data: {
        lessonId: lesson.id,
        participantId: participant.id,
        rut: participant.rut,
        fullName: participant.fullName,
        score,
        totalQuestions,
        passed,
      },
    });

    return NextResponse.json({
      score,
      totalQuestions,
      passed,
      feedback,
    });
  } catch (error) {
    console.error("Error en POST /api/lessons/[slug]/mini-quiz:", error);
    return NextResponse.json(
      { error: "Error al verificar la mini evaluación." },
      { status: 500 }
    );
  }
}
