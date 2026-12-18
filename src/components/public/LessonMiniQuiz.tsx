"use client";

import {
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  LockOpen,
  RotateCcw,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export interface MiniQuizOption {
  text: string;
  isCorrect: boolean;
  explanation?: string | null;
}

export interface MiniQuizQuestion {
  prompt: string;
  options: MiniQuizOption[];
}

interface QuizFeedbackItem {
  questionIndex: number;
  selectedText: string;
  isCorrect: boolean;
  explanation: string | null;
}

function shuffleOptions<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function LessonMiniQuiz({
  lessonId,
  lessonSlug,
  questions,
  initialPassed = false,
}: {
  lessonId: string;
  lessonSlug: string;
  questions: MiniQuizQuestion[];
  initialPassed?: boolean;
}) {
  const router = useRouter();
  const [attemptSeed, setAttemptSeed] = useState(1);
  const [selected, setSelected] = useState<Record<number, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    score: number;
    totalQuestions: number;
    passed: boolean;
    feedback: QuizFeedbackItem[];
  } | null>(null);

  const [randomizedQuestions, setRandomizedQuestions] =
    useState<MiniQuizQuestion[]>(questions);

  useEffect(() => {
    const timer = setTimeout(() => {
      setRandomizedQuestions(
        questions.map((q) => ({
          ...q,
          options: shuffleOptions(q.options),
        }))
      );
    }, 0);
    return () => clearTimeout(timer);
  }, [questions, attemptSeed]);

  if (!questions || questions.length === 0) return null;

  const total = randomizedQuestions.length;
  const allAnswered = Object.keys(selected).length === total;
  const isPassed = Boolean(result?.passed || initialPassed);

  async function handleVerify() {
    setError(null);
    setSubmitting(true);
    try {
      const answers = randomizedQuestions.map((_, idx) => ({
        questionIndex: idx,
        selectedText: selected[idx],
      }));

      const res = await fetch(`/api/lessons/${lessonSlug}/mini-quiz`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId, answers }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo verificar la mini evaluación.");
        return;
      }
      setResult(data);
      if (data.passed) {
        router.refresh();
      }
    } catch {
      setError("Error de conexión al verificar respuestas.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mt-10 rounded-2xl border border-[#BAE6FD] bg-[#EFF6FF]/60 p-6 sm:p-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2563EB] text-white">
            <HelpCircle className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#0F172A]">
              Comprueba lo aprendido
            </h2>
            <p className="text-xs text-[#64748B]">
              Responde correctamente las {total} preguntas para aprobar y
              habilitar la siguiente lección.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isPassed && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
              <LockOpen className="h-3.5 w-3.5" />
              Aprobada
            </span>
          )}
          {result && (
            <>
              <span className="rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-[#2563EB] ring-1 ring-[#BAE6FD]">
                Resultado: {result.score} / {result.totalQuestions}
              </span>
              <button
                type="button"
                onClick={() => {
                  setSelected({});
                  setResult(null);
                  setError(null);
                  setAttemptSeed((s) => s + 1);
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] ring-1 ring-slate-200 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reintentar
              </button>
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="space-y-4">
        {randomizedQuestions.map((q, qIdx) => {
          const pickedText = selected[qIdx];
          const feedbackItem = result?.feedback.find(
            (f) => f.questionIndex === qIdx
          );

          return (
            <div
              key={qIdx}
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <p className="text-sm font-bold text-[#0F172A]">
                {qIdx + 1}. {q.prompt}
              </p>

              <div className="mt-3 space-y-2">
                {q.options.map((opt, oIdx) => {
                  const isPicked = pickedText === opt.text;
                  let borderClass = "border-slate-200 hover:bg-slate-50";
                  if (result) {
                    if (isPicked && feedbackItem?.isCorrect) {
                      borderClass = "border-emerald-300 bg-emerald-50/60";
                    } else if (isPicked && !feedbackItem?.isCorrect) {
                      borderClass = "border-red-300 bg-red-50/60";
                    }
                  } else if (isPicked) {
                    borderClass = "border-[#2563EB] bg-[#EFF6FF]";
                  }

                  return (
                    <label
                      key={oIdx}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm transition-colors ${borderClass}`}
                    >
                      <input
                        type="radio"
                        name={`mini-quiz-${qIdx}`}
                        disabled={Boolean(result)}
                        checked={isPicked}
                        onChange={() =>
                          setSelected((prev) => ({
                            ...prev,
                            [qIdx]: opt.text,
                          }))
                        }
                        className="h-4 w-4 text-[#2563EB]"
                      />
                      <span className="text-[#0F172A]">{opt.text}</span>
                    </label>
                  );
                })}
              </div>

              {feedbackItem && (
                <div className="mt-3">
                  {feedbackItem.isCorrect ? (
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                      ¡Correcto!
                    </p>
                  ) : (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-[#0F172A]">
                      <p className="flex items-center gap-1.5 font-semibold text-amber-800">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        Revisa tu respuesta:
                      </p>
                      <p className="mt-1">
                        {feedbackItem.explanation ||
                          "Esta alternativa no es correcta. Revisa el contenido de la lección e inténtalo nuevamente."}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!result && (
        <div className="mt-5 flex justify-end">
          <button
            type="button"
            disabled={!allAnswered || submitting}
            onClick={handleVerify}
            className="rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#1D4ED8] disabled:opacity-50"
          >
            {submitting ? "Verificando..." : "Verificar respuestas"}
          </button>
        </div>
      )}
    </section>
  );
}
