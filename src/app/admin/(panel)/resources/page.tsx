"use client";

import {
  ArrowLeft,
  ArrowRight,
  Download,
  Edit2,
  ExternalLink,
  FileText,
  ImagePlus,
  Lightbulb,
  Link2,
  Plus,
  Search,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  normalizeGuideImages,
  normalizeUsageGuides,
  type GuideImageItem,
  type ResourceUsageGuide,
} from "@/components/public/ResourceUsageButton";
import {
  ImageAspectSelector,
  type ImageAspectOption,
} from "@/components/ui/ImageAspectSelector";
import { formatBytes, formatDateCL } from "@/lib/utils";

interface LevelOption {
  id: string;
  title: string;
  course: { id: string; title: string };
}

interface LessonOption {
  id: string;
  title: string;
}

interface ToolOption {
  id: string;
  name: string;
}

const SUGGESTED_RESOURCE_CATEGORIES = [
  "Tabla Excel",
  "Historia en PDF",
  "Imagen",
  "Documento",
  "Guía / Prompt",
  "Presentación",
  "Enlace",
];

interface GuideFormItem {
  toolName: string;
  toolUrl: string;
  summary: string;
  promptExample: string;
  stepsText: string;
  images: GuideImageItem[];
  imageInput: string;
}

function createEmptyGuide(): GuideFormItem {
  return {
    toolName: "",
    toolUrl: "",
    summary: "",
    promptExample: "",
    stepsText: "",
    images: [],
    imageInput: "",
  };
}

interface ResourceAttachmentItem {
  id: string;
  originalFilename: string;
  mimeType: string;
  fileSize: number;
  extension: string;
}

interface ResourceItem {
  id: string;
  levelId: string | null;
  lessonId: string | null;
  toolId: string | null;
  category: string | null;
  title: string;
  description: string | null;
  externalUrl: string | null;
  usageGuide: ResourceUsageGuide | null;
  originalFilename: string | null;
  mimeType: string | null;
  fileSize: number;
  extension: string;
  attachments?: ResourceAttachmentItem[];
  createdAt: string;
  level: {
    id: string;
    title: string;
    course: { id: string; title: string };
  } | null;
  lesson: {
    id: string;
    title: string;
  } | null;
  tool: {
    id: string;
    name: string;
  } | null;
}

