"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  ClipboardCopy,
  Edit2,
  Eye,
  EyeOff,
  FileJson,
  ImagePlus,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  normalizeGuideImages,
  type GuideImageItem,
} from "@/components/public/ResourceUsageButton";
import {
  ImageAspectSelector,
  type ImageAspectOption,
} from "@/components/ui/ImageAspectSelector";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { slugify } from "@/lib/utils";

interface LevelOption {
  id: string;
  title: string;
  course: { id: string; title: string };
}

interface TopicItem {
  id: string;
  levelId: string;
  title: string;
  slug: string;
  description: string;
  coverImage: string | null;
  gallery: GuideImageItem[] | string[] | null;
  position: number;
  status: "DRAFT" | "PUBLISHED";
  level: LevelOption;
  _count?: { lessons: number };
}

const TOPIC_JSON_TEMPLATE = {
  _instrucciones:
    "Plantilla AiCap para crear un Tema con sus Lecciones. Mantén content en formato Tiptap JSON. Para enlaces con palabra clave o URL en negrita, usa marks: [{ type: 'bold' }, { type: 'link', attrs: { href: 'https://...' } }].",
  title: "Ejemplo: Herramientas de IA para el Aula",
  slug: "herramientas-de-ia-para-el-aula",
  description:
    "Aprende a usar plataformas gratuitas de Inteligencia Artificial con enlaces oficiales y ejemplos prácticos.",
  coverImage: "",
  gallery: [],
  status: "PUBLISHED",
  position: 1,
  lessons: [
    {
      title: "Primeros pasos y enlaces recomendados",
      slug: "primeros-pasos-y-enlaces-recomendados",
      summary:
        "Conoce los sitios oficiales para comenzar a practicar y cómo acceder a guías de apoyo.",
      imageUrl: "",
      targetAudience: "AMBOS",
      learningObjectives: [
        "Comprender cómo utilizar ChatGPT, Claude y Gemini.",
        "Aplicarlo a una tarea concreta de tu trabajo diario.",
      ],
      estimatedMinutes: 10,
      position: 1,
      status: "PUBLISHED",
      activity: {
        title: "Ponlo en práctica",
        instructions:
          "Utiliza uno de los asistentes de IA recomendados para resolver una tarea real de tu trabajo.",
        teacherExample: "Crea una actividad de aprendizaje para tu asignatura.",
        staffExample: "Redacta un comunicado institucional claro y cordial.",
      },
      tools: [
        {
          name: "ChatGPT",
          url: "https://chatgpt.com",
          description:
            "Úsalo para redactar borradores de planificaciones, guías de estudio y lluvias de ideas.",
        },
        {
          name: "Claude",
          url: "https://claude.ai",
          description:
            "Ideal para analizar documentos extensos en PDF y redactar textos institucionales en español natural.",
        },
        {
          name: "Gemini",
          url: "https://gemini.google.com",
          description:
            "Aprovéchalo para búsquedas rápidas, tablas comparativas y trabajo integrado con Google Workspace.",
        },
      ],
      miniQuiz: [
        {
          prompt: "¿Cuál de estas herramientas destaca especialmente para trabajar con documentos PDF extensos?",
          options: [
            {
              text: "Claude",
              isCorrect: true,
            },
            {
              text: "Paint",
              isCorrect: false,
              explanation: "Paint es un editor básico de imágenes, no un asistente de IA.",
            },
            {
              text: "Excel",
              isCorrect: false,
              explanation: "Excel es una hoja de cálculo, no un asistente conversacional de IA.",
            },
          ],
        },
        {
          prompt: "¿Qué debes hacer siempre con una respuesta generada por IA antes de enviarla a apoderados?",
          options: [
            {
              text: "Revisarla y validarla con criterio profesional",
              isCorrect: true,
            },
            {
              text: "Publicarla sin leerla porque nunca se equivoca",
              isCorrect: false,
              explanation: "La IA puede cometer errores o inventar datos; siempre requiere revisión humana.",
            },
            {
              text: "Ingresar datos confidenciales completos de estudiantes",
              isCorrect: false,
              explanation: "Nunca se deben compartir datos personales sensibles de estudiantes en herramientas externas.",
            },
          ],
        },
        {
          prompt: "¿Qué plataforma pertenece a Google y se integra bien con Google Workspace?",
          options: [
            {
              text: "Gemini",
              isCorrect: true,
            },
            {
              text: "Photoshop",
              isCorrect: false,
              explanation: "Photoshop es de Adobe y está orientado a edición gráfica.",
            },
            {
              text: "Linux",
              isCorrect: false,
              explanation: "Linux es un sistema operativo, no un asistente de IA.",
            },
          ],
        },
      ],
      content: {
        type: "doc",
        content: [
          {
            type: "heading",
            attrs: { level: 2 },
            content: [{ type: "text", text: "¿Dónde encontrar estas herramientas?" }],
          },
          {
            type: "paragraph",
            content: [
              {
                type: "text",
                text: "Puedes ingresar directamente al portal oficial de ",
              },
              {
                type: "text",
                text: "Google Gemini (https://gemini.google.com)",
                marks: [
                  { type: "bold" },
                  { type: "link", attrs: { href: "https://gemini.google.com" } },
                ],
              },
              {
                type: "text",
                text: " o revisar las orientaciones en ",
              },
              {
                type: "text",
                text: "Currículum Nacional",
                marks: [
                  { type: "bold" },
                  {
                    type: "link",
                    attrs: { href: "https://www.curriculumnacional.cl" },
                  },
                ],
              },
              {
                type: "text",
                text: " para planificar tus clases.",
              },
            ],
          },
          {
            type: "bulletList",
            content: [
              {
                type: "listItem",
                content: [
                  {
                    type: "paragraph",
                    content: [
                      { type: "text", text: "Explora el asistente oficial: " },
                      {
                        type: "text",
                        text: "ChatGPT (https://chatgpt.com)",
                        marks: [
                          { type: "bold" },
                          {
                            type: "link",
                            attrs: { href: "https://chatgpt.com" },
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
              {
                type: "listItem",
                content: [
                  {
                    type: "paragraph",
                    content: [
                      { type: "text", text: "Alternativa para documentos largos: " },
                      {
                        type: "text",
                        text: "Claude (https://claude.ai)",
                        marks: [
                          { type: "bold" },
                          {
                            type: "link",
                            attrs: { href: "https://claude.ai" },
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
          },
          {
            type: "aicapCallout",
            content: [
              {
                type: "paragraph",
                content: [
                  {
                    type: "text",
                    text: "Consejo: Guarda los enlaces anteriores en los marcadores de tu navegador institucional.",
                  },
                ],
              },
            ],
          },
        ],
      },
    },
  ],
};

export default function AdminTopicsPage() {
  const [topics, setTopics] = useState<TopicItem[]>([]);
  const [levels, setLevels] = useState<LevelOption[]>([]);
  const [filterLevelId, setFilterLevelId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Create/Edit topic modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TopicItem | null>(null);
  const [levelId, setLevelId] = useState("");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [description, setDescription] = useState("");
  const [coverImage, setCoverImage] = useState("");
  const [coverAspect, setCoverAspect] = useState<ImageAspectOption>("original");
  const [uploadingCover, setUploadingCover] = useState(false);
  const [gallery, setGallery] = useState<GuideImageItem[]>([]);
  const [galleryUrlInput, setGalleryUrlInput] = useState("");
  const [galleryAspect, setGalleryAspect] =
    useState<ImageAspectOption>("original");
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED">("DRAFT");
  const [position, setPosition] = useState(1);
  const [saving, setSaving] = useState(false);

  // JSON copy & import state
  const [copiedTemplate, setCopiedTemplate] = useState(false);
  const [copiedTopicId, setCopiedTopicId] = useState<string | null>(null);
  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [templateLevelId, setTemplateLevelId] = useState("");
  const [importOpen, setImportOpen] = useState(false);
  const [importLevelId, setImportLevelId] = useState("");
  const [importJsonText, setImportJsonText] = useState("");
  const [importError, setImportError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  // Bulk selection state
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [topicsRes, levelsRes] = await Promise.all([
        fetch(
          `/api/admin/topics${filterLevelId ? `?levelId=${filterLevelId}` : ""}`
        ),
        fetch("/api/admin/levels"),
      ]);
      const topicsData = await topicsRes.json();
      const levelsData = await levelsRes.json();
      if (!topicsRes.ok) throw new Error(topicsData.error);
      setTopics(topicsData.topics || []);
      setLevels(levelsData.levels || []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cargar temas.");
    } finally {
      setLoading(false);
    }
  }, [filterLevelId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  function openCreate() {
    setEditing(null);
    setLevelId(filterLevelId || levels[0]?.id || "");
    setTitle("");
    setSlug("");
    setSlugTouched(false);
    setDescription("");
    setCoverImage("");
    setCoverAspect("original");
    setGallery([]);
    setGalleryUrlInput("");
    setGalleryAspect("original");
    setStatus("DRAFT");
    setPosition(topics.length + 1);
    setModalOpen(true);
  }

  function openEdit(t: TopicItem) {
    setEditing(t);
    setLevelId(t.levelId);
    setTitle(t.title);
    setSlug(t.slug);
    setSlugTouched(true);
    setDescription(t.description);
    setCoverImage(t.coverImage || "");
    setCoverAspect("original");
    setGallery(normalizeGuideImages(t.gallery));
    setGalleryUrlInput("");
    setGalleryAspect("original");
    setStatus(t.status);
    setPosition(t.position);
    setModalOpen(true);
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
      if (coverImage) fd.append("previousUrl", coverImage);
      const res = await fetch("/api/admin/uploads/image", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo subir portada.");
      setCoverImage(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al subir portada.");
    } finally {
      setUploadingCover(false);
    }
  }

  async function handleRemoveCover() {
    if (coverImage) {
      await fetch("/api/admin/uploads/image", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: coverImage }),
      });
      setCoverImage("");
    }
  }

  async function handleGalleryUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || gallery.length >= 12) return;
    setUploadingGallery(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("target", "lessons");
      fd.append("aspectRatio", galleryAspect);
      const res = await fetch("/api/admin/uploads/image", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo subir imagen.");
      setGallery((prev) => [...prev, { url: data.url, caption: "" }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al subir imagen.");
    } finally {
      setUploadingGallery(false);
    }
  }

  function moveGalleryItem(idx: number, direction: -1 | 1) {
    setGallery((prev) => {
      const nextIdx = idx + direction;
      if (nextIdx < 0 || nextIdx >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[nextIdx]] = [next[nextIdx], next[idx]];
      return next;
    });
  }

  function openTemplateModal() {
    setTemplateLevelId(filterLevelId || levels[0]?.id || "");
    setCopiedTemplate(false);
    setTemplateModalOpen(true);
  }

  function buildTemplateForLevel(selectedLevelId: string) {
    const selectedLevel = levels.find((l) => l.id === selectedLevelId);
    return {
      _instrucciones: TOPIC_JSON_TEMPLATE._instrucciones,
      ...(selectedLevel
        ? {
            _contexto: {
              capacitacion: selectedLevel.course.title,
              nivel: selectedLevel.title,
            },
          }
        : {}),
      levelId: selectedLevelId,
      title: TOPIC_JSON_TEMPLATE.title,
      slug: TOPIC_JSON_TEMPLATE.slug,
      description: TOPIC_JSON_TEMPLATE.description,
      status: TOPIC_JSON_TEMPLATE.status,
      position: TOPIC_JSON_TEMPLATE.position,
      lessons: TOPIC_JSON_TEMPLATE.lessons,
    };
  }

  async function handleCopyTemplate() {
    const formatted = JSON.stringify(
      buildTemplateForLevel(templateLevelId),
      null,
      2
    );
    try {
      await navigator.clipboard.writeText(formatted);
      setCopiedTemplate(true);
      setSuccessMsg("Plantilla JSON copiada con el ID del nivel seleccionado.");
      setTimeout(() => {
        setCopiedTemplate(false);
        setTemplateModalOpen(false);
      }, 900);
    } catch {
      setTemplateModalOpen(false);
      setImportLevelId(templateLevelId || levels[0]?.id || "");
      setImportJsonText(formatted);
      setImportError(null);
      setImportOpen(true);
    }
  }

  async function handleCopyTopicJson(t: TopicItem) {
    setError(null);
    try {
      const res = await fetch(`/api/admin/topics/${t.id}/export`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo exportar.");
      const formatted = JSON.stringify(data, null, 2);
      try {
        await navigator.clipboard.writeText(formatted);
        setCopiedTopicId(t.id);
        setSuccessMsg(
          `JSON del tema "${t.title}" copiado al portapapeles.`
        );
        setTimeout(() => setCopiedTopicId(null), 3000);
      } catch {
        setImportLevelId(t.levelId);
        setImportJsonText(formatted);
        setImportError(null);
        setImportOpen(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al copiar JSON.");
    }
  }

  function openImportModal() {
    setImportLevelId(filterLevelId || levels[0]?.id || "");
    setImportJsonText("");
    setImportError(null);
    setImportOpen(true);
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
        "El texto pegado no es un JSON válido. Revisa comas, llaves o comillas."
      );
      return;
    }

    setImporting(true);
    try {
      const res = await fetch("/api/admin/topics/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...parsedJson,
          levelId: importLevelId || parsedJson.levelId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "No se pudo importar el JSON.");
      }

      setImportOpen(false);
      setSuccessMsg(
        data.mode === "updated"
          ? `Tema "${data.topic.title}" actualizado (${data.lessonsUpdated} actualizadas, ${data.lessonsCreated} nuevas).`
          : `Tema "${data.topic.title}" importado con ${data.lessonsCreated} ${
              data.lessonsCreated === 1 ? "lección" : "lecciones"
            }.`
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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(
        editing ? `/api/admin/topics/${editing.id}` : "/api/admin/topics",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            levelId,
            title,
            slug,
            description,
            coverImage: coverImage.trim() || null,
            gallery:
              gallery.length > 0
                ? gallery.map((item) => ({
                    url: item.url,
                    caption: item.caption?.trim() || null,
                  }))
                : null,
            status,
            position: Number(position),
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo guardar.");
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al guardar.");
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(t: TopicItem) {
    const nextStatus = t.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    const res = await fetch(`/api/admin/topics/${t.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) await loadData();
  }

  async function handleDelete(t: TopicItem) {
    if (!window.confirm(`¿Eliminar el tema "${t.title}"?`)) return;
    setError(null);
    const res = await fetch(`/api/admin/topics/${t.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "No se pudo eliminar.");
      return;
    }
    setSelectedIds((prev) => prev.filter((id) => id !== t.id));
    await loadData();
  }

  function toggleSelectAll() {
    if (selectedIds.length === topics.length && topics.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(topics.map((t) => t.id));
    }
  }

  function toggleSelectRow(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function handleBulkDelete() {
    if (selectedIds.length === 0) return;
    if (
      !window.confirm(
        `¿Eliminar por completo ${selectedIds.length} ${
          selectedIds.length === 1 ? "tema seleccionado" : "temas seleccionados"
        } junto con todas sus lecciones? Esta acción no se puede deshacer.`
      )
    ) {
      return;
    }

    setBulkDeleting(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch("/api/admin/topics/bulk-delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: selectedIds }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo eliminar.");
      setSelectedIds([]);
      setSuccessMsg(
        `Se eliminaron ${data.deletedCount} ${
          data.deletedCount === 1 ? "tema" : "temas"
        } por completo.`
      );
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al eliminar.");
    } finally {
      setBulkDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">Temas</h1>
          <p className="text-sm text-[#64748B]">
            Agrupa las lecciones de cada nivel en módulos temáticos claros, o
            impórtalos desde una plantilla JSON.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={openTemplateModal}
            disabled={levels.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-3.5 py-2.5 text-sm font-semibold text-[#0F172A] shadow-sm ring-1 ring-slate-200 transition-colors hover:bg-slate-50 disabled:opacity-50"
          >
            <ClipboardCopy className="h-4 w-4 text-[#2563EB]" />
            Copiar plantilla JSON
          </button>

          <button
            type="button"
            onClick={openImportModal}
            disabled={levels.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-[#EFF6FF] px-3.5 py-2.5 text-sm font-semibold text-[#2563EB] ring-1 ring-[#BAE6FD] transition-colors hover:bg-[#BAE6FD]/40 disabled:opacity-50"
          >
            <FileJson className="h-4 w-4" />
            Pegar JSON
          </button>

          <button
            type="button"
            onClick={openCreate}
            disabled={levels.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#1D4ED8] disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Nuevo tema
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full max-w-sm">
          <select
            value={filterLevelId}
            onChange={(e) => {
              setFilterLevelId(e.target.value);
              setSelectedIds([]);
            }}
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-[#2563EB] focus:outline-none"
          >
            <option value="">Todos los niveles</option>
            {levels.map((l) => (
              <option key={l.id} value={l.id}>
                {l.course.title} — {l.title}
              </option>
            ))}
          </select>
        </div>

        {selectedIds.length > 0 && (
          <button
            type="button"
            disabled={bulkDeleting}
            onClick={handleBulkDelete}
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-700 disabled:opacity-60"
          >
            <Trash2 className="h-4 w-4" />
            {bulkDeleting
              ? "Eliminando..."
              : `Eliminar seleccionados (${selectedIds.length})`}
          </button>
        )}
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

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-semibold uppercase text-[#64748B]">
              <tr>
                <th className="w-10 px-4 py-3.5">
                  <input
                    type="checkbox"
                    aria-label="Seleccionar todos los temas"
                    checked={
                      topics.length > 0 && selectedIds.length === topics.length
                    }
                    onChange={toggleSelectAll}
                    className="h-4 w-4 rounded border-slate-300 text-[#2563EB]"
                  />
                </th>
                <th className="px-5 py-3.5">Tema</th>
                <th className="px-5 py-3.5">Capacitación / Nivel</th>
                <th className="px-5 py-3.5">Lecciones</th>
                <th className="px-5 py-3.5">Orden</th>
                <th className="px-5 py-3.5">Estado</th>
                <th className="px-5 py-3.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-[#64748B]">
                    Cargando temas...
                  </td>
                </tr>
              ) : topics.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-[#64748B]">
                    No hay temas registrados.
                  </td>
                </tr>
              ) : (
                topics.map((t) => (
                  <tr
                    key={t.id}
                    className={`hover:bg-slate-50/70 ${
                      selectedIds.includes(t.id) ? "bg-[#EFF6FF]/50" : ""
                    }`}
                  >
                    <td className="px-4 py-4">
                      <input
                        type="checkbox"
                        aria-label={`Seleccionar ${t.title}`}
                        checked={selectedIds.includes(t.id)}
                        onChange={() => toggleSelectRow(t.id)}
                        className="h-4 w-4 rounded border-slate-300 text-[#2563EB]"
                      />
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-[#0F172A]">{t.title}</p>
                      <p className="line-clamp-1 text-xs text-[#64748B]">
                        {t.description}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-xs text-[#64748B]">
                      <span className="font-medium text-[#0F172A]">
                        {t.level.course.title}
                      </span>
                      <br />
                      {t.level.title}
                    </td>
                    <td className="px-5 py-4 text-[#0F172A]">
                      {t._count?.lessons ?? 0}
                    </td>
                    <td className="px-5 py-4 text-[#0F172A]">{t.position}</td>
                    <td className="px-5 py-4">
                      <StatusBadge status={t.status} />
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCopyTopicJson(t)}
                          title="Copiar JSON del tema y sus lecciones"
                          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-[#2563EB]"
                        >
                          {copiedTopicId === t.id ? (
                            <Check className="h-4 w-4 text-emerald-600" />
                          ) : (
                            <ClipboardCopy className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => togglePublish(t)}
                          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-[#2563EB]"
                        >
                          {t.status === "PUBLISHED" ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(t)}
                          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-[#2563EB]"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(t)}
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

      {/* Create/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#0F172A]">
                {editing ? "Editar tema" : "Nuevo tema"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                  Nivel
                </label>
                <select
                  required
                  value={levelId}
                  onChange={(e) => setLevelId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                >
                  {levels.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.course.title} — {l.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                  Nombre del tema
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
              <div>
                <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                  Descripción
                </label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                />
              </div>

              {/* Cover image */}
              <div className="space-y-2 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4">
                <label className="block text-sm font-medium text-[#0F172A]">
                  Imagen de portada del tema (opcional, optimizada a WebP)
                </label>
                <ImageAspectSelector
                  value={coverAspect}
                  onChange={setCoverAspect}
                />
                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50">
                    <ImagePlus className="h-4 w-4 text-[#2563EB]" />
                    {uploadingCover
                      ? "Optimizando..."
                      : coverImage
                      ? "Reemplazar portada"
                      : "Subir portada"}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={handleCoverUpload}
                    />
                  </label>
                  <input
                    type="text"
                    value={coverImage}
                    onChange={(e) => setCoverImage(e.target.value)}
                    placeholder="o pega URL de imagen..."
                    className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-[#2563EB] focus:outline-none"
                  />
                  {coverImage && (
                    <button
                      type="button"
                      onClick={handleRemoveCover}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Eliminar
                    </button>
                  )}
                </div>
                {coverImage && (
                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={coverImage}
                      alt="Portada del tema"
                      className="max-h-40 w-full object-cover"
                    />
                  </div>
                )}
              </div>

              {/* Image carousel */}
              <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4">
                <label className="block text-sm font-medium text-[#0F172A]">
                  Carrusel de imágenes del tema (opcional, hasta 12 imágenes)
                </label>
                <ImageAspectSelector
                  value={galleryAspect}
                  onChange={setGalleryAspect}
                />
                {gallery.length < 12 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-50">
                      <ImagePlus className="h-3.5 w-3.5 text-[#2563EB]" />
                      {uploadingGallery ? "Optimizando..." : "Subir imagen"}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={handleGalleryUpload}
                      />
                    </label>
                    <input
                      type="url"
                      placeholder="o pega URL de imagen y presiona +"
                      value={galleryUrlInput}
                      onChange={(e) => setGalleryUrlInput(e.target.value)}
                      className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs focus:border-[#2563EB] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!galleryUrlInput.trim() || gallery.length >= 12)
                          return;
                        setGallery((prev) => [
                          ...prev,
                          { url: galleryUrlInput.trim(), caption: "" },
                        ]);
                        setGalleryUrlInput("");
                      }}
                      className="rounded-xl bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                    >
                      +
                    </button>
                  </div>
                )}

                {gallery.length > 0 && (
                  <div className="grid gap-3 pt-1 sm:grid-cols-2">
                    {gallery.map((img, idx) => (
                      <div
                        key={`${img.url}-${idx}`}
                        className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
                      >
                        <div className="relative h-24 w-full bg-slate-50">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={img.url}
                            alt={img.caption || `Carrusel ${idx + 1}`}
                            className="h-full w-full object-cover"
                          />
                          <span className="absolute left-1.5 top-1.5 rounded bg-slate-900/75 px-1.5 py-0.5 text-[10px] font-bold text-white">
                            #{idx + 1}
                          </span>
                          <button
                            type="button"
                            title="Eliminar imagen"
                            onClick={() =>
                              setGallery((prev) =>
                                prev.filter((_, i) => i !== idx)
                              )
                            }
                            className="absolute right-1.5 top-1.5 rounded-full bg-slate-900/75 p-1 text-white hover:bg-red-600"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                        <div className="space-y-1.5 border-t border-slate-100 bg-[#F8FAFC] p-2">
                          <input
                            type="text"
                            maxLength={300}
                            placeholder="Caption / descripción (opcional)..."
                            value={img.caption || ""}
                            onChange={(e) => {
                              const nextCap = e.target.value;
                              setGallery((prev) =>
                                prev.map((item, i) =>
                                  i === idx
                                    ? { ...item, caption: nextCap }
                                    : item
                                )
                              );
                            }}
                            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] focus:border-[#2563EB] focus:outline-none"
                          />
                          {gallery.length > 1 && (
                            <div className="flex items-center justify-between">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveGalleryItem(idx, -1)}
                                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-200 disabled:opacity-30"
                              >
                                <ArrowLeft className="h-3 w-3" />
                                Subir
                              </button>
                              <button
                                type="button"
                                disabled={idx === gallery.length - 1}
                                onClick={() => moveGalleryItem(idx, 1)}
                                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-200 disabled:opacity-30"
                              >
                                Bajar
                                <ArrowRight className="h-3 w-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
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
              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
                >
                  {saving ? "Guardando..." : "Guardar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Template Level Picker Modal */}
      {templateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-[#0F172A]">
                  Generar Plantilla JSON por Nivel
                </h2>
                <p className="text-xs text-[#64748B]">
                  Elige el nivel de destino para incluir su <code>levelId</code>{" "}
                  automáticamente en la plantilla.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTemplateModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-6">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#0F172A]">
                  Nivel de destino
                </label>
                <select
                  value={templateLevelId}
                  onChange={(e) => setTemplateLevelId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#2563EB] focus:outline-none"
                >
                  {levels.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.course.title} — {l.title} (ID: {l.id})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#0F172A]">
                  Vista previa de la plantilla JSON
                </label>
                <pre className="max-h-72 overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-3.5 font-mono text-xs text-[#0F172A]">
                  {JSON.stringify(buildTemplateForLevel(templateLevelId), null, 2)}
                </pre>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-100 bg-[#F8FAFC] px-6 py-4">
              <button
                type="button"
                onClick={() => setTemplateModalOpen(false)}
                className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200/60"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleCopyTemplate}
                disabled={!templateLevelId}
                className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
              >
                {copiedTemplate ? (
                  <>
                    <Check className="h-4 w-4" />
                    ¡Copiado!
                  </>
                ) : (
                  <>
                    <ClipboardCopy className="h-4 w-4" />
                    Copiar JSON con este nivel
                  </>
                )}
              </button>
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
                  Importar Tema y Lecciones desde JSON
                </h2>
                <p className="text-xs text-[#64748B]">
                  Pega el JSON generado con la plantilla base (incluye enlaces y
                  palabras clave en negrita).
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

              <div>
                <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                  Nivel de destino
                </label>
                <select
                  required
                  value={importLevelId}
                  onChange={(e) => setImportLevelId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                >
                  {levels.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.course.title} — {l.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex-1">
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-sm font-medium text-[#0F172A]">
                    Contenido JSON (pegar aquí)
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setImportJsonText(
                        JSON.stringify(TOPIC_JSON_TEMPLATE, null, 2)
                      )
                    }
                    className="text-xs font-semibold text-[#2563EB] hover:underline"
                  >
                    Cargar ejemplo base
                  </button>
                </div>
                <textarea
                  rows={14}
                  required
                  value={importJsonText}
                  onChange={(e) => setImportJsonText(e.target.value)}
                  placeholder='{ "title": "...", "description": "...", "lessons": [...] }'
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
                  {importing
                    ? "Importando..."
                    : "Importar tema y lecciones"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
