"use client";

import {
  BarChart3,
  Check,
  ClipboardCheck,
  ClipboardCopy,
  Edit2,
  Eye,
  EyeOff,
  FileJson,
  HelpCircle,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDateCL, slugify } from "@/lib/utils";

type EvalLevel = "BASICO" | "NORMAL" | "AVANZADO";

const LEVEL_LABELS: Record<EvalLevel, string> = {
  BASICO: "Básico",
  NORMAL: "Normal",
  AVANZADO: "Avanzado",
};

const EVALUATION_JSON_TEMPLATE = {
  _instrucciones:
    "Plantilla AiCap para Evaluación. level puede ser BASICO, NORMAL o AVANZADO. Cada pregunta debe tener entre 3 y 5 alternativas, exactamente 1 con isCorrect: true, y cada incorrecta debe incluir explanation.",
  title: "Evaluación Diagnóstica IA",
  slug: "evaluacion-diagnostica-ia",
  description:
    "Evalúa tus conocimientos fundamentales sobre Inteligencia Artificial aplicada.",
  level: "BASICO",
  status: "PUBLISHED",
  questions: [
    {
      prompt: "¿Cuál es el objetivo principal de redactar un buen prompt?",
      options: [
        {
          text: "Dar instrucciones claras con rol, contexto y formato a la IA",
          isCorrect: true,
        },
        {
          text: "Escribir el texto más largo posible sin estructura",
          isCorrect: false,
          explanation:
            "Un prompt efectivo no depende de la longitud, sino de la claridad y estructura.",
        },
        {
          text: "Usar únicamente comandos en lenguaje de programación",
          isCorrect: false,
          explanation:
            "Los asistentes de IA generativa se utilizan con lenguaje natural en español.",
        },
      ],
    },
  ],
};

interface CourseOption {
  id: string;
  title: string;
}

interface QuestionOptionForm {
  text: string;
  isCorrect: boolean;
  explanation: string;
}

interface QuestionForm {
  prompt: string;
  options: QuestionOptionForm[];
}

interface EvaluationItem {
  id: string;
  title: string;
  slug: string;
  description: string;
  level: EvalLevel;
  courseId: string | null;
  status: "DRAFT" | "PUBLISHED";
  course: CourseOption | null;
  _count: { questions: number; attempts: number };
}

interface AttemptItem {
  id: string;
  rut: string;
  fullName: string;
  score: number;
  totalQuestions: number;
  createdAt: string;
}

function createEmptyQuestion(): QuestionForm {
  return {
    prompt: "",
    options: [
      { text: "", isCorrect: true, explanation: "" },
      { text: "", isCorrect: false, explanation: "" },
      { text: "", isCorrect: false, explanation: "" },
    ],
  };
}