export default function AdminResourcesPage() {
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [levels, setLevels] = useState<LevelOption[]>([]);
  const [lessons, setLessons] = useState<LessonOption[]>([]);
  const [tools, setTools] = useState<ToolOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [extFilter, setExtFilter] = useState("");
  const [levelFilter, setLevelFilter] = useState("");

  // Upload / Create modal
  const [uploadOpen, setUploadOpen] = useState(false);
  const [resourceMode, setResourceMode] = useState<"file" | "link">("file");
  const [files, setFiles] = useState<File[]>([]);
  const [externalUrl, setExternalUrl] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [levelId, setLevelId] = useState("");
  const [lessonId, setLessonId] = useState("");
  const [toolId, setToolId] = useState("");
  const [category, setCategory] = useState("");
  const [uploading, setUploading] = useState(false);

  // Usage guide fields (shared between Create & Edit, supports multiple examples)
  const [guides, setGuides] = useState<GuideFormItem[]>([createEmptyGuide()]);
  const [uploadingGuideIdx, setUploadingGuideIdx] = useState<number | null>(null);

  // Edit modal
  const [editing, setEditing] = useState<ResourceItem | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editExternalUrl, setEditExternalUrl] = useState("");
  const [editLevelId, setEditLevelId] = useState("");
  const [editLessonId, setEditLessonId] = useState("");
  const [editToolId, setEditToolId] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editFiles, setEditFiles] = useState<File[]>([]);
  const [editRemoveFile, setEditRemoveFile] = useState(false);
  const [editRemoveAttachmentIds, setEditRemoveAttachmentIds] = useState<string[]>([]);
  const [editFileAspect, setEditFileAspect] =
    useState<ImageAspectOption>("original");
  const [savingEdit, setSavingEdit] = useState(false);
  const [fileAspect, setFileAspect] = useState<ImageAspectOption>("original");
  const [guideImgAspect, setGuideImgAspect] = useState<ImageAspectOption>("original");

  const loadData = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.set("q", search);
      if (extFilter) params.set("ext", extFilter);
      if (levelFilter) params.set("levelId", levelFilter);

      const [resRes, levelsRes, lessonsRes, toolsRes] = await Promise.all([
        fetch(`/api/admin/resources?${params.toString()}`),
        fetch("/api/admin/levels"),
        fetch("/api/admin/lessons?limit=50"),
        fetch("/api/admin/tools"),
      ]);
      const resData = await resRes.json();
      const levelsData = await levelsRes.json();
      const lessonsData = await lessonsRes.json();
      const toolsData = await toolsRes.json();
      if (!resRes.ok) throw new Error(resData.error);
      setResources(resData.resources || []);
      setLevels(levelsData.levels || []);
      setLessons(lessonsData.lessons || []);
      setTools(toolsData.tools || []);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al cargar recursos."
      );
    } finally {
      setLoading(false);
    }
  }, [search, extFilter, levelFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  function resetGuideFields(rawGuide?: unknown) {
    const list = normalizeUsageGuides(rawGuide);
    if (list.length === 0) {
      setGuides([createEmptyGuide()]);
      return;
    }
    setGuides(
      list.map((g) => ({
        toolName: g.toolName || "",
        toolUrl: g.toolUrl || "",
        summary: g.summary || "",
        promptExample: g.promptExample || "",
        stepsText: Array.isArray(g.steps) ? g.steps.join("\n") : "",
        images: normalizeGuideImages(g.images),
        imageInput: "",
      }))
    );
  }

  function updateGuideAt(index: number, patch: Partial<GuideFormItem>) {
    setGuides((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item))
    );
  }

  function moveGuideImage(gIdx: number, imgIdx: number, direction: -1 | 1) {
    setGuides((prev) =>
      prev.map((item, idx) => {
        if (idx !== gIdx) return item;
        const nextIdx = imgIdx + direction;
        if (nextIdx < 0 || nextIdx >= item.images.length) return item;
        const nextImages = [...item.images];
        [nextImages[imgIdx], nextImages[nextIdx]] = [
          nextImages[nextIdx],
          nextImages[imgIdx],
        ];
        return { ...item, images: nextImages };
      })
    );
  }

  function buildUsageGuidePayload(): ResourceUsageGuide[] | null {
    const built = guides
      .map((g) => {
        const steps = g.stepsText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean);
        const hasContent =
          g.toolName.trim() ||
          g.toolUrl.trim() ||
          g.summary.trim() ||
          g.promptExample.trim() ||
          steps.length > 0 ||
          g.images.length > 0;
        if (!hasContent) return null;
        return {
          toolName: g.toolName.trim() || null,
          toolUrl: g.toolUrl.trim() || null,
          summary: g.summary.trim() || null,
          promptExample: g.promptExample.trim() || null,
          steps: steps.length > 0 ? steps : null,
          images:
            g.images.length > 0
              ? g.images.map((img) => ({
                  url: img.url,
                  caption: img.caption?.trim() || null,
                }))
              : null,
        } satisfies ResourceUsageGuide;
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    return built.length > 0 ? built : null;
  }

  async function handleGuideImageUpload(
    index: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const imgFile = e.target.files?.[0];
    if (!imgFile) return;
    setUploadingGuideIdx(index);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", imgFile);
      fd.append("target", "lessonCover");
      fd.append("aspectRatio", guideImgAspect);
      const res = await fetch("/api/admin/uploads/image", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error al subir captura.");
      setGuides((prev) =>
        prev.map((item, idx) =>
          idx === index
            ? {
                ...item,
                images: [...item.images, { url: data.url, caption: "" }],
              }
            : item
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al subir captura.");
    } finally {
      setUploadingGuideIdx(null);
    }
  }

  function openUploadModal(initialMode: "file" | "link" = "file") {
    setResourceMode(initialMode);
    setFiles([]);
    setExternalUrl("");
    setTitle("");
    setDescription("");
    setLevelId(levelFilter || levels[0]?.id || "");
    setLessonId("");
    setToolId("");
    setCategory("");
    resetGuideFields(null);
    setUploadOpen(true);
  }

  async function handleCreateResource(e: React.FormEvent) {
    e.preventDefault();
    setUploading(true);
    setError(null);
    try {
      const usageGuide = buildUsageGuidePayload();
      if (resourceMode === "link") {
        const res = await fetch("/api/admin/resources", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title,
            description: description || null,
            externalUrl,
            levelId: levelId || null,
            lessonId: lessonId || null,
            toolId: toolId || null,
            category: category || null,
            usageGuide,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Error al guardar enlace.");
      } else {
        const fd = new FormData();
        files.forEach((f) => fd.append("files", f));
        fd.append("aspectRatio", fileAspect);
        fd.append("title", title || files[0]?.name || "");
        fd.append("description", description);
        if (levelId) fd.append("levelId", levelId);
        if (lessonId) fd.append("lessonId", lessonId);
        if (toolId) fd.append("toolId", toolId);
        if (category) fd.append("category", category);
        if (usageGuide) fd.append("usageGuide", JSON.stringify(usageGuide));

        const res = await fetch("/api/admin/resources", {
          method: "POST",
          body: fd,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Error al subir archivo.");
      }

      setUploadOpen(false);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al guardar el recurso."
      );
    } finally {
      setUploading(false);
    }
  }

  function openEdit(r: ResourceItem) {
    setEditing(r);
    setEditTitle(r.title);
    setEditDescription(r.description || "");
    setEditExternalUrl(r.externalUrl || "");
    setEditLevelId(r.levelId || "");
    setEditLessonId(r.lessonId || "");
    setEditToolId(r.toolId || "");
    setEditCategory(r.category || "");
    setEditFiles([]);
    setEditRemoveFile(false);
    setEditRemoveAttachmentIds([]);
    setEditFileAspect("original");
    resetGuideFields(r.usageGuide);
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSavingEdit(true);
    setError(null);
    try {
      const usageGuide = buildUsageGuidePayload();
      let res: Response;

      if (
        editFiles.length > 0 ||
        editRemoveFile ||
        editRemoveAttachmentIds.length > 0
      ) {
        const fd = new FormData();
        fd.append("title", editTitle);
        fd.append("description", editDescription);
        if (editing.externalUrl !== null) {
          fd.append("externalUrl", editExternalUrl);
        }
        fd.append("levelId", editLevelId);
        fd.append("lessonId", editLessonId);
        fd.append("toolId", editToolId);
        fd.append("category", editCategory);
        if (usageGuide) fd.append("usageGuide", JSON.stringify(usageGuide));
        editFiles.forEach((f) => fd.append("files", f));
        if (editFiles.length > 0) {
          fd.append("aspectRatio", editFileAspect);
        }
        if (editRemoveFile) {
          fd.append("removeFile", "true");
        }
        if (editRemoveAttachmentIds.length > 0) {
          fd.append(
            "removeAttachmentIds",
            JSON.stringify(editRemoveAttachmentIds)
          );
        }
        res = await fetch(`/api/admin/resources/${editing.id}`, {
          method: "PATCH",
          body: fd,
        });
      } else {
        res = await fetch(`/api/admin/resources/${editing.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: editTitle,
            description: editDescription || null,
            ...(editing.externalUrl ? { externalUrl: editExternalUrl } : {}),
            levelId: editLevelId || null,
            lessonId: editLessonId || null,
            toolId: editToolId || null,
            category: editCategory || null,
            usageGuide,
          }),
        });
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setEditing(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al actualizar.");
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDelete(r: ResourceItem) {
    if (!window.confirm(`¿Eliminar el recurso "${r.title}"?`)) return;
    const res = await fetch(`/api/admin/resources/${r.id}`, {
      method: "DELETE",
    });
    if (res.ok) await loadData();
  }

  const usageGuideSection = (
    <div className="space-y-4 rounded-2xl border border-[#BAE6FD] bg-[#EFF6FF]/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A]">
          <Lightbulb className="h-4 w-4 text-[#2563EB]" />
          Ejemplos de uso / Paso a paso (opcional)
        </div>
        <button
          type="button"
          onClick={() => setGuides((prev) => [...prev, createEmptyGuide()])}
          className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-[#2563EB] ring-1 ring-[#BAE6FD] hover:bg-[#EFF6FF]"
        >
          <Plus className="h-3.5 w-3.5" />
          Agregar otro ejemplo
        </button>
      </div>

      {guides.map((g, gIdx) => (
        <div
          key={gIdx}
          className="space-y-3 rounded-xl border border-slate-200 bg-white/80 p-3.5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#2563EB]">
              Ejemplo #{gIdx + 1}
              {g.toolName ? ` · ${g.toolName}` : ""}
            </span>
            {guides.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setGuides((prev) => prev.filter((_, idx) => idx !== gIdx))
                }
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50"
              >
                <Trash2 className="h-3 w-3" />
                Quitar
              </button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              placeholder="Dónde usarlo (ej. Gemini)"
              value={g.toolName}
              onChange={(e) =>
                updateGuideAt(gIdx, { toolName: e.target.value })
              }
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-[#2563EB] focus:outline-none"
            />
            <input
              type="url"
              placeholder="URL herramienta (https://gemini.google.com)"
              value={g.toolUrl}
              onChange={(e) =>
                updateGuideAt(gIdx, { toolUrl: e.target.value })
              }
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-[#2563EB] focus:outline-none"
            />
          </div>
          <input
            type="text"
            placeholder="Breve explicación del caso de uso..."
            value={g.summary}
            onChange={(e) => updateGuideAt(gIdx, { summary: e.target.value })}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-[#2563EB] focus:outline-none"
          />
          <textarea
            rows={3}
            placeholder={"Paso a paso (uno por línea):\nSube el Excel al chat de Gemini\nPega el prompt sugerido\nEn Más herramientas selecciona Canvas"}
            value={g.stepsText}
            onChange={(e) =>
              updateGuideAt(gIdx, { stepsText: e.target.value })
            }
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-[#2563EB] focus:outline-none"
          />
          <textarea
            rows={2}
            placeholder='Prompt sugerido (ej. "Puedes analizar este Excel y resumir los indicadores clave")'
            value={g.promptExample}
            onChange={(e) =>
              updateGuideAt(gIdx, { promptExample: e.target.value })
            }
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs focus:border-[#2563EB] focus:outline-none"
          />
          <div className="space-y-2">
            <ImageAspectSelector
              value={guideImgAspect}
              onChange={setGuideImgAspect}
            />
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-50">
                <ImagePlus className="h-3.5 w-3.5 text-[#2563EB]" />
                {uploadingGuideIdx === gIdx
                  ? "Optimizando..."
                  : "Subir captura"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => handleGuideImageUpload(gIdx, e)}
                />
              </label>
              <input
                type="url"
                placeholder="o pega URL de imagen y presiona +"
                value={g.imageInput}
                onChange={(e) =>
                  updateGuideAt(gIdx, { imageInput: e.target.value })
                }
                className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs focus:border-[#2563EB] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  if (!g.imageInput.trim()) return;
                  updateGuideAt(gIdx, {
                    images: [
                      ...g.images,
                      { url: g.imageInput.trim(), caption: "" },
                    ],
                    imageInput: "",
                  });
                }}
                className="rounded-xl bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                +
              </button>
            </div>
            {g.images.length > 0 && (
              <div className="grid gap-3 pt-1 sm:grid-cols-2">
                {g.images.map((img, idx) => (
                  <div
                    key={`${img.url}-${idx}`}
                    className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
                  >
                    <div className="relative h-24 w-full bg-slate-50">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={img.url}
                        alt={img.caption || `Captura ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute left-1.5 top-1.5 rounded bg-slate-900/75 px-1.5 py-0.5 text-[10px] font-bold text-white">
                        #{idx + 1}
                      </span>
                      <button
                        type="button"
                        title="Eliminar captura"
                        onClick={() =>
                          updateGuideAt(gIdx, {
                            images: g.images.filter((_, i) => i !== idx),
                          })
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
                        placeholder="Explicación / caption (opcional)..."
                        value={img.caption || ""}
                        onChange={(e) => {
                          const nextCap = e.target.value;
                          updateGuideAt(gIdx, {
                            images: g.images.map((item, i) =>
                              i === idx ? { ...item, caption: nextCap } : item
                            ),
                          });
                        }}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] focus:border-[#2563EB] focus:outline-none"
                      />
                      {g.images.length > 1 && (
                        <div className="flex items-center justify-between">
                          <button
                            type="button"
                            disabled={idx === 0}
                            title="Mover a la izquierda"
                            onClick={() => moveGuideImage(gIdx, idx, -1)}
                            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-200 disabled:opacity-30"
                          >
                            <ArrowLeft className="h-3 w-3" />
                            Subir
                          </button>
                          <button
                            type="button"
                            disabled={idx === g.images.length - 1}
                            title="Mover a la derecha"
                            onClick={() => moveGuideImage(gIdx, idx, 1)}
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
        </div>
      ))}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">
            Recursos y Enlaces
          </h1>
          <p className="text-sm text-[#64748B]">
            Sube archivos (máx. 20 MB) o agrega enlaces externos con título y
            descripción para un nivel o lección.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => openUploadModal("link")}
            className="inline-flex items-center gap-2 rounded-xl bg-[#EFF6FF] px-4 py-2.5 text-sm font-semibold text-[#2563EB] ring-1 ring-[#BAE6FD] hover:bg-[#BAE6FD]/40"
          >
            <Link2 className="h-4 w-4" />
            Agregar enlace
          </button>
          <button
            type="button"
            onClick={() => openUploadModal("file")}
            className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#1D4ED8]"
          >
            <UploadCloud className="h-4 w-4" />
            Subir archivo
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-[220px] flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por título..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-[#2563EB] focus:outline-none"
          />
        </div>
        <select
          value={levelFilter}
          onChange={(e) => setLevelFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-[#2563EB] focus:outline-none"
        >
          <option value="">Todos los niveles</option>
          {levels.map((lv) => (
            <option key={lv.id} value={lv.id}>
              {lv.course.title} — {lv.title}
            </option>
          ))}
        </select>
        <select
          value={extFilter}
          onChange={(e) => setExtFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-[#2563EB] focus:outline-none"
        >
          <option value="">Todos los formatos</option>
          <option value="link">Enlace (URL)</option>
          <option value="pdf">PDF</option>
          <option value="docx">DOCX</option>
          <option value="xlsx">XLSX</option>
          <option value="pptx">PPTX</option>
          <option value="txt">TXT</option>
          <option value="png">PNG</option>
          <option value="jpg">JPG</option>
          <option value="webp">WEBP</option>
        </select>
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
                <th className="px-5 py-3.5">Recurso</th>
                <th className="px-5 py-3.5">Tipo / Tamaño</th>
                <th className="px-5 py-3.5">Nivel / Lección asociada</th>
                <th className="px-5 py-3.5">Fecha</th>
                <th className="px-5 py-3.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-[#64748B]">
                    Cargando recursos...
                  </td>
                </tr>
              ) : resources.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-[#64748B]">
                    No hay recursos subidos aún.
                  </td>
                </tr>
              ) : (
                resources.map((r) => {
                  const isLink = Boolean(r.externalUrl);
                  return (
                    <tr key={r.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
                            {isLink ? (
                              <Link2 className="h-4 w-4" />
                            ) : (
                              <FileText className="h-4 w-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[#0F172A]">
                              {r.title}
                            </p>
                            <p className="truncate text-xs text-[#64748B]">
                              {isLink ? r.externalUrl : r.originalFilename}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold uppercase text-slate-700">
                          {r.extension}
                        </span>{" "}
                        {!isLink && (
                          <span className="text-xs text-[#64748B]">
                            {formatBytes(r.fileSize)}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-xs text-[#64748B]">
                        {r.category && (
                          <span className="mb-1 mr-1 inline-block rounded-md bg-amber-50 px-2 py-0.5 font-semibold text-amber-800">
                            {r.category}
                          </span>
                        )}
                        {r.level && (
                          <span className="inline-block rounded-md bg-[#EFF6FF] px-2 py-0.5 font-semibold text-[#2563EB]">
                            {r.level.course.title} · {r.level.title}
                          </span>
                        )}
                        {r.tool && (
                          <p className="mt-1 font-medium text-[#2563EB]">
                            Herramienta: {r.tool.name}
                          </p>
                        )}
                        {r.lesson && (
                          <p className="mt-1 font-medium text-[#0F172A]">
                            Lección: {r.lesson.title}
                          </p>
                        )}
                        {!r.category && !r.level && !r.lesson && !r.tool && "Sin asociar"}
                      </td>
                      <td className="px-5 py-4 text-xs text-[#64748B]">
                        {formatDateCL(r.createdAt)}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1">
                          {isLink && r.externalUrl ? (
                            <a
                              href={r.externalUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Abrir enlace"
                              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-[#2563EB]"
                            >
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          ) : (
                            <a
                              href={`/api/files/${r.id}`}
                              title="Descargar"
                              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-[#2563EB]"
                            >
                              <Download className="h-4 w-4" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => openEdit(r)}
                            title="Editar"
                            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-[#2563EB]"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(r)}
                            title="Eliminar"
                            className="rounded-lg p-2 text-slate-600 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Upload / Link Modal */}
      {uploadOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#0F172A]">
                Agregar recurso
              </h2>
              <button
                type="button"
                onClick={() => setUploadOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Mode Switch */}
            <div className="mb-5 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setResourceMode("file")}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
                  resourceMode === "file"
                    ? "bg-white text-[#2563EB] shadow-sm"
                    : "text-[#64748B] hover:text-[#0F172A]"
                }`}
              >
                <UploadCloud className="h-3.5 w-3.5" />
                Subir archivo
              </button>
              <button
                type="button"
                onClick={() => setResourceMode("link")}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
                  resourceMode === "link"
                    ? "bg-white text-[#2563EB] shadow-sm"
                    : "text-[#64748B] hover:text-[#0F172A]"
                }`}
              >
                <Link2 className="h-3.5 w-3.5" />
                Agregar enlace (URL)
              </button>
            </div>

            <form onSubmit={handleCreateResource} className="space-y-4">
              {resourceMode === "file" ? (
                <div className="space-y-2.5">
                  <label className="block text-sm font-medium text-[#0F172A]">
                    Archivos adjuntos (opcional, máx. 20 MB c/u — puedes elegir varios, imágenes se optimizan a WebP)
                  </label>
                  <ImageAspectSelector
                    value={fileAspect}
                    onChange={setFileAspect}
                  />
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-[#F8FAFC] px-4 py-3 text-xs font-semibold text-[#2563EB] hover:bg-[#EFF6FF]/60">
                    <UploadCloud className="h-4 w-4" />
                    Seleccionar uno o varios archivos (PDF, imágenes, Word, Excel...)
                    <input
                      type="file"
                      multiple
                      accept=".pdf,.jpg,.jpeg,.png,.webp,.docx,.xlsx,.pptx,.txt"
                      className="hidden"
                      onChange={(e) => {
                        const selected = Array.from(e.target.files || []);
                        if (selected.length === 0) return;
                        setFiles((prev) => [...prev, ...selected]);
                        if (!title && selected[0]) {
                          setTitle(selected[0].name.replace(/\.[^.]+$/, ""));
                        }
                        e.target.value = "";
                      }}
                    />
                  </label>
                  {files.length > 0 && (
                    <div className="space-y-1.5">
                      {files.map((f, idx) => (
                        <div
                          key={`${f.name}-${idx}`}
                          className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-semibold text-[#0F172A]">
                              {f.name}
                            </p>
                            <p className="text-[11px] text-[#64748B]">
                              {formatBytes(f.size)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setFiles((prev) =>
                                prev.filter((_, i) => i !== idx)
                              )
                            }
                            className="rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                    URL del enlace
                  </label>
                  <input
                    type="url"
                    required
                    placeholder="https://..."
                    value={externalUrl}
                    onChange={(e) => setExternalUrl(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                  Título visible
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                  Descripción (opcional)
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                    Categoría (opcional)
                  </label>
                  <input
                    type="text"
                    list="resource-categories-list"
                    placeholder="Ej. Tabla Excel, Historia en PDF, Imagen..."
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                    Herramienta asociada (opcional)
                  </label>
                  <select
                    value={toolId}
                    onChange={(e) => setToolId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                  >
                    <option value="">Sin herramienta</option>
                    {tools.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                  Sección de Nivel (ej. Básico)
                </label>
                <select
                  value={levelId}
                  onChange={(e) => setLevelId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                >
                  <option value="">Sin asignar a nivel</option>
                  {levels.map((lv) => (
                    <option key={lv.id} value={lv.id}>
                      {lv.course.title} — {lv.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                  Asociar a lección específica (opcional)
                </label>
                <select
                  value={lessonId}
                  onChange={(e) => setLessonId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                >
                  <option value="">Sin asociar</option>
                  {lessons.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.title}
                    </option>
                  ))}
                </select>
              </div>

              {usageGuideSection}

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setUploadOpen(false)}
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={
                    uploading ||
                    !title.trim() ||
                    (resourceMode === "link" && !externalUrl.trim())
                  }
                  className="rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
                >
                  {uploading
                    ? "Guardando..."
                    : resourceMode === "link"
                    ? "Guardar enlace"
                    : files.length > 1
                    ? `Subir ${files.length} archivos`
                    : files.length === 1
                    ? "Subir archivo"
                    : "Guardar recurso"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#0F172A]">
                Editar metadatos del recurso
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-4">
              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                  {error}
                </div>
              )}
              {/* Attached files view / add / delete */}
              <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4">
                <label className="block text-sm font-medium text-[#0F172A]">
                  Archivos adjuntos (opcional — puedes subir varios, imágenes se optimizan a WebP)
                </label>

                {editing.originalFilename && !editRemoveFile && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3">
                    <div className="flex min-w-0 items-center gap-3">
                      {["jpg", "jpeg", "png", "webp"].includes(
                        editing.extension.toLowerCase()
                      ) && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={`/api/files/${editing.id}?inline=1`}
                          alt={editing.title}
                          className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 object-cover"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#0F172A]">
                          {editing.originalFilename}
                        </p>
                        <p className="text-[11px] text-[#64748B]">
                          {editing.extension.toUpperCase()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={`/api/files/${editing.id}`}
                        className="rounded-lg px-2.5 py-1 text-xs font-semibold text-[#2563EB] hover:bg-[#EFF6FF]"
                      >
                        Descargar
                      </a>
                      <button
                        type="button"
                        onClick={() => setEditRemoveFile(true)}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Quitar
                      </button>
                    </div>
                  </div>
                )}

                {editing.attachments &&
                  editing.attachments.length > 0 &&
                  editing.attachments
                    .filter((att) => !editRemoveAttachmentIds.includes(att.id))
                    .map((att) => (
                      <div
                        key={att.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          {["jpg", "jpeg", "png", "webp"].includes(
                            att.extension.toLowerCase()
                          ) && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={`/api/files/${editing.id}?attachmentId=${att.id}&inline=1`}
                              alt={att.originalFilename}
                              className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 object-cover"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#0F172A]">
                              {att.originalFilename}
                            </p>
                            <p className="text-[11px] text-[#64748B]">
                              {att.extension.toUpperCase()} ·{" "}
                              {formatBytes(att.fileSize)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <a
                            href={`/api/files/${editing.id}?attachmentId=${att.id}`}
                            className="rounded-lg px-2.5 py-1 text-xs font-semibold text-[#2563EB] hover:bg-[#EFF6FF]"
                          >
                            Descargar
                          </a>
                          <button
                            type="button"
                            onClick={() =>
                              setEditRemoveAttachmentIds((prev) => [
                                ...prev,
                                att.id,
                              ])
                            }
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Quitar
                          </button>
                        </div>
                      </div>
                    ))}

                <ImageAspectSelector
                  value={editFileAspect}
                  onChange={setEditFileAspect}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50">
                    <UploadCloud className="h-4 w-4 text-[#2563EB]" />
                    Agregar archivos (PDF, imágenes, Word...)
                    <input
                      type="file"
                      multiple
                      accept=".pdf,.jpg,.jpeg,.png,.webp,.docx,.xlsx,.pptx,.txt"
                      className="hidden"
                      onChange={(e) => {
                        const selected = Array.from(e.target.files || []);
                        if (selected.length === 0) return;
                        setEditFiles((prev) => [...prev, ...selected]);
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
                {editFiles.length > 0 && (
                  <div className="space-y-1.5">
                    {editFiles.map((f, idx) => (
                      <div
                        key={`${f.name}-${idx}`}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[#BAE6FD] bg-[#EFF6FF]/60 px-3 py-1.5 text-xs"
                      >
                        <span className="truncate font-medium text-[#2563EB]">
                          Nuevo: {f.name} ({formatBytes(f.size)})
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setEditFiles((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="text-slate-500 hover:text-red-600"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {editing.externalUrl !== null && (
                <div>
                  <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                    URL del enlace
                  </label>
                  <input
                    type="url"
                    required
                    value={editExternalUrl}
                    onChange={(e) => setEditExternalUrl(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
              )}
              <div>
                <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                  Título
                </label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                  Descripción
                </label>
                <textarea
                  rows={2}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                    Categoría (opcional)
                  </label>
                  <input
                    type="text"
                    list="resource-categories-list"
                    placeholder="Ej. Tabla Excel, Historia en PDF, Imagen..."
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                    Herramienta asociada (opcional)
                  </label>
                  <select
                    value={editToolId}
                    onChange={(e) => setEditToolId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                  >
                    <option value="">Sin herramienta</option>
                    {tools.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                  Sección de Nivel
                </label>
                <select
                  value={editLevelId}
                  onChange={(e) => setEditLevelId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                >
                  <option value="">Sin asignar a nivel</option>
                  {levels.map((lv) => (
                    <option key={lv.id} value={lv.id}>
                      {lv.course.title} — {lv.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                  Lección asociada
                </label>
                <select
                  value={editLessonId}
                  onChange={(e) => setEditLessonId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                >
                  <option value="">Sin asociar</option>
                  {lessons.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.title}
                    </option>
                  ))}
                </select>
              </div>

              {usageGuideSection}

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
                >
                  {savingEdit ? "Guardando..." : "Guardar cambios"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <datalist id="resource-categories-list">
        {SUGGESTED_RESOURCE_CATEGORIES.map((cat) => (
          <option key={cat} value={cat} />
        ))}
      </datalist>
    </div>
  );
}
