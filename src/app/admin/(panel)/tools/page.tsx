"use client";

import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardCopy,
  Edit2,
  ExternalLink,
  Eye,
  EyeOff,
  FileJson,
  ImagePlus,
  Layers,
  Plus,
  Search,
  Trash2,
  Video,
  Wrench,
  X,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { TiptapEditor } from "@/components/editor/TiptapEditor";
import {
  ImageAspectSelector,
  type ImageAspectOption,
} from "@/components/ui/ImageAspectSelector";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { slugify } from "@/lib/utils";

interface ToolItem {
  id: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  howToUse: string | null;
  url: string;
  imageUrl: string | null;
  videoUrl: string | null;
  images: string[] | null;
  content: Record<string, unknown> | null;
  status: "DRAFT" | "PUBLISHED";
  position: number;
  resources?: { id: string }[];
  levels?: { id: string; title: string }[];
}

interface AvailableLevel {
  id: string;
  title: string;
  course?: { title: string };
}

interface AvailableResource {
  id: string;
  title: string;
  category: string | null;
  extension: string;
  externalUrl: string | null;
}

const DEFAULT_TOOL_DOC: Record<string, unknown> = {
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text: "" }] }],
};

const TOOL_JSON_TEMPLATE = {
  _instrucciones:
    "Plantilla AiCap para Herramientas con página dedicada. Puedes incluir hasta 3 URLs en 'images' y contenido enriquecido Tiptap JSON en 'content'. Incluye 'toolId' para actualizar una existente o quítalo para crear una nueva.",
  name: "Claude",
  slug: "claude",
  category: "Asistente de IA",
  description:
    "Asistente de Inteligencia Artificial ideal para redactar textos institucionales en español natural y analizar documentos PDF extensos.",
  howToUse:
    "Sube un reglamento o acta en PDF y pídele un resumen por puntos clave o preguntas de comprensión.",
  url: "https://claude.ai",
  imageUrl: "",
  videoUrl: "",
  images: [],
  content: {
    type: "doc",
    content: [
      {
        type: "heading",
        attrs: { level: 2 },
        content: [{ type: "text", text: "¿Para qué sirve en el establecimiento?" }],
      },
      {
        type: "paragraph",
        content: [
          {
            type: "text",
            text: "Claude destaca por su redacción clara en español y su capacidad para analizar documentos extensos como reglamentos internos, actas y planificaciones.",
          },
        ],
      },
      {
        type: "heading",
        attrs: { level: 3 },
        content: [{ type: "text", text: "Ejemplos de uso práctico" }],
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
                  {
                    type: "text",
                    text: "Resumir circulares o documentos PDF largos en 5 puntos clave.",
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
                  {
                    type: "text",
                    text: "Redactar comunicaciones formales para apoderados y docentes.",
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
                text: "Tip: Revisa siempre la respuesta generada antes de enviarla oficialmente.",
              },
            ],
          },
        ],
      },
    ],
  },
  status: "PUBLISHED",
  position: 1,
};