export default function AdminEvaluationsPage() {
  const [evaluations, setEvaluations] = useState<EvaluationItem[]>([]);
  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [levelFilter, setLevelFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create/Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [description, setDescription] = useState("");
  const [level, setLevel] = useState<EvalLevel>("BASICO");
  const [courseId, setCourseId] = useState("");
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED">("DRAFT");
  const [questions, setQuestions] = useState<QuestionForm[]>([
    createEmptyQuestion(),
  ]);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Attempts modal
  const [attemptsEvalTitle, setAttemptsEvalTitle] = useState<string | null>(
    null
  );
  const [attempts, setAttempts] = useState<AttemptItem[]>([]);
  const [loadingAttempts, setLoadingAttempts] = useState(false);

  // JSON copy & import state
  const [copiedTemplate, setCopiedTemplate] = useState(false);
  const [copiedEvalId, setCopiedEvalId] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [importJsonText, setImportJsonText] = useState("");
  const [importError, setImportError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [evalRes, coursesRes] = await Promise.all([
        fetch(
          `/api/admin/evaluations${
            levelFilter ? `?level=${levelFilter}` : ""
          }`
        ),
        fetch("/api/admin/courses?limit=50"),
      ]);
      const evalData = await evalRes.json();
      const coursesData = await coursesRes.json();
      if (!evalRes.ok) throw new Error(evalData.error);
      setEvaluations(evalData.evaluations || []);
      setCourses(coursesData.courses || []);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al cargar evaluaciones."
      );
    } finally {
      setLoading(false);
    }
  }, [levelFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  function openCreate() {
    setEditingId(null);
    setTitle("");
    setSlug("");
    setSlugTouched(false);
    setDescription("");
    setLevel("BASICO");
    setCourseId("");
    setStatus("DRAFT");
    setQuestions([createEmptyQuestion()]);
    setFormError(null);
    setModalOpen(true);
  }

  async function openEdit(id: string) {
    setFormError(null);
    try {
      const res = await fetch(`/api/admin/evaluations/${id}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      const ev = data.evaluation;
      setEditingId(ev.id);
      setTitle(ev.title);
      setSlug(ev.slug);
      setSlugTouched(true);
      setDescription(ev.description);
      setLevel(ev.level);
      setCourseId(ev.courseId || "");
      setStatus(ev.status);
      setQuestions(
        ev.questions.map(
          (q: {
            prompt: string;
            options: {
              text: string;
              isCorrect: boolean;
              explanation: string | null;
            }[];
          }) => ({
            prompt: q.prompt,
            options: q.options.map((o) => ({
              text: o.text,
              isCorrect: o.isCorrect,
              explanation: o.explanation || "",
            })),
          })
        )
      );
      setModalOpen(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cargar.");
    }
  }

  async function openAttempts(ev: EvaluationItem) {
    setAttemptsEvalTitle(ev.title);
    setLoadingAttempts(true);
    try {
      const res = await fetch(`/api/admin/evaluations/${ev.id}/attempts`);
      const data = await res.json();
      setAttempts(data.attempts || []);
    } finally {
      setLoadingAttempts(false);
    }
  }

  function addQuestion() {
    setQuestions((prev) => [...prev, createEmptyQuestion()]);
  }

  function removeQuestion(qIdx: number) {
    setQuestions((prev) => prev.filter((_, i) => i !== qIdx));
  }

  function addOption(qIdx: number) {
    setQuestions((prev) =>
      prev.map((q, i) =>
        i === qIdx && q.options.length < 5
          ? {
              ...q,
              options: [
                ...q.options,
                { text: "", isCorrect: false, explanation: "" },
              ],
            }
          : q
      )
    );
  }

  function removeOption(qIdx: number, oIdx: number) {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx || q.options.length <= 3) return q;
        const nextOptions = q.options.filter((_, j) => j !== oIdx);
        if (!nextOptions.some((o) => o.isCorrect) && nextOptions[0]) {
          nextOptions[0] = { ...nextOptions[0], isCorrect: true };
        }
        return { ...q, options: nextOptions };
      })
    );
  }

  function setCorrectOption(qIdx: number, oIdx: number) {
    setQuestions((prev) =>
      prev.map((q, i) =>
        i === qIdx
          ? {
              ...q,
              options: q.options.map((o, j) => ({
                ...o,
                isCorrect: j === oIdx,
              })),
            }
          : q
      )
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        title,
        slug,
        description,
        level,
        courseId: courseId || null,
        status,
        questions,
      };
      const res = await fetch(
        editingId
          ? `/api/admin/evaluations/${editingId}`
          : "/api/admin/evaluations",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "No se pudo guardar la evaluación.");
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Error al guardar.");
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(ev: EvaluationItem) {
    const nextStatus = ev.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    const res = await fetch(`/api/admin/evaluations/${ev.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) await loadData();
  }

  async function handleDelete(ev: EvaluationItem) {
    if (!window.confirm(`¿Eliminar la evaluación "${ev.title}"?`)) return;
    const res = await fetch(`/api/admin/evaluations/${ev.id}`, {
      method: "DELETE",
    });
    if (res.ok) await loadData();
  }

  async function handleCopyTemplate() {
    const formatted = JSON.stringify(EVALUATION_JSON_TEMPLATE, null, 2);
    try {
      await navigator.clipboard.writeText(formatted);
      setCopiedTemplate(true);
      setTimeout(() => setCopiedTemplate(false), 3000);
    } catch {
      setImportJsonText(formatted);
      setImportError(null);
      setImportOpen(true);
    }
  }

  async function handleCopyEvalJson(ev: EvaluationItem) {
    setError(null);
    try {
      const res = await fetch(`/api/admin/evaluations/${ev.id}/export`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo exportar.");
      const formatted = JSON.stringify(data, null, 2);
      try {
        await navigator.clipboard.writeText(formatted);
        setCopiedEvalId(ev.id);
        setSuccessMsg(
          `JSON de la evaluación "${ev.title}" copiado al portapapeles.`
        );
        setTimeout(() => setCopiedEvalId(null), 3000);
      } catch {
        setImportJsonText(formatted);
        setImportError(null);
        setImportOpen(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al copiar JSON.");
    }
  }

  async function handleImportJson(e: React.FormEvent) {
    e.preventDefault();
    setImportError(null);
    setSuccessMsg(null);

    let parsedJson: Record<string, unknown>;
    try {
      parsedJson = JSON.parse(importJsonText);
    } catch {
      setImportError(
        "El texto pegado no es un JSON válido. Revisa llaves, comas o comillas."
      );
      return;
    }

    setImporting(true);
    try {
      const res = await fetch("/api/admin/evaluations/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsedJson),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "No se pudo importar la evaluación.");
      }

      setImportOpen(false);
      setSuccessMsg(
        data.mode === "updated"
          ? `Evaluación "${data.evaluation.title}" actualizada (${data.questionsCount} preguntas).`
          : `Evaluación "${data.evaluation.title}" creada (${data.questionsCount} preguntas).`
      );
      await loadData();
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : "Error al importar el JSON."
      );
    } finally {
      setImporting(false);
    }
  }

  const filteredEvaluations = evaluations.filter((ev) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      ev.title.toLowerCase().includes(q) ||
      ev.description.toLowerCase().includes(q)
    );
  });

  const totalPublished = evaluations.filter(
    (e) => e.status === "PUBLISHED"
  ).length;
  const totalQuestions = evaluations.reduce(
    (acc, e) => acc + e._count.questions,
    0
  );
  const totalAttempts = evaluations.reduce(
    (acc, e) => acc + e._count.attempts,
    0
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            Evaluaciones
          </h1>
          <p className="mt-0.5 text-sm text-[#64748B]">
            Pruebas por nivel (Básico, Normal, Avanzado) con 3 a 5 alternativas
            y aclaraciones.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleCopyTemplate}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-white px-3.5 py-2.5 text-sm font-semibold text-[#0F172A] shadow-sm ring-1 ring-slate-200 transition-colors hover:bg-slate-50"
          >
            {copiedTemplate ? (
              <>
                <Check className="h-4 w-4 text-emerald-600" />
                ¡Plantilla copiada!
              </>
            ) : (
              <>
                <ClipboardCopy className="h-4 w-4 text-[#2563EB]" />
                Copiar plantilla JSON
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setImportJsonText("");
              setImportError(null);
              setImportOpen(true);
            }}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-[#EFF6FF] px-3.5 py-2.5 text-sm font-semibold text-[#2563EB] ring-1 ring-[#BAE6FD] transition-colors hover:bg-[#BAE6FD]/40"
          >
            <FileJson className="h-4 w-4" />
            Pegar JSON
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#1D4ED8]"
          >
            <Plus className="h-4 w-4" />
            Nueva evaluación
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#64748B]">
              Total evaluaciones
            </span>
            <ClipboardCheck className="h-4 w-4 text-[#2563EB]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#0F172A]">
            {evaluations.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#64748B]">
              Publicadas
            </span>
            <Eye className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#0F172A]">
            {totalPublished}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#64748B]">
              Preguntas creadas
            </span>
            <HelpCircle className="h-4 w-4 text-[#38BDF8]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#0F172A]">
            {totalQuestions}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#64748B]">
              Evaluaciones rendidas
            </span>
            <Users className="h-4 w-4 text-[#2563EB]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#0F172A]">
            {totalAttempts}
          </p>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex flex-wrap gap-1.5 rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-200">
          {[
            { value: "", label: "Todos" },
            { value: "BASICO", label: "Básico" },
            { value: "NORMAL", label: "Normal" },
            { value: "AVANZADO", label: "Avanzado" },
          ].map((tab) => (
            <button
              key={tab.value || "all"}
              type="button"
              onClick={() => setLevelFilter(tab.value)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                levelFilter === tab.value
                  ? "bg-[#2563EB] text-white"
                  : "text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar evaluación..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-4 text-sm focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#BAE6FD]"
          />
        </div>
      </div>

      {successMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {successMsg}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-[#64748B] shadow-sm">
          Cargando evaluaciones...
        </div>
      ) : filteredEvaluations.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#2563EB]">
            <ClipboardCheck className="h-6 w-6" />
          </div>
          <h2 className="text-base font-bold text-[#0F172A]">
            {evaluations.length === 0
              ? "Aún no hay evaluaciones creadas"
              : "No hay evaluaciones que coincidan con tu búsqueda"}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-[#64748B]">
            Crea una evaluación desde cero o pega una plantilla JSON generada
            con tus preguntas y aclaraciones.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
            >
              <Plus className="h-4 w-4" />
              Nueva evaluación
            </button>
            <button
              type="button"
              onClick={() => {
                setImportJsonText("");
                setImportError(null);
                setImportOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#EFF6FF] px-4 py-2.5 text-sm font-semibold text-[#2563EB] ring-1 ring-[#BAE6FD] hover:bg-[#BAE6FD]/40"
            >
              <FileJson className="h-4 w-4" />
              Pegar JSON
            </button>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-semibold uppercase text-[#64748B]">
                <tr>
                  <th className="px-5 py-3.5">Evaluación</th>
                  <th className="px-5 py-3.5">Nivel</th>
                  <th className="px-5 py-3.5">Preguntas</th>
                  <th className="px-5 py-3.5">Rendidas</th>
                  <th className="px-5 py-3.5">Estado</th>
                  <th className="px-5 py-3.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredEvaluations.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-[#0F172A]">{ev.title}</p>
                      <p className="line-clamp-1 text-xs text-[#64748B]">
                        {ev.description}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          ev.level === "BASICO"
                            ? "bg-[#EFF6FF] text-[#2563EB]"
                            : ev.level === "NORMAL"
                            ? "bg-sky-50 text-sky-700"
                            : "bg-slate-900 text-white"
                        }`}
                      >
                        {LEVEL_LABELS[ev.level]}
                      </span>
                    </td>
                    <td className="px-5 py-4 font-medium text-[#0F172A]">
                      {ev._count.questions}
                    </td>
                    <td className="px-5 py-4 font-medium text-[#0F172A]">
                      {ev._count.attempts}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={ev.status} />
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => handleCopyEvalJson(ev)}
                          title="Copiar JSON de esta evaluación"
                          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-[#2563EB]"
                        >
                          {copiedEvalId === ev.id ? (
                            <Check className="h-4 w-4 text-emerald-600" />
                          ) : (
                            <ClipboardCopy className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => openAttempts(ev)}
                          title="Ver resultados (RUT y puntajes)"
                          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-[#2563EB]"
                        >
                          <BarChart3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => togglePublish(ev)}
                          title={
                            ev.status === "PUBLISHED"
                              ? "Despublicar"
                              : "Publicar"
                          }
                          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-[#2563EB]"
                        >
                          {ev.status === "PUBLISHED" ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(ev.id)}
                          title="Editar"
                          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-[#2563EB]"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(ev)}
                          title="Eliminar"
                          className="rounded-lg p-2 text-slate-600 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create/Edit Evaluation Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="text-lg font-bold text-[#0F172A]">
                {editingId ? "Editar evaluación" : "Nueva evaluación"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex flex-1 flex-col overflow-hidden"
            >
              <div className="flex-1 space-y-5 overflow-y-auto p-6">
                {formError && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {formError}
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                      Título
                    </label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => {
                        setTitle(e.target.value);
                        if (!slugTouched) setSlug(slugify(e.target.value));
                      }}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                      Slug
                    </label>
                    <input
                      type="text"
                      required
                      value={slug}
                      onChange={(e) => {
                        setSlugTouched(true);
                        setSlug(slugify(e.target.value));
                      }}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 font-mono text-sm focus:border-[#2563EB] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                    Descripción
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                      Nivel
                    </label>
                    <select
                      value={level}
                      onChange={(e) => setLevel(e.target.value as EvalLevel)}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                    >
                      <option value="BASICO">Básico</option>
                      <option value="NORMAL">Normal</option>
                      <option value="AVANZADO">Avanzado</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                      Capacitación (opcional)
                    </label>
                    <select
                      value={courseId}
                      onChange={(e) => setCourseId(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                    >
                      <option value="">General</option>
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                      Estado
                    </label>
                    <select
                      value={status}
                      onChange={(e) =>
                        setStatus(e.target.value as "DRAFT" | "PUBLISHED")
                      }
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                    >
                      <option value="DRAFT">Borrador</option>
                      <option value="PUBLISHED">Publicado</option>
                    </select>
                  </div>
                </div>

                {/* Questions Builder */}
                <div className="space-y-4 border-t border-slate-200 pt-5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-[#0F172A]">
                      Preguntas ({questions.length}) — 1 punto por acierto
                    </h3>
                    <button
                      type="button"
                      onClick={addQuestion}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#EFF6FF] px-3 py-1.5 text-xs font-semibold text-[#2563EB] hover:bg-[#BAE6FD]/40"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Agregar pregunta
                    </button>
                  </div>

                  {questions.map((q, qIdx) => (
                    <div
                      key={qIdx}
                      className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <label className="mb-1 block text-xs font-bold uppercase text-[#64748B]">
                            Pregunta {qIdx + 1}
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="Escribe el enunciado de la pregunta..."
                            value={q.prompt}
                            onChange={(e) =>
                              setQuestions((prev) =>
                                prev.map((item, idx) =>
                                  idx === qIdx
                                    ? { ...item, prompt: e.target.value }
                                    : item
                                )
                              )
                            }
                            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                          />
                        </div>
                        {questions.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeQuestion(qIdx)}
                            className="mt-5 rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            title="Eliminar pregunta"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-[#0F172A]">
                            Alternativas (3 a 5) — Marca la correcta y escribe
                            aclaración en las incorrectas
                          </span>
                          {q.options.length < 5 && (
                            <button
                              type="button"
                              onClick={() => addOption(qIdx)}
                              className="text-xs font-semibold text-[#2563EB] hover:underline"
                            >
                              + Alternativa
                            </button>
                          )}
                        </div>

                        {q.options.map((opt, oIdx) => (
                          <div
                            key={oIdx}
                            className={`rounded-xl border p-3 ${
                              opt.isCorrect
                                ? "border-emerald-300 bg-emerald-50/50"
                                : "border-slate-200 bg-white"
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              <input
                                type="radio"
                                name={`correct-${qIdx}`}
                                checked={opt.isCorrect}
                                onChange={() => setCorrectOption(qIdx, oIdx)}
                                title="Marcar como respuesta correcta"
                                className="h-4 w-4 text-[#2563EB]"
                              />
                              <input
                                type="text"
                                required
                                placeholder={`Alternativa ${oIdx + 1}`}
                                value={opt.text}
                                onChange={(e) =>
                                  setQuestions((prev) =>
                                    prev.map((item, idx) =>
                                      idx === qIdx
                                        ? {
                                            ...item,
                                            options: item.options.map((o, j) =>
                                              j === oIdx
                                                ? { ...o, text: e.target.value }
                                                : o
                                            ),
                                          }
                                        : item
                                    )
                                  )
                                }
                                className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm focus:border-[#2563EB] focus:outline-none"
                              />
                              {q.options.length > 3 && (
                                <button
                                  type="button"
                                  onClick={() => removeOption(qIdx, oIdx)}
                                  className="rounded p-1 text-slate-400 hover:text-red-600"
                                >
                                  <X className="h-4 w-4" />
                                </button>
                              )}
                            </div>

                            {!opt.isCorrect && (
                              <div className="mt-2 pl-6">
                                <input
                                  type="text"
                                  required
                                  placeholder="Aclaración si el usuario elige esta alternativa incorrecta..."
                                  value={opt.explanation}
                                  onChange={(e) =>
                                    setQuestions((prev) =>
                                      prev.map((item, idx) =>
                                        idx === qIdx
                                          ? {
                                              ...item,
                                              options: item.options.map((o, j) =>
                                                j === oIdx
                                                  ? {
                                                      ...o,
                                                      explanation:
                                                        e.target.value,
                                                    }
                                                  : o
                                              ),
                                            }
                                          : item
                                      )
                                    )
                                  }
                                  className="w-full rounded-lg border border-amber-200 bg-amber-50/40 px-3 py-1.5 text-xs text-[#0F172A] placeholder:text-amber-700/60 focus:border-[#2563EB] focus:outline-none"
                                />
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-200 bg-[#F8FAFC] px-6 py-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200/60"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#2563EB] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
                >
                  {saving ? "Guardando..." : "Guardar evaluación"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Attempts Modal */}
      {attemptsEvalTitle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-[#0F172A]">
                  Resultados: {attemptsEvalTitle}
                </h2>
                <p className="text-xs text-[#64748B]">
                  Registro de participantes (RUT, nombre y puntaje obtenido).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAttemptsEvalTitle(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              {loadingAttempts ? (
                <p className="text-sm text-[#64748B]">Cargando resultados...</p>
              ) : attempts.length === 0 ? (
                <p className="text-sm text-[#64748B]">
                  Aún nadie ha rendido esta evaluación.
                </p>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 text-xs uppercase text-[#64748B]">
                    <tr>
                      <th className="py-2">RUT</th>
                      <th className="py-2">Nombre</th>
                      <th className="py-2">Puntaje</th>
                      <th className="py-2">Fecha</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {attempts.map((a) => (
                      <tr key={a.id}>
                        <td className="py-2.5 font-mono text-xs text-[#0F172A]">
                          {a.rut}
                        </td>
                        <td className="py-2.5 font-medium text-[#0F172A]">
                          {a.fullName}
                        </td>
                        <td className="py-2.5 font-bold text-[#2563EB]">
                          {a.score} / {a.totalQuestions} pts
                        </td>
                        <td className="py-2.5 text-xs text-[#64748B]">
                          {formatDateCL(a.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Paste / Import JSON Modal */}
      {importOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-[#0F172A]">
                  Importar o Actualizar Evaluación desde JSON
                </h2>
                <p className="text-xs text-[#64748B]">
                  Si el JSON incluye <code>evaluationId</code>, actualizará esa
                  evaluación; si no, creará una nueva.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleImportJson}
              className="flex flex-1 flex-col gap-4 overflow-y-auto p-6"
            >
              {importError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                  {importError}
                </div>
              )}

              <div className="flex-1">
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-sm font-medium text-[#0F172A]">
                    Contenido JSON (pegar aquí)
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setImportJsonText(
                        JSON.stringify(EVALUATION_JSON_TEMPLATE, null, 2)
                      )
                    }
                    className="text-xs font-semibold text-[#2563EB] hover:underline"
                  >
                    Cargar ejemplo base
                  </button>
                </div>
                <textarea
                  rows={15}
                  required
                  value={importJsonText}
                  onChange={(e) => setImportJsonText(e.target.value)}
                  placeholder='{ "title": "...", "level": "BASICO", "questions": [...] }'
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 font-mono text-xs text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setImportOpen(false)}
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={importing || !importJsonText.trim()}
                  className="rounded-xl bg-[#2563EB] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
                >
                  {importing ? "Importando..." : "Importar evaluación"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
