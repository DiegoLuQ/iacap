"use client";

import {
  AlertCircle,
  Award,
  CheckCircle2,
  RotateCcw,
  Send,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatRut, isValidRut } from "@/lib/rut";

interface PublicQuestion {
  id: string;
  prompt: string;
  options: {
    id: string;
    text: string;
  }[];
}

interface FeedbackItem {
  questionId: string;
  prompt: string;
  selectedOptionText: string;
  isCorrect: boolean;
  pointsEarned: number;
  explanation: string | null;
  correctOptionText: string;
}

interface SubmitResult {
  rut: string;
  fullName: string;
  score: number;
  totalQuestions: number;
  feedback: FeedbackItem[];
}

export function EvaluationRunner({
  slug,
  questions,
  initialParticipant,
}: {
  slug: string;
  questions: PublicQuestion[];
  initialParticipant: { rut: string; fullName: string } | null;
}) {
  const router = useRouter();
  const [rut, setRut] = useState(initialParticipant?.rut || "");
  const [fullName, setFullName] = useState(initialParticipant?.fullName || "");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<SubmitResult | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!isValidRut(rut)) {
      setError("Ingresa un RUT chileno válido con formato 11.111.111-1.");
      return;
    }

    if (fullName.trim().length < 3) {
      setError("Ingresa tu nombre completo (mínimo 3 caracteres).");
      return;
    }

    if (Object.keys(answers).length < questions.length) {
      setError("Responde todas las preguntas antes de enviar la evaluación.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        rut,
        fullName: fullName.trim(),
        answers: questions.map((q) => ({
          questionId: q.id,
          optionId: answers[q.id],
        })),
      };

      const res = await fetch(`/api/evaluations/${slug}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo enviar la evaluación.");
        return;
      }
      setResult(data);
    } catch {
      setError("Error de conexión al enviar la evaluación.");
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-[#BAE6FD] bg-[#EFF6FF] p-6 sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#2563EB] text-white shadow-sm">
                <Award className="h-7 w-7" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#2563EB]">
                  Evaluación completada
                </p>
                <h2 className="text-2xl font-extrabold text-[#0F172A]">
                  Puntaje: {result.score} / {result.totalQuestions}{" "}
                  {result.totalQuestions === 1 ? "punto" : "puntos"}
                </h2>
                <p className="text-xs text-[#64748B]">
                  {result.fullName} · RUT{" "}
                  <span className="font-mono">{result.rut}</span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  setResult(null);
                  setAnswers({});
                  router.refresh();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] ring-1 ring-slate-200 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Volver a intentar
              </button>
              <Link
                href="/evaluaciones"
                className="inline-flex items-center rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                Otras evaluaciones
              </Link>
            </div>
          </div>
        </div>

        {/* Question-by-question feedback */}
        <div className="space-y-4">
          {result.feedback.map((item, idx) => (
            <div
              key={item.questionId}
              className={`rounded-2xl border p-6 ${
                item.isCorrect
                  ? "border-emerald-200 bg-white"
                  : "border-amber-200 bg-white"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-base font-bold text-[#0F172A]">
                  {idx + 1}. {item.prompt}
                </h3>
                {item.isCorrect ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    +1 punto
                  </span>
                ) : (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700">
                    <AlertCircle className="h-3.5 w-3.5" />
                    0 puntos
                  </span>
                )}
              </div>

              <p className="mt-2 text-sm text-[#64748B]">
                Tu respuesta:{" "}
                <strong className="text-[#0F172A]">
                  {item.selectedOptionText}
                </strong>
              </p>

              {!item.isCorrect && (
                <div className="mt-3 space-y-2 rounded-xl border border-amber-200 bg-amber-50/60 p-4 text-sm">
                  {item.explanation && (
                    <p className="text-[#0F172A]">
                      <strong>Aclaración:</strong> {item.explanation}
                    </p>
                  )}
                  <p className="text-xs text-emerald-800">
                    <strong>Respuesta correcta:</strong>{" "}
                    {item.correctOptionText}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* Participant Identification */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-bold text-[#0F172A]">
          Datos del participante
        </h2>
        <p className="mt-1 text-xs text-[#64748B]">
          Tu RUT y nombre quedarán registrados junto con tu resultado.
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-[#0F172A]">
              RUT (formato 11.111.111-1)
            </label>
            <input
              type="text"
              required
              maxLength={12}
              placeholder="11.111.111-1"
              value={rut}
              onChange={(e) => setRut(formatRut(e.target.value))}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#BAE6FD]"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-[#0F172A]">
              Nombre completo
            </label>
            <input
              type="text"
              required
              placeholder="Ej. María González"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#BAE6FD]"
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Questions */}
      <div className="space-y-6">
        {questions.map((q, qIdx) => (
          <div
            key={q.id}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <h3 className="text-base font-bold text-[#0F172A]">
              {qIdx + 1}. {q.prompt}
            </h3>

            <div className="mt-4 space-y-2.5">
              {q.options.map((opt) => {
                const selected = answers[q.id] === opt.id;
                return (
                  <label
                    key={opt.id}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 text-sm transition-colors ${
                      selected
                        ? "border-[#2563EB] bg-[#EFF6FF] text-[#0F172A]"
                        : "border-slate-200 bg-white text-[#334155] hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`question-${q.id}`}
                      value={opt.id}
                      checked={selected}
                      onChange={() =>
                        setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))
                      }
                      className="h-4 w-4 text-[#2563EB]"
                    />
                    <span>{opt.text}</span>
                  </label>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#1D4ED8] disabled:opacity-60"
        >
          <Send className="h-4 w-4" />
          {submitting ? "Enviando evaluación..." : "Enviar respuestas"}
        </button>
      </div>
    </form>
  );
}
