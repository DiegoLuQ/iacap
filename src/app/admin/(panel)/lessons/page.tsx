"use client";

import {
  Check,
  ClipboardCopy,
  Code,
  Copy,
  Edit2,
  Eye,
  EyeOff,
  ImagePlus,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { TiptapEditor } from "@/components/editor/TiptapEditor";
import {
  ImageAspectSelector,
  type ImageAspectOption,
} from "@/components/ui/ImageAspectSelector";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { slugify } from "@/lib/utils";

interface TopicHierarchy {
  id: string;
  title: string;
  level: {
    id: string;
    title: string;
    course: { id: string; title: string };
  };
}

interface LessonItem {
  id: string;
  topicId: string;
  title: string;
  slug: string;
  summary: string;
  estimatedMinutes: number;
  position: number;
  status: "DRAFT" | "PUBLISHED";
  topic: TopicHierarchy;
  _count?: { resources: number };
}

const DEFAULT_TIPTAP_DOC: Record<string, unknown> = {
  type: "doc",
  content: [
    {
      type: "paragraph",
      content: [{ type: "text", text: "" }],
    },
  ],
};

export default function AdminLessonsPage() {
  const [lessons, setLessons] = useState<LessonItem[]>([]);
  const [topics, setTopics] = useState<TopicHierarchy[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [filterCourseId, setFilterCourseId] = useState("");
  const [filterLevelId, setFilterLevelId] = useState("");
  const [filterTopicId, setFilterTopicId] = useState("");

  // Editor modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [topicId, setTopicId] = useState("");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [summary, setSummary] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [coverAspect, setCoverAspect] = useState<ImageAspectOption>("16:9");
  const [targetAudience, setTargetAudience] = useState("");
  const [objectivesText, setObjectivesText] = useState("");
  const [activityTitle, setActivityTitle] = useState("");
  const [activityInstructions, setActivityInstructions] = useState("");
  const [activityTeacher, setActivityTeacher] = useState("");
  const [activityStaff, setActivityStaff] = useState("");
  const [toolsJson, setToolsJson] = useState("[]");
  const [miniQuizJson, setMiniQuizJson] = useState("[]");
  const [modalTab, setModalTab] = useState<"visual" | "fullJson">("visual");
  const [fullJsonText, setFullJsonText] = useState("");
  const [copiedLessonJson, setCopiedLessonJson] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [estimatedMinutes, setEstimatedMinutes] = useState(10);
  const [position, setPosition] = useState(1);
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED">("DRAFT");
  const [content, setContent] =
    useState<Record<string, unknown>>(DEFAULT_TIPTAP_DOC);
  const [saving, setSaving] = useState(false);

  const coursesList = useMemo(() => {
    const map = new Map<string, string>();
    topics.forEach((t) => map.set(t.level.course.id, t.level.course.title));
    return Array.from(map.entries()).map(([id, name]) => ({ id, title: name }));
  }, [topics]);

  const levelsList = useMemo(() => {
    const map = new Map<string, string>();
    topics
      .filter((t) => !filterCourseId || t.level.course.id === filterCourseId)
      .forEach((t) => map.set(t.level.id, t.level.title));
    return Array.from(map.entries()).map(([id, name]) => ({ id, title: name }));
  }, [topics, filterCourseId]);

  const filteredTopicsList = useMemo(() => {
    return topics.filter((t) => {
      if (filterCourseId && t.level.course.id !== filterCourseId) return false;
      if (filterLevelId && t.level.id !== filterLevelId) return false;
      return true;
    });
  }, [topics, filterCourseId, filterLevelId]);

  const loadData = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.set("q", search);
      if (filterCourseId) params.set("courseId", filterCourseId);
      if (filterLevelId) params.set("levelId", filterLevelId);
      if (filterTopicId) params.set("topicId", filterTopicId);

      const [lessonsRes, topicsRes] = await Promise.all([
        fetch(`/api/admin/lessons?${params.toString()}`),
        fetch("/api/admin/topics"),
      ]);
      const lessonsData = await lessonsRes.json();
      const topicsData = await topicsRes.json();
      if (!lessonsRes.ok) throw new Error(lessonsData.error);
      setLessons(lessonsData.lessons || []);
      setTopics(topicsData.topics || []);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al cargar lecciones."
      );
    } finally {
      setLoading(false);
    }
  }, [search, filterCourseId, filterLevelId, filterTopicId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  function openCreate() {
    setEditingId(null);
    setTopicId(filterTopicId || topics[0]?.id || "");
    setTitle("");
    setSlug("");
    setSlugTouched(false);
    setSummary("");
    setImageUrl("");
    setTargetAudience("AMBOS");
    setObjectivesText("");
    setActivityTitle("");
    setActivityInstructions("");
    setActivityTeacher("");
    setActivityStaff("");
    setToolsJson("[]");
    setMiniQuizJson("[]");
    setModalTab("visual");
    setEstimatedMinutes(10);
    setPosition(lessons.length + 1);
    setStatus("DRAFT");
    setContent(DEFAULT_TIPTAP_DOC);
    setEditorOpen(true);
  }

  async function openEdit(lessonId: string) {
    setError(null);
    try {
      const res = await fetch(`/api/admin/lessons/${lessonId}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      const l = data.lesson;
      setEditingId(l.id);
      setTopicId(l.topicId);
      setTitle(l.title);
      setSlug(l.slug);
      setSlugTouched(true);
      setSummary(l.summary);
      setImageUrl(l.imageUrl || "");
      setTargetAudience(l.targetAudience || "");
      setObjectivesText(
        Array.isArray(l.learningObjectives)
          ? l.learningObjectives.join("\n")
          : ""
      );
      const act = l.activity as {
        title?: string;
        instructions?: string;
        teacherExample?: string;
        staffExample?: string;
      } | null;
      setActivityTitle(act?.title || "");
      setActivityInstructions(act?.instructions || "");
      setActivityTeacher(act?.teacherExample || "");
      setActivityStaff(act?.staffExample || "");
      setToolsJson(JSON.stringify(l.tools || [], null, 2));
      setMiniQuizJson(JSON.stringify(l.miniQuiz || [], null, 2));
      setEstimatedMinutes(l.estimatedMinutes);
      setPosition(l.position);
      setStatus(l.status);
      setContent(l.content || DEFAULT_TIPTAP_DOC);
      setModalTab("visual");
      setEditorOpen(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo abrir la lección."
      );
    }
  }

  function buildPayloadFromVisual(targetStatus?: "DRAFT" | "PUBLISHED") {
    const learningObjectives = objectivesText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    const activity =
      activityTitle.trim() && activityInstructions.trim()
        ? {
            title: activityTitle.trim(),
            instructions: activityInstructions.trim(),
            teacherExample: activityTeacher.trim() || null,
            staffExample: activityStaff.trim() || null,
          }
        : null;

    let parsedTools = null;
    if (toolsJson.trim() && toolsJson.trim() !== "[]") {
      parsedTools = JSON.parse(toolsJson);
    }

    let parsedMiniQuiz = null;
    if (miniQuizJson.trim() && miniQuizJson.trim() !== "[]") {
      parsedMiniQuiz = JSON.parse(miniQuizJson);
    }

    return {
      topicId,
      title,
      slug,
      summary,
      imageUrl: imageUrl || null,
      targetAudience: targetAudience || null,
      learningObjectives:
        learningObjectives.length > 0 ? learningObjectives : null,
      content,
      activity,
      tools: parsedTools,
      miniQuiz: parsedMiniQuiz,
      estimatedMinutes: Number(estimatedMinutes),
      position: Number(position),
      status: targetStatus ?? status,
    };
  }

  async function handleCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("target", "lessonCover");
      fd.append("aspectRatio", coverAspect);
      if (imageUrl) fd.append("previousUrl", imageUrl);
      const res = await fetch("/api/admin/uploads/image", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo subir imagen.");
      setImageUrl(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al subir imagen.");
    } finally {
      setUploadingCover(false);
    }
  }

  async function handleRemoveLessonCover() {
    if (imageUrl) {
      await fetch("/api/admin/uploads/image", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: imageUrl }),
      });
      setImageUrl("");
    }
  }

  async function handleSave(targetStatus?: "DRAFT" | "PUBLISHED") {
    setSaving(true);
    setError(null);
    try {
      let payload: Record<string, unknown>;
      if (modalTab === "fullJson") {
        const parsed = JSON.parse(fullJsonText);
        payload = {
          ...parsed,
          topicId: parsed.topicId || topicId,
          status: targetStatus ?? parsed.status ?? status,
        };
      } else {
        payload = buildPayloadFromVisual(targetStatus);
      }

      const res = await fetch(
        editingId ? `/api/admin/lessons/${editingId}` : "/api/admin/lessons",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo guardar.");
      setEditorOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al guardar.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDuplicate(id: string) {
    const res = await fetch(`/api/admin/lessons/${id}/duplicate`, {
      method: "POST",
    });
    if (res.ok) await loadData();
  }

  async function togglePublish(l: LessonItem) {
    const nextStatus = l.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    const res = await fetch(`/api/admin/lessons/${l.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) await loadData();
  }

  async function handleDelete(l: LessonItem) {
    if (!window.confirm(`¿Eliminar la lección "${l.title}"?`)) return;
    const res = await fetch(`/api/admin/lessons/${l.id}`, {
      method: "DELETE",
    });
    if (res.ok) await loadData();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">Lecciones</h1>
          <p className="text-sm text-[#64748B]">
            Redacta, edita y publica unidades de aprendizaje con contenido
            enriquecido.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          disabled={topics.length === 0}
          className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#1D4ED8] disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Nueva lección
        </button>
      </div>

      {/* Filters */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar lección..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-[#2563EB] focus:outline-none"
          />
        </div>
        <select
          value={filterCourseId}
          onChange={(e) => {
            setFilterCourseId(e.target.value);
            setFilterLevelId("");
            setFilterTopicId("");
          }}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-[#2563EB] focus:outline-none"
        >
          <option value="">Todas las capacitaciones</option>
          {coursesList.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
        <select
          value={filterLevelId}
          onChange={(e) => {
            setFilterLevelId(e.target.value);
            setFilterTopicId("");
          }}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-[#2563EB] focus:outline-none"
        >
          <option value="">Todos los niveles</option>
          {levelsList.map((l) => (
            <option key={l.id} value={l.id}>
              {l.title}
            </option>
          ))}
        </select>
        <select
          value={filterTopicId}
          onChange={(e) => setFilterTopicId(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-[#2563EB] focus:outline-none"
        >
          <option value="">Todos los temas</option>
          {filteredTopicsList.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-semibold uppercase text-[#64748B]">
              <tr>
                <th className="px-5 py-3.5">Lección</th>
                <th className="px-5 py-3.5">Ruta</th>
                <th className="px-5 py-3.5">Duración</th>
                <th className="px-5 py-3.5">Recursos</th>
                <th className="px-5 py-3.5">Estado</th>
                <th className="px-5 py-3.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-[#64748B]">
                    Cargando lecciones...
                  </td>
                </tr>
              ) : lessons.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-[#64748B]">
                    No se encontraron lecciones.
                  </td>
                </tr>
              ) : (
                lessons.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-[#0F172A]">{l.title}</p>
                      <p className="line-clamp-1 text-xs text-[#64748B]">
                        {l.summary}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-xs text-[#64748B]">
                      <span className="font-medium text-[#0F172A]">
                        {l.topic.level.course.title}
                      </span>
                      <br />
                      {l.topic.level.title} → {l.topic.title}
                    </td>
                    <td className="px-5 py-4 text-[#0F172A]">
                      {l.estimatedMinutes} min
                    </td>
                    <td className="px-5 py-4 text-[#0F172A]">
                      {l._count?.resources ?? 0}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={l.status} />
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => togglePublish(l)}
                          title={
                            l.status === "PUBLISHED"
                              ? "Pasar a borrador"
                              : "Publicar"
                          }
                          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-[#2563EB]"
                        >
                          {l.status === "PUBLISHED" ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicate(l.id)}
                          title="Duplicar"
                          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-[#2563EB]"
                        >
                          <Copy className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(l.id)}
                          title="Editar"
                          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-[#2563EB]"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(l)}
                          title="Eliminar"
                          className="rounded-lg p-2 text-slate-600 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Full Editor Modal */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
              <div className="flex items-center gap-3">
                <h2 className="text-lg font-bold text-[#0F172A]">
                  {editingId ? "Editar lección" : "Nueva lección"}
                </h2>
                <div className="inline-flex rounded-xl bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => setModalTab("visual")}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold ${
                      modalTab === "visual"
                        ? "bg-white text-[#2563EB] shadow-sm"
                        : "text-[#64748B] hover:text-[#0F172A]"
                    }`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Editor Visual
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      try {
                        setFullJsonText(
                          JSON.stringify(buildPayloadFromVisual(), null, 2)
                        );
                      } catch {
                        // ignore parse errors when switching
                      }
                      setModalTab("fullJson");
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold ${
                      modalTab === "fullJson"
                        ? "bg-white text-[#2563EB] shadow-sm"
                        : "text-[#64748B] hover:text-[#0F172A]"
                    }`}
                  >
                    <Code className="h-3.5 w-3.5" />
                    JSON Completo
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {modalTab === "fullJson" ? (
              <div className="flex-1 space-y-3 overflow-y-auto p-6">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-[#64748B]">
                    Aquí ves y editas el JSON completo de la lección (objetivos,
                    actividad, herramientas, miniQuiz y contenido).
                  </p>
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(fullJsonText);
                      setCopiedLessonJson(true);
                      setTimeout(() => setCopiedLessonJson(false), 2500);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] ring-1 ring-slate-200 hover:bg-slate-50"
                  >
                    {copiedLessonJson ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ¡Copiado!
                      </>
                    ) : (
                      <>
                        <ClipboardCopy className="h-3.5 w-3.5 text-[#2563EB]" />
                        Copiar JSON
                      </>
                    )}
                  </button>
                </div>
                <textarea
                  rows={22}
                  value={fullJsonText}
                  onChange={(e) => setFullJsonText(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
              </div>
            ) : (
            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                    Tema asociado
                  </label>
                  <select
                    value={topicId}
                    onChange={(e) => setTopicId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                  >
                    {topics.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.level.course.title} → {t.level.title} → {t.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                      Tiempo (min)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={300}
                      value={estimatedMinutes}
                      onChange={(e) =>
                        setEstimatedMinutes(Number(e.target.value))
                      }
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                      Posición
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={position}
                      onChange={(e) => setPosition(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                    Título de la lección
                  </label>
                  <input
                    type="text"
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
                  Resumen breve
                </label>
                <textarea
                  rows={2}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                  Imagen destacada de la lección (opcional, se optimiza a WebP)
                </label>
                <div className="mb-2">
                  <ImageAspectSelector
                    value={coverAspect}
                    onChange={setCoverAspect}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-100">
                    <ImagePlus className="h-4 w-4 text-[#2563EB]" />
                    {uploadingCover
                      ? "Optimizando..."
                      : imageUrl
                      ? "Reemplazar imagen"
                      : "Subir imagen"}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={handleCoverUpload}
                    />
                  </label>
                  <input
                    type="text"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="o pega una URL de imagen (https://...)"
                    className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-xs focus:border-[#2563EB] focus:outline-none"
                  />
                  {imageUrl && (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={imageUrl}
                        alt="Vista previa"
                        className="h-10 w-16 rounded-lg border border-slate-200 object-cover"
                      />
                      <button
                        type="button"
                        onClick={handleRemoveLessonCover}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Eliminar
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#0F172A]">
                  Contenido enriquecido
                </label>
                <TiptapEditor
                  key={editingId ?? "new"}
                  value={content}
                  onChange={setContent}
                />
              </div>

              {/* Audience & Learning Objectives */}
              <div className="grid gap-4 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                    Público objetivo
                  </label>
                  <select
                    value={targetAudience}
                    onChange={(e) => setTargetAudience(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                  >
                    <option value="">No especificado</option>
                    <option value="AMBOS">
                      Docentes y personal administrativo (AMBOS)
                    </option>
                    <option value="DOCENTES">Solo Docentes</option>
                    <option value="ADMINISTRATIVOS">
                      Solo Personal administrativo
                    </option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                    Objetivos de aprendizaje (uno por línea)
                  </label>
                  <textarea
                    rows={3}
                    value={objectivesText}
                    onChange={(e) => setObjectivesText(e.target.value)}
                    placeholder="Identificar tareas que pueden automatizarse..."
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
              </div>

              {/* Activity */}
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4">
                <p className="text-sm font-bold text-[#0F172A]">
                  Actividad práctica (opcional)
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    placeholder="Título (ej. Ponlo en práctica)"
                    value={activityTitle}
                    onChange={(e) => setActivityTitle(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Instrucciones..."
                    value={activityInstructions}
                    onChange={(e) => setActivityInstructions(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Ejemplo para Docentes..."
                    value={activityTeacher}
                    onChange={(e) => setActivityTeacher(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Ejemplo para Personal y Administración..."
                    value={activityStaff}
                    onChange={(e) => setActivityStaff(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
              </div>

              {/* Tools & MiniQuiz JSON */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-[#64748B]">
                    Herramientas recomendadas (JSON)
                  </label>
                  <textarea
                    rows={6}
                    value={toolsJson}
                    onChange={(e) => setToolsJson(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs focus:border-[#2563EB] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-[#64748B]">
                    Mini evaluación (JSON)
                  </label>
                  <textarea
                    rows={6}
                    value={miniQuizJson}
                    onChange={(e) => setMiniQuizJson(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs focus:border-[#2563EB] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-[#F8FAFC] px-6 py-4">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200/60"
              >
                Cancelar
              </button>
              <div className="flex gap-3">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSave("DRAFT")}
                  className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] ring-1 ring-slate-200 hover:bg-slate-50 disabled:opacity-60"
                >
                  Guardar borrador
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSave("PUBLISHED")}
                  className="rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
                >
                  {saving ? "Guardando..." : "Publicar lección"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