export default function AdminToolsPage() {
  const [tools, setTools] = useState<ToolItem[]>([]);
  const [availableResources, setAvailableResources] = useState<
    AvailableResource[]
  >([]);
  const [availableLevels, setAvailableLevels] = useState<AvailableLevel[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Create/Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ToolItem | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [category, setCategory] = useState("Asistente de IA");
  const [description, setDescription] = useState("");
  const [howToUse, setHowToUse] = useState("");
  const [url, setUrl] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageAspect, setImageAspect] = useState<ImageAspectOption>("original");
  const [galleryAspect, setGalleryAspect] = useState<ImageAspectOption>("16:9");
  const [videoUrl, setVideoUrl] = useState("");
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [videoOptInfo, setVideoOptInfo] = useState<string | null>(null);
  const [showContentEditor, setShowContentEditor] = useState(false);
  const [images, setImages] = useState<string[]>([]);
  const [galleryUrlInput, setGalleryUrlInput] = useState("");
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [content, setContent] =
    useState<Record<string, unknown>>(DEFAULT_TOOL_DOC);
  const [selectedResourceIds, setSelectedResourceIds] = useState<string[]>([]);
  const [selectedLevelIds, setSelectedLevelIds] = useState<string[]>([]);
  const [resourceSearch, setResourceSearch] = useState("");
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED">("PUBLISHED");
  const [position, setPosition] = useState(1);
  const [saving, setSaving] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);

  // JSON copy & import state
  const [copiedTemplate, setCopiedTemplate] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [importJsonText, setImportJsonText] = useState("");
  const [importError, setImportError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [toolsRes, resRes, levelsRes] = await Promise.all([
        fetch(`/api/admin/tools?q=${encodeURIComponent(search)}`),
        fetch("/api/admin/resources?limit=50"),
        fetch("/api/admin/levels?limit=100"),
      ]);
      const data = await toolsRes.json();
      const resData = await resRes.json();
      const levelsData = await levelsRes.json();
      if (!toolsRes.ok) throw new Error(data.error);
      setTools(data.tools || []);
      setAvailableResources(resData.resources || []);
      if (levelsRes.ok) {
        setAvailableLevels(levelsData.levels || []);
      }
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al cargar herramientas."
      );
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  function openCreate() {
    setEditing(null);
    setName("");
    setSlug("");
    setSlugTouched(false);
    setCategory("Asistente de IA");
    setDescription("");
    setHowToUse("");
    setUrl("");
    setImageUrl("");
    setVideoUrl("");
    setVideoOptInfo(null);
    setShowContentEditor(false);
    setImages([]);
    setGalleryUrlInput("");
    setContent(DEFAULT_TOOL_DOC);
    setSelectedResourceIds([]);
    setSelectedLevelIds([]);
    setResourceSearch("");
    setStatus("PUBLISHED");
    setPosition(tools.length + 1);
    setModalOpen(true);
  }

  function openEdit(t: ToolItem) {
    setEditing(t);
    setName(t.name);
    setSlug(t.slug);
    setSlugTouched(true);
    setCategory(t.category);
    setDescription(t.description);
    setHowToUse(t.howToUse || "");
    setUrl(t.url);
    setImageUrl(t.imageUrl || "");
    setVideoUrl(t.videoUrl || "");
    setVideoOptInfo(null);
    setShowContentEditor(false);
    setImages(Array.isArray(t.images) ? t.images : []);
    setGalleryUrlInput("");
    setContent(t.content || DEFAULT_TOOL_DOC);
    setSelectedResourceIds(t.resources?.map((r) => r.id) || []);
    setSelectedLevelIds(t.levels?.map((l) => l.id) || []);
    setResourceSearch("");
    setStatus(t.status);
    setPosition(t.position);
    setModalOpen(true);
  }

  async function handleGalleryUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || images.length >= 3) return;
    setUploadingGallery(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("target", "courses");
      fd.append("aspectRatio", galleryAspect);
      const res = await fetch("/api/admin/uploads/image", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo subir foto.");
      setImages((prev) => [...prev, data.url].slice(0, 3));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al subir foto.");
    } finally {
      setUploadingGallery(false);
    }
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("target", "courses");
      fd.append("aspectRatio", imageAspect);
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
      setUploadingImg(false);
    }
  }

  async function handleRemoveToolImage() {
    if (imageUrl) {
      await fetch("/api/admin/uploads/image", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: imageUrl }),
      });
      setImageUrl("");
    }
  }

  async function handleVideoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingVideo(true);
    setVideoOptInfo(null);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      if (videoUrl) fd.append("previousUrl", videoUrl);
      const res = await fetch("/api/admin/uploads/video", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo subir el video.");
      setVideoUrl(data.url);
      if (data.optimized && data.originalSizeBytes && data.sizeBytes) {
        const origMb = (data.originalSizeBytes / (1024 * 1024)).toFixed(1);
        const optMb = (data.sizeBytes / (1024 * 1024)).toFixed(1);
        setVideoOptInfo(`Video optimizado a MP4 (${origMb} MB → ${optMb} MB).`);
      } else {
        setVideoOptInfo("Video subido correctamente.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al subir el video.");
    } finally {
      setUploadingVideo(false);
    }
  }

  async function handleRemoveToolVideo() {
    if (videoUrl) {
      await fetch("/api/admin/uploads/video", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: videoUrl }),
      });
      setVideoUrl("");
      setVideoOptInfo(null);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        name,
        slug,
        category,
        description,
        howToUse: howToUse || null,
        url,
        imageUrl: imageUrl || null,
        videoUrl: videoUrl || null,
        images: images.length > 0 ? images : null,
        content,
        resourceIds: selectedResourceIds,
        levelIds: selectedLevelIds,
        status,
        position: Number(position),
      };
      const res = await fetch(
        editing ? `/api/admin/tools/${editing.id}` : "/api/admin/tools",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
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

  async function togglePublish(t: ToolItem) {
    const nextStatus = t.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    const res = await fetch(`/api/admin/tools/${t.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) await loadData();
  }

  async function handleDelete(t: ToolItem) {
    if (!window.confirm(`¿Eliminar la herramienta "${t.name}"?`)) return;
    const res = await fetch(`/api/admin/tools/${t.id}`, { method: "DELETE" });
    if (res.ok) await loadData();
  }

  async function handleCopyTemplate() {
    const formatted = JSON.stringify(TOOL_JSON_TEMPLATE, null, 2);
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

  async function handleCopyToolJson(t: ToolItem) {
    try {
      const res = await fetch(`/api/admin/tools/${t.id}/export`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      const formatted = JSON.stringify(data, null, 2);
      try {
        await navigator.clipboard.writeText(formatted);
        setCopiedId(t.id);
        setSuccessMsg(`JSON de "${t.name}" copiado al portapapeles.`);
        setTimeout(() => setCopiedId(null), 3000);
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
      setImportError("El texto pegado no es un JSON válido.");
      return;
    }

    setImporting(true);
    try {
      const res = await fetch("/api/admin/tools/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsedJson),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo importar.");

      setImportOpen(false);
      setSuccessMsg(
        data.mode === "updated"
          ? `Herramienta "${data.tool.name}" actualizada.`
          : `Herramienta "${data.tool.name}" creada.`
      );
      await loadData();
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : "Error al importar JSON."
      );
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">Herramientas</h1>
          <p className="text-sm text-[#64748B]">
            Directorio independiente de plataformas de IA y utilidades digitales
            mostradas en el catálogo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleCopyTemplate}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-white px-3.5 py-2.5 text-sm font-semibold text-[#0F172A] shadow-sm ring-1 ring-slate-200 hover:bg-slate-50"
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
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-[#EFF6FF] px-3.5 py-2.5 text-sm font-semibold text-[#2563EB] ring-1 ring-[#BAE6FD] hover:bg-[#BAE6FD]/40"
          >
            <FileJson className="h-4 w-4" />
            Pegar JSON
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#1D4ED8]"
          >
            <Plus className="h-4 w-4" />
            Nueva herramienta
          </button>
        </div>
      </div>

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nombre o categoría..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-[#2563EB] focus:outline-none"
        />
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
                <th className="px-5 py-3.5">Herramienta</th>
                <th className="px-5 py-3.5">Categoría</th>
                <th className="px-5 py-3.5">Enlace</th>
                <th className="px-5 py-3.5">Orden</th>
                <th className="px-5 py-3.5">Estado</th>
                <th className="px-5 py-3.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-[#64748B]">
                    Cargando herramientas...
                  </td>
                </tr>
              ) : tools.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-[#64748B]">
                    Aún no hay herramientas registradas.
                  </td>
                </tr>
              ) : (
                tools.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
                          <Wrench className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#0F172A]">
                            {t.name}
                          </p>
                          <p className="line-clamp-1 text-xs text-[#64748B]">
                            {t.description}
                          </p>
                          {t.levels && t.levels.length > 0 && (
                            <div className="mt-1 flex flex-wrap gap-1">
                              {t.levels.map((lvl) => (
                                <span
                                  key={lvl.id}
                                  className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-[#475569]"
                                >
                                  <Layers className="h-2.5 w-2.5 text-[#2563EB]" />
                                  {lvl.title}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className="rounded-md bg-[#EFF6FF] px-2.5 py-0.5 text-xs font-semibold text-[#2563EB]">
                        {t.category}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <a
                        href={t.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:underline"
                      >
                        Abrir <ExternalLink className="h-3 w-3" />
                      </a>
                    </td>
                    <td className="px-5 py-4 text-[#0F172A]">{t.position}</td>
                    <td className="px-5 py-4">
                      <StatusBadge status={t.status} />
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => handleCopyToolJson(t)}
                          title="Copiar JSON de esta herramienta"
                          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-[#2563EB]"
                        >
                          {copiedId === t.id ? (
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
          <div className="max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#0F172A]">
                {editing ? "Editar herramienta" : "Nueva herramienta"}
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
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                    Nombre
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (!slugTouched) setSlug(slugify(e.target.value));
                    }}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                    Categoría
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Asistente de IA"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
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
                  URL oficial
                </label>
                <input
                  type="url"
                  required
                  placeholder="https://..."
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                />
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

              <div>
                <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                  Cómo usarla / qué hacer (opcional)
                </label>
                <textarea
                  rows={2}
                  value={howToUse}
                  onChange={(e) => setHowToUse(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                  Imagen (opcional, se optimiza a WebP)
                </label>
                <div className="mb-2">
                  <ImageAspectSelector
                    value={imageAspect}
                    onChange={setImageAspect}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-100">
                    <ImagePlus className="h-4 w-4 text-[#2563EB]" />
                    {uploadingImg
                      ? "Optimizando..."
                      : imageUrl
                      ? "Reemplazar imagen"
                      : "Subir imagen"}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={handleImageUpload}
                    />
                  </label>
                  <input
                    type="text"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="o pega URL..."
                    className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#2563EB] focus:outline-none"
                  />
                  {imageUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveToolImage}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Eliminar
                    </button>
                  )}
                </div>
              </div>

              {/* Up to 3 optional gallery photos */}
              <div className="space-y-2 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4">
                <label className="block text-sm font-medium text-[#0F172A]">
                  Galería de fotos de la página dedicada (hasta 3, optimizadas a WebP)
                </label>
                <ImageAspectSelector
                  value={galleryAspect}
                  onChange={setGalleryAspect}
                />
                {images.length < 3 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-50">
                      <ImagePlus className="h-3.5 w-3.5 text-[#2563EB]" />
                      {uploadingGallery ? "Optimizando..." : "Subir foto"}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={handleGalleryUpload}
                      />
                    </label>
                    <input
                      type="url"
                      placeholder="o pega URL de foto y presiona +"
                      value={galleryUrlInput}
                      onChange={(e) => setGalleryUrlInput(e.target.value)}
                      className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs focus:border-[#2563EB] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!galleryUrlInput.trim() || images.length >= 3) return;
                        setImages((prev) =>
                          [...prev, galleryUrlInput.trim()].slice(0, 3)
                        );
                        setGalleryUrlInput("");
                      }}
                      className="rounded-xl bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                    >
                      +
                    </button>
                  </div>
                )}
                {images.length > 0 && (
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    {images.map((imgUrl, idx) => (
                      <div
                        key={idx}
                        className="relative h-16 w-28 overflow-hidden rounded-lg border border-slate-200 bg-white"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={imgUrl}
                          alt={`Foto ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setImages((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="absolute right-1 top-1 rounded-full bg-slate-900/75 p-0.5 text-white"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Video tutorial section */}
              <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4">
                <label className="block text-sm font-medium text-[#0F172A]">
                  Video tutorial de uso (opcional, optimizado automáticamente a MP4)
                </label>
                {videoUrl && (
                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-black">
                    {videoUrl.startsWith("/api/media/") ||
                    /\.(mp4|webm)(\?|$)/i.test(videoUrl) ? (
                      <video
                        src={videoUrl}
                        controls
                        className="max-h-56 w-full"
                      />
                    ) : (
                      <div className="bg-white px-3 py-2 text-xs text-[#2563EB] truncate">
                        Enlace de video: {videoUrl}
                      </div>
                    )}
                  </div>
                )}
                {videoOptInfo && (
                  <p className="text-xs font-medium text-emerald-700">
                    {videoOptInfo}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50">
                    <Video className="h-4 w-4 text-[#2563EB]" />
                    {uploadingVideo
                      ? "Optimizando y subiendo..."
                      : videoUrl
                      ? "Reemplazar video"
                      : "Subir video"}
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov,.m4v"
                      className="hidden"
                      disabled={uploadingVideo}
                      onChange={handleVideoUpload}
                    />
                  </label>
                  <input
                    type="text"
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    placeholder="o pega URL de YouTube, Vimeo o MP4..."
                    className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-[#2563EB] focus:outline-none"
                  />
                  {videoUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveToolVideo}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Eliminar
                    </button>
                  )}
                </div>
              </div>

              {/* Collapsible rich content editor */}
              <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC]">
                <button
                  type="button"
                  onClick={() => setShowContentEditor((prev) => !prev)}
                  className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-medium text-[#0F172A] hover:bg-slate-100/70 rounded-2xl"
                >
                  <span>Contenido detallado de la página (opcional)</span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB]">
                    {showContentEditor ? "Ocultar" : "Expandir"}
                    {showContentEditor ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </span>
                </button>
                {showContentEditor && (
                  <div className="border-t border-slate-200 p-4">
                    <TiptapEditor
                      key={editing?.id ?? "new-tool"}
                      value={content}
                      onChange={setContent}
                    />
                  </div>
                )}
              </div>

              {/* Assign to Levels */}
              <div className="space-y-2 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4">
                <label className="flex items-center gap-1.5 text-sm font-medium text-[#0F172A]">
                  <Layers className="h-4 w-4 text-[#2563EB]" />
                  Niveles donde se mostrará esta herramienta (opcional)
                </label>
                {availableLevels.length === 0 ? (
                  <p className="text-xs text-[#64748B]">
                    No hay niveles creados aún.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {availableLevels.map((lvl) => {
                      const selected = selectedLevelIds.includes(lvl.id);
                      return (
                        <button
                          key={lvl.id}
                          type="button"
                          onClick={() =>
                            setSelectedLevelIds((prev) =>
                              prev.includes(lvl.id)
                                ? prev.filter((id) => id !== lvl.id)
                                : [...prev, lvl.id]
                            )
                          }
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                            selected
                              ? "border-[#2563EB] bg-[#2563EB] text-white"
                              : "border-slate-200 bg-white text-[#0F172A] hover:border-[#BAE6FD] hover:bg-[#EFF6FF]"
                          }`}
                        >
                          {selected && <Check className="h-3 w-3" />}
                          <span>
                            {lvl.title}
                            {lvl.course?.title ? ` · ${lvl.course.title}` : ""}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Attach already-uploaded resources */}
              <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-sm font-medium text-[#0F172A]">
                    Recursos asociados ({selectedResourceIds.length} seleccionados)
                  </label>
                  <input
                    type="text"
                    value={resourceSearch}
                    onChange={(e) => setResourceSearch(e.target.value)}
                    placeholder="Filtrar recursos..."
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs focus:border-[#2563EB] focus:outline-none"
                  />
                </div>

                {selectedResourceIds.length > 0 && (
                  <div className="space-y-1.5 rounded-xl border border-[#BAE6FD] bg-white p-3">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-[#2563EB]">
                      Orden en la página (de arriba hacia abajo)
                    </p>
                    <div className="space-y-1">
                      {selectedResourceIds.map((resId, idx) => {
                        const resObj = availableResources.find(
                          (r) => r.id === resId
                        );
                        return (
                          <div
                            key={resId}
                            className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-[#F8FAFC] px-2.5 py-1.5 text-xs"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-[#2563EB] text-[10px] font-bold text-white">
                                {idx + 1}
                              </span>
                              <span className="truncate font-medium text-[#0F172A]">
                                {resObj?.title || resId}
                              </span>
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                title="Subir"
                                onClick={() =>
                                  setSelectedResourceIds((prev) => {
                                    if (idx === 0) return prev;
                                    const next = [...prev];
                                    [next[idx - 1], next[idx]] = [
                                      next[idx],
                                      next[idx - 1],
                                    ];
                                    return next;
                                  })
                                }
                                className="rounded p-1 text-slate-600 hover:bg-slate-200 disabled:opacity-30"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={
                                  idx === selectedResourceIds.length - 1
                                }
                                title="Bajar"
                                onClick={() =>
                                  setSelectedResourceIds((prev) => {
                                    if (idx >= prev.length - 1) return prev;
                                    const next = [...prev];
                                    [next[idx + 1], next[idx]] = [
                                      next[idx],
                                      next[idx + 1],
                                    ];
                                    return next;
                                  })
                                }
                                className="rounded p-1 text-slate-600 hover:bg-slate-200 disabled:opacity-30"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                title="Quitar"
                                onClick={() =>
                                  setSelectedResourceIds((prev) =>
                                    prev.filter((id) => id !== resId)
                                  )
                                }
                                className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {availableResources.length === 0 ? (
                  <p className="text-xs text-[#64748B]">
                    No hay recursos subidos aún. Puedes subirlos en la sección
                    Recursos.
                  </p>
                ) : (
                  <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
                    {availableResources
                      .filter((r) =>
                        !resourceSearch.trim()
                          ? true
                          : r.title
                              .toLowerCase()
                              .includes(resourceSearch.toLowerCase()) ||
                            (r.category || "")
                              .toLowerCase()
                              .includes(resourceSearch.toLowerCase())
                      )
                      .map((r) => {
                        const checked = selectedResourceIds.includes(r.id);
                        return (
                          <label
                            key={r.id}
                            className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs transition-colors ${
                              checked
                                ? "border-[#2563EB] bg-[#EFF6FF]"
                                : "border-slate-200 bg-white hover:bg-slate-50"
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  setSelectedResourceIds((prev) =>
                                    prev.includes(r.id)
                                      ? prev.filter((id) => id !== r.id)
                                      : [...prev, r.id]
                                  )
                                }
                                className="h-4 w-4 rounded border-slate-300 text-[#2563EB]"
                              />
                              <span className="truncate font-medium text-[#0F172A]">
                                {r.title}
                              </span>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              {r.category && (
                                <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                                  {r.category}
                                </span>
                              )}
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                                {r.externalUrl ? "ENLACE" : r.extension}
                              </span>
                            </div>
                          </label>
                        );
                      })}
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

      {/* Paste / Import JSON Modal */}
      {importOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-[#0F172A]">
                  Importar o Actualizar Herramienta desde JSON
                </h2>
                <p className="text-xs text-[#64748B]">
                  Si el JSON incluye <code>toolId</code>, actualizará esa
                  herramienta; si no, creará una nueva.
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
                        JSON.stringify(TOOL_JSON_TEMPLATE, null, 2)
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
                  placeholder='{ "name": "Claude", "category": "Asistente de IA", "url": "https://claude.ai", ... }'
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
                  {importing ? "Importando..." : "Importar herramienta"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
