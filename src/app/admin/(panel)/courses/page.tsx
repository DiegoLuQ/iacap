"use client";

import {
  Check,
  Edit2,
  Eye,
  EyeOff,
  ImagePlus,
  Plus,
  Search,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  ImageAspectSelector,
  type ImageAspectOption,
} from "@/components/ui/ImageAspectSelector";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { slugify } from "@/lib/utils";

interface CourseCategoryItem {
  id: string;
  name: string;
  slug: string;
  _count?: { courses: number };
}

interface CourseItem {
  id: string;
  title: string;
  slug: string;
  description: string;
  coverImage: string | null;
  status: "DRAFT" | "PUBLISHED";
  position: number;
  categories?: { id: string; name: string; slug: string }[];
  _count?: { levels: number };
}

export default function AdminCoursesPage() {
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [categories, setCategories] = useState<CourseCategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CourseItem | null>(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [description, setDescription] = useState("");
  const [coverImage, setCoverImage] = useState("");
  const [coverAspect, setCoverAspect] = useState<ImageAspectOption>("1:1");
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED">("DRAFT");
  const [position, setPosition] = useState(1);
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  const loadCourses = useCallback(async () => {
    try {
      const [coursesRes, catRes] = await Promise.all([
        fetch(`/api/admin/courses?q=${encodeURIComponent(search)}`),
        fetch("/api/admin/course-categories"),
      ]);
      const data = await coursesRes.json();
      const catData = await catRes.json();
      if (!coursesRes.ok) throw new Error(data.error || "Error al cargar cursos.");
      setCourses(data.courses || []);
      if (catRes.ok) {
        setCategories(catData.categories || []);
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error de red.");
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadCourses();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadCourses]);

  function openCreate() {
    setEditing(null);
    setTitle("");
    setSlug("");
    setSlugTouched(false);
    setDescription("");
    setCoverImage("");
    setSelectedCategoryIds([]);
    setNewCategoryName("");
    setStatus("DRAFT");
    setPosition(courses.length + 1);
    setModalOpen(true);
  }

  function openEdit(c: CourseItem) {
    setEditing(c);
    setTitle(c.title);
    setSlug(c.slug);
    setSlugTouched(true);
    setDescription(c.description);
    setCoverImage(c.coverImage || "");
    setSelectedCategoryIds(c.categories?.map((cat) => cat.id) || []);
    setNewCategoryName("");
    setStatus(c.status);
    setPosition(c.position);
    setModalOpen(true);
  }

  function toggleCategory(catId: string) {
    setSelectedCategoryIds((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  }

  async function handleCreateCategory() {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    setCreatingCategory(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/course-categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo crear la categoría.");
      setCategories((prev) =>
        [...prev, data.category].sort((a, b) => a.name.localeCompare(b.name))
      );
      setSelectedCategoryIds((prev) => [...prev, data.category.id]);
      setNewCategoryName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al crear categoría.");
    } finally {
      setCreatingCategory(false);
    }
  }

  async function handleDeleteCategory(cat: CourseCategoryItem) {
    if (!window.confirm(`¿Eliminar la categoría "${cat.name}" de la tabla?`)) return;
    const res = await fetch(`/api/admin/course-categories/${cat.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setCategories((prev) => prev.filter((c) => c.id !== cat.id));
      setSelectedCategoryIds((prev) => prev.filter((id) => id !== cat.id));
    }
  }

  async function handleCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("target", "courses");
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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        title,
        slug,
        description,
        coverImage: coverImage || null,
        categoryIds: selectedCategoryIds,
        status,
        position: Number(position),
      };
      const res = await fetch(
        editing ? `/api/admin/courses/${editing.id}` : "/api/admin/courses",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo guardar.");
      setModalOpen(false);
      await loadCourses();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al guardar.");
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(c: CourseItem) {
    const nextStatus = c.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    const res = await fetch(`/api/admin/courses/${c.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) await loadCourses();
  }

  async function handleDelete(c: CourseItem) {
    if (
      !window.confirm(
        `¿Seguro que deseas eliminar la capacitación "${c.title}"?`
      )
    ) {
      return;
    }
    setError(null);
    const res = await fetch(`/api/admin/courses/${c.id}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "No se pudo eliminar.");
      return;
    }
    await loadCourses();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">Capacitaciones</h1>
          <p className="text-sm text-[#64748B]">
            Administra los cursos principales publicados en AiCap.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#1D4ED8]"
        >
          <Plus className="h-4 w-4" />
          Nueva capacitación
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nombre..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#BAE6FD]"
        />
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
                <th className="px-5 py-3.5">Capacitación</th>
                <th className="px-5 py-3.5">Slug</th>
                <th className="px-5 py-3.5">Niveles</th>
                <th className="px-5 py-3.5">Posición</th>
                <th className="px-5 py-3.5">Estado</th>
                <th className="px-5 py-3.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-[#64748B]">
                    Cargando capacitaciones...
                  </td>
                </tr>
              ) : courses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-[#64748B]">
                    No se encontraron capacitaciones.
                  </td>
                </tr>
              ) : (
                courses.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-[#0F172A]">{c.title}</p>
                      <p className="line-clamp-1 text-xs text-[#64748B]">
                        {c.description}
                      </p>
                      {c.categories && c.categories.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {c.categories.map((cat) => (
                            <span
                              key={cat.id}
                              className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-semibold text-[#2563EB]"
                            >
                              <Tag className="h-2.5 w-2.5" />
                              {cat.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-4 font-mono text-xs text-[#64748B]">
                      {c.slug}
                    </td>
                    <td className="px-5 py-4 text-[#0F172A]">
                      {c._count?.levels ?? 0}
                    </td>
                    <td className="px-5 py-4 text-[#0F172A]">{c.position}</td>
                    <td className="px-5 py-4">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => togglePublish(c)}
                          title={
                            c.status === "PUBLISHED" ? "Despublicar" : "Publicar"
                          }
                          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-[#2563EB]"
                        >
                          {c.status === "PUBLISHED" ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(c)}
                          title="Editar"
                          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-[#2563EB]"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(c)}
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

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#0F172A]">
                {editing ? "Editar capacitación" : "Nueva capacitación"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                  Nombre de la capacitación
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
                  Slug (URL amigable)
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

              <div>
                <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                  Imagen de portada (opcional)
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
                      ? "Subiendo..."
                      : coverImage
                      ? "Reemplazar imagen"
                      : "Subir imagen"}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={handleCoverUpload}
                    />
                  </label>
                  {coverImage && (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={coverImage}
                        alt="Portada"
                        className="h-12 w-12 rounded-lg border border-slate-200 object-contain bg-[#050E26]"
                      />
                      <button
                        type="button"
                        onClick={handleRemoveCover}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Eliminar
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4">
                <label className="flex items-center gap-1.5 text-sm font-medium text-[#0F172A]">
                  <Tag className="h-4 w-4 text-[#2563EB]" />
                  Categorías / Etiquetas (qué se va a enseñar)
                </label>

                {categories.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {categories.map((cat) => {
                      const selected = selectedCategoryIds.includes(cat.id);
                      return (
                        <div
                          key={cat.id}
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors ${
                            selected
                              ? "border-[#2563EB] bg-[#2563EB] text-white"
                              : "border-slate-200 bg-white text-[#0F172A] hover:border-[#BAE6FD] hover:bg-[#EFF6FF]"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => toggleCategory(cat.id)}
                            className="inline-flex items-center gap-1"
                          >
                            {selected && <Check className="h-3 w-3" />}
                            <span>{cat.name}</span>
                          </button>
                          <button
                            type="button"
                            title={`Eliminar "${cat.name}" de la tabla`}
                            onClick={() => handleDeleteCategory(cat)}
                            className={`ml-0.5 rounded-full p-0.5 transition-colors ${
                              selected
                                ? "hover:bg-white/20 text-white/80 hover:text-white"
                                : "hover:bg-red-50 text-slate-400 hover:text-red-600"
                            }`}
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-[#64748B]">
                    Aún no hay categorías creadas. Agrega la primera abajo para tenerla disponible en todas tus capacitaciones.
                  </p>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        void handleCreateCategory();
                      }
                    }}
                    placeholder="Nueva categoría (ej. ChatGPT, Prompts, Automatización)..."
                    className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs focus:border-[#2563EB] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={creatingCategory || !newCategoryName.trim()}
                    onClick={handleCreateCategory}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Agregar
                  </button>
                </div>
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
    </div>
  );
}
