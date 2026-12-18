import {
  BookOpen,
  CheckCircle2,
  Clock,
  FileEdit,
  FileText,
  FolderOpen,
  Layers,
  ListTree,
  Plus,
} from "lucide-react";
import Link from "next/link";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatBytes, formatDateCL } from "@/lib/utils";
import { getAdminDashboardStats } from "@/server/repositories/admin-dashboard";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const stats = await getAdminDashboardStats();

  const cards = [
    {
      label: "Capacitaciones",
      value: stats.counts.courses,
      icon: BookOpen,
      href: "/admin/courses",
    },
    {
      label: "Niveles",
      value: stats.counts.levels,
      icon: Layers,
      href: "/admin/levels",
    },
    {
      label: "Temas",
      value: stats.counts.topics,
      icon: ListTree,
      href: "/admin/topics",
    },
    {
      label: "Lecciones",
      value: stats.counts.lessons,
      icon: FileText,
      href: "/admin/lessons",
    },
    {
      label: "Recursos",
      value: stats.counts.resources,
      icon: FolderOpen,
      href: "/admin/resources",
    },
    {
      label: "Publicados",
      value: stats.counts.published,
      icon: CheckCircle2,
      href: "/admin/lessons",
    },
    {
      label: "En borrador",
      value: stats.counts.draft,
      icon: FileEdit,
      href: "/admin/lessons",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">Dashboard</h1>
          <p className="text-sm text-[#64748B]">
            Resumen general de capacitaciones, lecciones y materiales en AiCap.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/admin/courses?new=1"
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#0F172A] shadow-sm ring-1 ring-slate-200 transition-colors hover:bg-slate-50"
          >
            <Plus className="h-4 w-4 text-[#2563EB]" />
            Crear capacitación
          </Link>
          <Link
            href="/admin/lessons?new=1"
            className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#1D4ED8]"
          >
            <Plus className="h-4 w-4" />
            Crear lección
          </Link>
        </div>
      </div>

      {/* Indicators */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              href={card.href}
              className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-all hover:border-[#BAE6FD] hover:shadow-md"
            >
              <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB] transition-colors group-hover:bg-[#2563EB] group-hover:text-white">
                <Icon className="h-4 w-4" />
              </div>
              <p className="text-2xl font-bold text-[#0F172A]">{card.value}</p>
              <p className="text-xs font-medium text-[#64748B]">{card.label}</p>
            </Link>
          );
        })}
      </div>

      {/* Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-[#0F172A]">
              Últimas lecciones actualizadas
            </h2>
            <Link
              href="/admin/lessons"
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              Ver todas
            </Link>
          </div>
          {stats.recentLessons.length === 0 ? (
            <p className="text-sm text-[#64748B]">Aún no hay lecciones creadas.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {stats.recentLessons.map((lesson) => (
                <li
                  key={lesson.id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#0F172A]">
                      {lesson.title}
                    </p>
                    <p className="truncate text-xs text-[#64748B]">
                      {lesson.topic.level.course.title} ·{" "}
                      {lesson.topic.level.title} · {lesson.topic.title}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <StatusBadge status={lesson.status} />
                    <span className="hidden items-center gap-1 text-xs text-[#64748B] sm:inline-flex">
                      <Clock className="h-3 w-3" />
                      {formatDateCL(lesson.updatedAt)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0F172A]">
                Capacitaciones recientes
              </h2>
              <Link
                href="/admin/courses"
                className="text-xs font-semibold text-[#2563EB] hover:underline"
              >
                Gestionar
              </Link>
            </div>
            {stats.recentCourses.length === 0 ? (
              <p className="text-sm text-[#64748B]">Sin capacitaciones aún.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {stats.recentCourses.map((course) => (
                  <li
                    key={course.id}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <span className="truncate text-sm font-medium text-[#0F172A]">
                      {course.title}
                    </span>
                    <StatusBadge status={course.status} />
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0F172A]">
                Últimos recursos subidos
              </h2>
              <Link
                href="/admin/resources"
                className="text-xs font-semibold text-[#2563EB] hover:underline"
              >
                Biblioteca
              </Link>
            </div>
            {stats.recentResources.length === 0 ? (
              <p className="text-sm text-[#64748B]">
                Aún no se han subido archivos adjuntos.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {stats.recentResources.map((res) => (
                  <li
                    key={res.id}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <span className="truncate text-sm font-medium text-[#0F172A]">
                      {res.title}
                    </span>
                    <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium uppercase text-slate-600">
                      {res.extension} · {formatBytes(res.fileSize)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
