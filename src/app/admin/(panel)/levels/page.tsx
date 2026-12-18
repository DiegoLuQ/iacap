"use client";

import { Edit2, Eye, EyeOff, Plus, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { slugify } from "@/lib/utils";

interface CourseOption {
  id: string;
  title: string;
}

interface LevelItem {
  id: string;
  courseId: string;
  title: string;
  slug: string;
  description: string;
  position: number;
  status: "DRAFT" | "PUBLISHED";
  course: CourseOption;
  _count?: { topics: number };
}

export default function AdminLevelsPage() {
  const [levels, setLevels] = useState<LevelItem[]>([]);
  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [filterCourseId, setFilterCourseId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<LevelItem | null>(null);
  const [courseId, setCourseId] = useState("");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED">("DRAFT");
  const [position, setPosition] = useState(1);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [levelsRes, coursesRes] = await Promise.all([
        fetch(
          `/api/admin/levels${
            filterCourseId ? `?courseId=${filterCourseId}` : ""
          }`
        ),
        fetch("/api/admin/courses?limit=50"),
      ]);
      const levelsData = await levelsRes.json();
      const coursesData = await coursesRes.json();
      if (!levelsRes.ok) throw new Error(levelsData.error);
      setLevels(levelsData.levels || []);
      setCourses(coursesData.courses || []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cargar niveles.");
    } finally {
      setLoading(false);
    }
  }, [filterCourseId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  function openCreate() {
    setEditing(null);
    setCourseId(filterCourseId || courses[0]?.id || "");
    setTitle("");
    setSlug("");
    setSlugTouched(false);
    setDescription("");
    setStatus("DRAFT");
    setPosition(levels.length + 1);
    setModalOpen(true);
  }

  function openEdit(l: LevelItem) {
    setEditing(l);
    setCourseId(l.courseId);
    setTitle(l.title);
    setSlug(l.slug);
    setSlugTouched(true);
    setDescription(l.description);
    setStatus(l.status);
    setPosition(l.position);
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(
        editing ? `/api/admin/levels/${editing.id}` : "/api/admin/levels",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            courseId,
            title,
            slug,
            description,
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

  async function togglePublish(l: LevelItem) {
    const nextStatus = l.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    const res = await fetch(`/api/admin/levels/${l.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) await loadData();
  }

  async function handleDelete(l: LevelItem) {
    if (!window.confirm(`¿Eliminar el nivel "${l.title}"?`)) return;
    setError(null);
    const res = await fetch(`/api/admin/levels/${l.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "No se pudo eliminar.");
      return;
    }
    await loadData();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">Niveles</h1>
          <p className="text-sm text-[#64748B]">
            Organiza cada capacitación en niveles progresivos (ej. Básico,
            Intermedio, Avanzado).
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          disabled={courses.length === 0}
          className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#1D4ED8] disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Nuevo nivel
        </button>
      </div>

      <div className="max-w-xs">
        <select
          value={filterCourseId}
          onChange={(e) => setFilterCourseId(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-[#2563EB] focus:outline-none"
        >
          <option value="">Todas las capacitaciones</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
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
                <th className="px-5 py-3.5">Nivel</th>
                <th className="px-5 py-3.5">Capacitación</th>
                <th className="px-5 py-3.5">Temas</th>
                <th className="px-5 py-3.5">Orden</th>
                <th className="px-5 py-3.5">Estado</th>
                <th className="px-5 py-3.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-[#64748B]">
                    Cargando niveles...
                  </td>
                </tr>
              ) : levels.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-[#64748B]">
                    No hay niveles registrados.
                  </td>
                </tr>
              ) : (
                levels.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-[#0F172A]">{l.title}</p>
                      <p className="line-clamp-1 text-xs text-[#64748B]">
                        {l.description}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-[#0F172A]">{l.course.title}</td>
                    <td className="px-5 py-4 text-[#0F172A]">
                      {l._count?.topics ?? 0}
                    </td>
                    <td className="px-5 py-4 text-[#0F172A]">{l.position}</td>
                    <td className="px-5 py-4">
                      <StatusBadge status={l.status} />
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => togglePublish(l)}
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
                          onClick={() => openEdit(l)}
                          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-[#2563EB]"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(l)}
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

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#0F172A]">
                {editing ? "Editar nivel" : "Nuevo nivel"}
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
                  Capacitación
                </label>
                <select
                  required
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                  Nombre del nivel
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
