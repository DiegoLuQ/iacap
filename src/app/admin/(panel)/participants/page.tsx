"use client";

import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Search,
  Users,
  X,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { formatDateCL } from "@/lib/utils";

interface ParticipantAttempt {
  id: string;
  score: number;
  totalQuestions: number;
  createdAt: string;
  evaluation: {
    id: string;
    title: string;
    level: "BASICO" | "NORMAL" | "AVANZADO";
  };
}

interface ParticipantLessonQuiz {
  id: string;
  score: number;
  totalQuestions: number;
  passed: boolean;
  createdAt: string;
  lesson: {
    id: string;
    title: string;
  };
}

interface ParticipantRepetitiveTaskItem {
  id: string;
  taskText: string;
  frequency: string | null;
  createdAt: string;
}

interface ParticipantItem {
  id: string;
  rut: string;
  fullName: string;
  lastAccessAt: string;
  createdAt: string;
  attempts: ParticipantAttempt[];
  lessonQuizzes: ParticipantLessonQuiz[];
  repetitiveTasks: ParticipantRepetitiveTaskItem[];
}

interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const LEVEL_LABELS: Record<string, string> = {
  BASICO: "Básico",
  NORMAL: "Normal",
  AVANZADO: "Avanzado",
};

export default function AdminParticipantsPage() {
  const [participants, setParticipants] = useState<ParticipantItem[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo>({
    page: 1,
    limit: 30,
    total: 0,
    totalPages: 1,
  });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal for viewing mini-evaluations and evaluation details
  const [selectedParticipant, setSelectedParticipant] =
    useState<ParticipantItem | null>(null);

  const loadData = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/admin/participants?q=${encodeURIComponent(
          search
        )}&page=${page}&limit=30`
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setParticipants(data.participants || []);
      if (data.pagination) setPagination(data.pagination);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al cargar participantes."
      );
    } finally {
      setLoading(false);
    }
  }, [search, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">Participantes</h1>
          <p className="text-sm text-[#64748B]">
            Usuarios registrados al ingresar a capacitaciones y su avance en
            evaluaciones.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl bg-[#EFF6FF] px-4 py-2 text-xs font-semibold text-[#2563EB] ring-1 ring-[#BAE6FD]">
          <Users className="h-4 w-4" />
          {pagination.total}{" "}
          {pagination.total === 1 ? "participante" : "participantes"}
        </div>
      </div>

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
        <input
          type="text"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Buscar por RUT o nombre..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-[#2563EB] focus:outline-none"
        />
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-semibold uppercase text-[#64748B]">
              <tr>
                <th className="whitespace-nowrap px-5 py-3.5">RUT</th>
                <th className="whitespace-nowrap px-5 py-3.5">
                  Nombre completo
                </th>
                <th className="whitespace-nowrap px-5 py-3.5">
                  Último ingreso
                </th>
                <th className="whitespace-nowrap px-5 py-3.5">
                  Mini evaluaciones
                </th>
                <th className="whitespace-nowrap px-5 py-3.5">
                  Evaluaciones por nivel
                </th>
                <th className="whitespace-nowrap px-5 py-3.5">
                  Tareas repetitivas
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-8 text-center text-[#64748B]"
                  >
                    Cargando participantes...
                  </td>
                </tr>
              ) : participants.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-8 text-center text-[#64748B]"
                  >
                    Aún no hay participantes registrados.
                  </td>
                </tr>
              ) : (
                participants.map((p) => {
                  const passedQuizzes = p.lessonQuizzes.filter(
                    (q) => q.passed
                  ).length;

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-semibold text-[#0F172A]">
                        {p.rut}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 font-semibold text-[#0F172A]">
                        {p.fullName}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-xs text-[#64748B]">
                        {formatDateCL(p.lastAccessAt)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5">
                        {p.lessonQuizzes.length === 0 ? (
                          <span className="text-xs text-[#64748B]">
                            Sin intentos
                          </span>
                        ) : (
                          <div className="flex items-center gap-2.5">
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {passedQuizzes} aprobadas
                            </span>
                            <button
                              type="button"
                              onClick={() => setSelectedParticipant(p)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#EFF6FF] px-2.5 py-1 text-xs font-semibold text-[#2563EB] hover:bg-[#BAE6FD]/50"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Ver ({p.lessonQuizzes.length})
                            </button>
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        {p.attempts.length === 0 ? (
                          <span className="text-xs text-[#64748B]">
                            Sin evaluaciones
                          </span>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2">
                            {p.attempts.slice(0, 2).map((a) => (
                              <span
                                key={a.id}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs"
                              >
                                <span className="font-semibold text-[#2563EB]">
                                  {LEVEL_LABELS[a.evaluation.level] ??
                                    a.evaluation.level}
                                </span>
                                <span className="font-bold text-emerald-700">
                                  {a.score}/{a.totalQuestions}
                                </span>
                              </span>
                            ))}
                            {p.attempts.length > 2 && (
                              <button
                                type="button"
                                onClick={() => setSelectedParticipant(p)}
                                className="text-xs font-semibold text-[#2563EB] hover:underline"
                              >
                                +{p.attempts.length - 2} más
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5">
                        {p.repetitiveTasks.length === 0 ? (
                          <span className="text-xs text-[#64748B]">
                            Sin comentarios
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setSelectedParticipant(p)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#EFF6FF] px-2.5 py-1 text-xs font-semibold text-[#2563EB] hover:bg-[#BAE6FD]/50"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Ver ({p.repetitiveTasks.length})
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination (30 per page) */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-[#F8FAFC] px-5 py-3 text-xs text-[#64748B]">
          <span>
            Página <strong className="text-[#0F172A]">{pagination.page}</strong>{" "}
            de{" "}
            <strong className="text-[#0F172A]">{pagination.totalPages}</strong>{" "}
            ({pagination.total} registros · 30 por página)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 font-semibold text-[#0F172A] ring-1 ring-slate-200 hover:bg-slate-50 disabled:opacity-50"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Anterior
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() =>
                setPage((p) => Math.min(pagination.totalPages, p + 1))
              }
              className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 font-semibold text-[#0F172A] ring-1 ring-slate-200 hover:bg-slate-50 disabled:opacity-50"
            >
              Siguiente
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Modal: Mini Evaluations & Level Evaluations Detail */}
      {selectedParticipant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-[#0F172A]">
                  {selectedParticipant.fullName}
                </h2>
                <p className="font-mono text-xs text-[#64748B]">
                  RUT: {selectedParticipant.rut} · Último ingreso:{" "}
                  {formatDateCL(selectedParticipant.lastAccessAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedParticipant(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-6">
              {/* Mini Quizzes */}
              <div>
                <h3 className="mb-3 text-sm font-bold text-[#0F172A]">
                  Mini evaluaciones de lecciones (
                  {selectedParticipant.lessonQuizzes.length})
                </h3>
                {selectedParticipant.lessonQuizzes.length === 0 ? (
                  <p className="text-xs text-[#64748B]">
                    Aún no ha respondido mini evaluaciones.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {selectedParticipant.lessonQuizzes.map((lq) => (
                      <div
                        key={lq.id}
                        className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-[#0F172A]">
                            {lq.lesson.title}
                          </p>
                          <p className="text-[#64748B]">
                            {formatDateCL(lq.createdAt)}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="font-bold text-[#2563EB]">
                            {lq.score} / {lq.totalQuestions}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-semibold ${
                              lq.passed
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {lq.passed ? "Aprobada" : "Reintentar"}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Level Evaluations */}
              <div>
                <h3 className="mb-3 text-sm font-bold text-[#0F172A]">
                  Evaluaciones por nivel ({selectedParticipant.attempts.length})
                </h3>
                {selectedParticipant.attempts.length === 0 ? (
                  <p className="text-xs text-[#64748B]">
                    Aún no ha rendido evaluaciones por nivel.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {selectedParticipant.attempts.map((a) => (
                      <div
                        key={a.id}
                        className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-[#0F172A]">
                            {a.evaluation.title}
                          </p>
                          <p className="text-[#64748B]">
                            Nivel{" "}
                            {LEVEL_LABELS[a.evaluation.level] ??
                              a.evaluation.level}{" "}
                            · {formatDateCL(a.createdAt)}
                          </p>
                        </div>
                        <span className="shrink-0 font-bold text-emerald-700">
                          {a.score} / {a.totalQuestions} pts
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Repetitive Tasks */}
              <div>
                <h3 className="mb-3 text-sm font-bold text-[#0F172A]">
                  Tareas repetitivas reportadas (
                  {selectedParticipant.repetitiveTasks.length})
                </h3>
                {selectedParticipant.repetitiveTasks.length === 0 ? (
                  <p className="text-xs text-[#64748B]">
                    Aún no ha enviado comentarios de tareas repetitivas.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {selectedParticipant.repetitiveTasks.map((rt) => (
                      <div
                        key={rt.id}
                        className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 text-xs"
                      >
                        <p className="leading-relaxed text-[#0F172A]">
                          {rt.taskText}
                        </p>
                        <div className="mt-1.5 flex items-center gap-2 text-[11px] text-[#64748B]">
                          {rt.frequency && (
                            <span className="rounded-md bg-[#EFF6FF] px-2 py-0.5 font-semibold text-[#2563EB]">
                              {rt.frequency}
                            </span>
                          )}
                          <span>{formatDateCL(rt.createdAt)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end border-t border-slate-100 bg-[#F8FAFC] px-6 py-3.5">
              <button
                type="button"
                onClick={() => setSelectedParticipant(null)}
                className="rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
