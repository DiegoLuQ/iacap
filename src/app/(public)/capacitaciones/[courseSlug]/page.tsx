import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  FileText,
  FolderOpen,
  Layers,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentParticipant } from "@/lib/participant";
import {
  getParticipantPassedLessonIds,
  getPublishedCourseBySlug,
} from "@/server/repositories/public-catalog";

export const dynamic = "force-dynamic";

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ courseSlug: string }>;
}) {
  const { courseSlug } = await params;
  const [course, participant] = await Promise.all([
    getPublishedCourseBySlug(courseSlug),
    getCurrentParticipant(),
  ]);
  if (!course) notFound();

  const allQuizLessonIds = course.levels.flatMap((lvl) =>
    lvl.topics.flatMap((t) =>
      t.lessons
        .filter((l) => Array.isArray(l.miniQuiz) && l.miniQuiz.length > 0)
        .map((l) => l.id)
    )
  );

  const passedIds = await getParticipantPassedLessonIds(
    participant?.id,
    allQuizLessonIds
  );

  const totalQuizzes = allQuizLessonIds.length;
  const completedQuizzes = allQuizLessonIds.filter((id) =>
    passedIds.has(id)
  ).length;
  const overallPct =
    totalQuizzes > 0 ? Math.round((completedQuizzes / totalQuizzes) * 100) : 0;

  const totalLessons = course.levels.reduce(
    (sum, lvl) =>
      sum + lvl.topics.reduce((tSum, t) => tSum + t.lessons.length, 0),
    0
  );
  const uniqueToolIds = new Set(
    course.levels.flatMap((lvl) => lvl.tools.map((tool) => tool.id))
  );
  const totalTools = uniqueToolIds.size;
  const totalResources = course.levels.reduce((sum, lvl) => {
    const lessonResources = lvl.topics.reduce(
      (tSum, t) =>
        tSum +
        t.lessons.reduce((lSum, l) => lSum + l._count.resources, 0),
      0
    );
    return sum + lvl._count.resources + lessonResources;
  }, 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Breadcrumbs */}
      <nav className="mb-6 flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
        <Link href="/" className="hover:text-[#2563EB]">
          Inicio
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href="/capacitaciones" className="hover:text-[#2563EB]">
          Capacitaciones
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-[#0F172A]">{course.title}</span>
      </nav>

      {/* Header Card */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="grid md:grid-cols-3">
          <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden bg-[#EFF6FF]">
            {course.coverImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={course.coverImage}
                alt={course.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-[#EFF6FF]">
                <BookOpen className="h-16 w-16 text-[#38BDF8]" />
              </div>
            )}
          </div>
          <div className="p-6 sm:p-8 md:col-span-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#2563EB]">
              <Layers className="h-3.5 w-3.5" />
              {course.levels.length}{" "}
              {course.levels.length === 1
                ? "nivel disponible"
                : "niveles disponibles"}
            </span>
            <h1 className="mt-4 text-3xl font-extrabold text-[#0F172A]">
              {course.title}
            </h1>
            <p className="mt-3 text-base leading-relaxed text-[#64748B]">
              {course.description}
            </p>

            {/* Summary Metrics */}
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-[#F8FAFC] px-3 py-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
                  <Layers className="h-4 w-4" />
                </span>
                <div className="leading-tight">
                  <p className="text-sm font-bold text-[#0F172A]">
                    {course.levels.length}
                  </p>
                  <p className="text-[11px] font-medium text-[#64748B]">
                    {course.levels.length === 1 ? "Nivel" : "Niveles"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-[#F8FAFC] px-3 py-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
                  <FileText className="h-4 w-4" />
                </span>
                <div className="leading-tight">
                  <p className="text-sm font-bold text-[#0F172A]">
                    {totalLessons}
                  </p>
                  <p className="text-[11px] font-medium text-[#64748B]">
                    {totalLessons === 1 ? "Lección" : "Lecciones"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-[#F8FAFC] px-3 py-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
                  <Wrench className="h-4 w-4" />
                </span>
                <div className="leading-tight">
                  <p className="text-sm font-bold text-[#0F172A]">
                    {totalTools}
                  </p>
                  <p className="text-[11px] font-medium text-[#64748B]">
                    {totalTools === 1 ? "Herramienta" : "Herramientas"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-[#F8FAFC] px-3 py-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
                  <FolderOpen className="h-4 w-4" />
                </span>
                <div className="leading-tight">
                  <p className="text-sm font-bold text-[#0F172A]">
                    {totalResources}
                  </p>
                  <p className="text-[11px] font-medium text-[#64748B]">
                    {totalResources === 1 ? "Recurso" : "Recursos"}
                  </p>
                </div>
              </div>
            </div>

            {/* Overall Progress Bar */}
            {totalQuizzes > 0 && (
              <div className="mt-6 rounded-xl border border-[#BAE6FD] bg-[#EFF6FF]/60 p-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-bold text-[#0F172A]">
                    <CheckCircle2 className="h-4 w-4 text-[#2563EB]" />
                    Tu avance en esta capacitación
                  </span>
                  <span className="font-bold text-[#2563EB]">
                    {overallPct}% ({completedQuizzes} de {totalQuizzes} mini
                    evaluaciones)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-white ring-1 ring-[#BAE6FD]">
                  <div
                    className="h-full rounded-full bg-[#2563EB] transition-all duration-300"
                    style={{ width: `${overallPct}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Levels */}
      <div className="mt-10">
        <h2 className="mb-5 text-xl font-bold text-[#0F172A]">
          Niveles disponibles
        </h2>
        {course.levels.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-[#64748B]">
            Esta capacitación aún no tiene niveles publicados.
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {course.levels.map((level, idx) => {
              const levelQuizIds = level.topics.flatMap((t) =>
                t.lessons
                  .filter(
                    (l) => Array.isArray(l.miniQuiz) && l.miniQuiz.length > 0
                  )
                  .map((l) => l.id)
              );
              const levelDone = levelQuizIds.filter((id) =>
                passedIds.has(id)
              ).length;
              const levelTotal = levelQuizIds.length;
              const levelPct =
                levelTotal > 0 ? Math.round((levelDone / levelTotal) * 100) : 0;
              const levelLessonsCount = level.topics.reduce(
                (sum, t) => sum + t.lessons.length,
                0
              );
              const levelResourcesCount =
                level._count.resources +
                level.topics.reduce(
                  (sum, t) =>
                    sum +
                    t.lessons.reduce((lSum, l) => lSum + l._count.resources, 0),
                  0
                );
              const levelToolsCount = level.tools.length;

              return (
                <div
                  key={level.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:border-[#BAE6FD] hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-block rounded-lg bg-[#EFF6FF] px-2.5 py-1 text-xs font-bold text-[#2563EB]">
                        Nivel {idx + 1}
                      </span>
                      {levelTotal > 0 && (
                        <span className="text-xs font-bold text-[#2563EB]">
                          {levelPct}% ({levelDone}/{levelTotal})
                        </span>
                      )}
                    </div>

                    <h3 className="mt-3 text-xl font-bold text-[#0F172A]">
                      {level.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
                      {level.description}
                    </p>

                    {levelTotal > 0 && (
                      <div className="mt-4">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-[#2563EB] transition-all"
                            style={{ width: `${levelPct}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {level.topics.length > 0 && (
                      <div className="mt-4 border-t border-slate-100 pt-4">
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                          Temas incluidos ({level.topics.length})
                        </p>
                        <ul className="space-y-1.5 text-sm text-[#0F172A]">
                          {level.topics.slice(0, 4).map((t) => (
                            <li key={t.id} className="truncate">
                              • {t.title}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-semibold text-[#475569] ring-1 ring-slate-200/80">
                        <FileText className="h-3 w-3 text-[#2563EB]" />
                        {levelLessonsCount}{" "}
                        {levelLessonsCount === 1 ? "lección" : "lecciones"}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-semibold text-[#475569] ring-1 ring-slate-200/80">
                        <Wrench className="h-3 w-3 text-[#2563EB]" />
                        {levelToolsCount}{" "}
                        {levelToolsCount === 1 ? "herramienta" : "herramientas"}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-semibold text-[#475569] ring-1 ring-slate-200/80">
                        <FolderOpen className="h-3 w-3 text-[#2563EB]" />
                        {levelResourcesCount}{" "}
                        {levelResourcesCount === 1 ? "recurso" : "recursos"}
                      </span>
                    </div>
                  </div>

                  <Link
                    href={`/capacitaciones/${course.slug}/${level.slug}`}
                    className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
                  >
                    Explorar nivel
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
