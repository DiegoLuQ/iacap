"use client";

import {
  CheckCircle2,
  Clock,
  MessageSquarePlus,
  Send,
  Trash2,
} from "lucide-react";
import { useState } from "react";

export interface ParticipantRepetitiveTask {
  id: string;
  taskText: string;
  frequency: string | null;
  createdAt: string;
}

const FREQUENCIES = [
  "Todos los días",
  "Varias veces al día",
  "Todas las semanas",
  "Todos los meses",
];

export function RepetitiveTaskSection({
  participantName,
  initialTasks,
}: {
  participantName: string;
  initialTasks: ParticipantRepetitiveTask[];
}) {
  const [tasks, setTasks] = useState<ParticipantRepetitiveTask[]>(initialTasks);
  const [taskText, setTaskText] = useState("");
  const [frequency, setFrequency] = useState("Todos los días");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/participant/repetitive-tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskText, frequency }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "No se pudo enviar tu comentario.");
      }
      setTasks((prev) => [data.task, ...prev]);
      setTaskText("");
      setSuccessMsg("¡Gracias! Tu tarea repetitiva quedó registrada.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al enviar tu comentario."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(
      `/api/participant/repetitive-tasks?id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setTasks((prev) => prev.filter((t) => t.id !== id));
    }
  }

  return (
    <section className="mt-14 rounded-2xl border border-[#BAE6FD] bg-gradient-to-br from-[#EFF6FF]/80 to-white p-6 shadow-sm sm:p-8">
      <div className="mb-5 flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#2563EB] text-white shadow-sm">
          <MessageSquarePlus className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-[#0F172A]">
            ¿Qué tarea repetitiva haces cada día?
          </h2>
          <p className="mt-1 text-sm text-[#64748B]">
            Hola <span className="font-semibold text-[#0F172A]">{participantName}</span>, cuéntanos qué actividad realizas de forma repetitiva en tu jornada diaria para crear nuevas guías y soluciones con IA pensadas en tu trabajo.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700">
            {error}
          </div>
        )}
        {successMsg && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-700">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {successMsg}
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#475569]">
            Describe tu tarea repetitiva
          </label>
          <textarea
            rows={3}
            required
            minLength={8}
            maxLength={1500}
            value={taskText}
            onChange={(e) => setTaskText(e.target.value)}
            placeholder="Ej: Todos los días reviso planillas de asistencia, redacto correos de seguimiento o paso datos de un PDF a Excel..."
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#475569]">
              <Clock className="h-3.5 w-3.5 text-[#2563EB]" />
              Frecuencia:
            </span>
            {FREQUENCIES.map((freq) => {
              const active = frequency === freq;
              return (
                <button
                  key={freq}
                  type="button"
                  onClick={() => setFrequency(freq)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-[#2563EB] text-white shadow-sm"
                      : "bg-white text-[#475569] ring-1 ring-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {freq}
                </button>
              );
            })}
          </div>

          <button
            type="submit"
            disabled={submitting || taskText.trim().length < 8}
            className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#1D4ED8] disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            {submitting ? "Enviando..." : "Enviar tarea"}
          </button>
        </div>
      </form>

      {tasks.length > 0 && (
        <div className="mt-6 border-t border-slate-200/80 pt-5">
          <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-[#64748B]">
            Tus tareas enviadas ({tasks.length})
          </h3>
          <div className="space-y-2.5">
            {tasks.map((t) => (
              <div
                key={t.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-relaxed text-[#0F172A]">
                    {t.taskText}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-[#64748B]">
                    {t.frequency && (
                      <span className="rounded-md bg-[#EFF6FF] px-2 py-0.5 font-semibold text-[#2563EB]">
                        {t.frequency}
                      </span>
                    )}
                    <span>
                      {new Date(t.createdAt).toLocaleDateString("es-CL")}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  title="Eliminar comentario"
                  onClick={() => handleDelete(t.id)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
