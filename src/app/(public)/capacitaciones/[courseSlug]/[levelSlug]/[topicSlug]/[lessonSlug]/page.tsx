import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
  Link2,
  Lock,
  Rocket,
  Sparkles,
  Target,
  Users,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TiptapRenderer } from "@/components/editor/TiptapRenderer";
import {
  LessonMiniQuiz,
  type MiniQuizQuestion,
} from "@/components/public/LessonMiniQuiz";
import { getCurrentParticipant } from "@/lib/participant";
import { formatBytes } from "@/lib/utils";
import {
  getParticipantPassedLessonIds,
  getPublishedLessonBySlugs,
} from "@/server/repositories/public-catalog";

interface LessonToolItem {
  name: string;
  url: string;
  description: string;
}

interface LessonActivity {
  title: string;
  instructions: string;
  teacherExample?: string | null;
  staffExample?: string | null;
}

function getAudienceLabel(audience: string | null | undefined): string | null {
  if (!audience) return null;
  const norm = audience.toUpperCase();
  if (norm === "AMBOS") return "Docentes y personal administrativo";
  if (norm === "DOCENTES") return "Dirigido a Docentes";
  if (norm === "ADMINISTRATIVOS") return "Dirigido a Personal administrativo";
  return audience;
}

export const dynamic = "force-dynamic";

export default async function LessonReaderPage({
  params,
}: {
  params: Promise<{
    courseSlug: string;
    levelSlug: string;
    topicSlug: string;
    lessonSlug: string;
  }>;
}) {
  const { courseSlug, levelSlug, topicSlug, lessonSlug } = await params;
  const [data, participant] = await Promise.all([
    getPublishedLessonBySlugs(courseSlug, levelSlug, topicSlug, lessonSlug),
    getCurrentParticipant(),
  ]);
  if (!data) notFound();

  const { course, level, topic, lesson, previousLesson, nextLesson } = data;
  const baseTopicUrl = `/capacitaciones/${course.slug}/${level.slug}/${topic.slug}`;
  const passedIds = await getParticipantPassedLessonIds(
    participant?.id,
    topic.lessons.map((l) => l.id)
  );

  const prevHasQuiz =
    previousLesson &&
    Array.isArray(previousLesson.miniQuiz) &&
    previousLesson.miniQuiz.length > 0;
  const isLessonUnlocked =
    !previousLesson || !prevHasQuiz || passedIds.has(previousLesson.id);

  if (!isLessonUnlocked && previousLesson) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-slate-200 bg-white p-10 shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <Lock className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-bold text-[#0F172A]">
            Lección bloqueada
          </h1>
          <p className="mt-2 text-sm text-[#64748B]">
            Para acceder a <strong>{lesson.title}</strong>, primero debes
            aprobar la mini evaluación de la lección anterior:{" "}
            <strong>{previousLesson.title}</strong>.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href={`${baseTopicUrl}/${previousLesson.slug}`}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
            >
              <ArrowLeft className="h-4 w-4" />
              Ir a la lección anterior
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const audienceLabel = getAudienceLabel(lesson.targetAudience);
  const learningObjectives = Array.isArray(lesson.learningObjectives)
    ? (lesson.learningObjectives as unknown as string[])
    : [];
  const activity =
    lesson.activity && typeof lesson.activity === "object"
      ? (lesson.activity as unknown as LessonActivity)
      : null;
  const tools = Array.isArray(lesson.tools)
    ? (lesson.tools as unknown as LessonToolItem[])
    : [];
  const miniQuiz = Array.isArray(lesson.miniQuiz)
    ? (lesson.miniQuiz as unknown as MiniQuizQuestion[])
    : [];
  const currentLessonPassed = passedIds.has(lesson.id);
  const canProceedToNext = miniQuiz.length === 0 || currentLessonPassed;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Breadcrumbs */}
      <nav className="mb-6 flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#64748B]">
        <Link href="/" className="hover:text-[#2563EB]">
          Inicio
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link
          href={`/capacitaciones/${course.slug}`}
          className="hover:text-[#2563EB]"
        >
          {course.title}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link
          href={`/capacitaciones/${course.slug}/${level.slug}`}
          className="hover:text-[#2563EB]"
        >
          {level.title}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href={baseTopicUrl} className="hover:text-[#2563EB]">
          {topic.title}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-[#0F172A]">{lesson.title}</span>
      </nav>

      {/* Lesson Article */}
      <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
        <header className="border-b border-slate-200 pb-6">
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <span className="rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#2563EB]">
              {topic.title}
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
              <Clock className="h-3.5 w-3.5 text-[#2563EB]" />
              Tiempo estimado: {lesson.estimatedMinutes} min
            </span>
            {audienceLabel && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-[#0F172A]">
                <Users className="h-3.5 w-3.5 text-[#2563EB]" />
                {audienceLabel}
              </span>
            )}
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-[#0F172A]">
            {lesson.title}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[#64748B]">
            {lesson.summary}
          </p>

          {learningObjectives.length > 0 && (
            <div className="mt-6 rounded-2xl border border-[#BAE6FD] bg-[#EFF6FF]/60 p-5">
              <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#0F172A]">
                <Target className="h-4 w-4 text-[#2563EB]" />
                Objetivos de aprendizaje
              </div>
              <ul className="grid gap-2 sm:grid-cols-2">
                {learningObjectives.map((obj, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 text-sm text-[#334155]"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </header>

        <div className="pt-6">
          {lesson.imageUrl && (
            <div className="mb-8 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={lesson.imageUrl}
                alt={lesson.title}
                className="aspect-video w-full object-cover"
              />
            </div>
          )}

          <TiptapRenderer content={lesson.content} />
        </div>

        {/* Practical Activity */}
        {activity && (
          <section className="mt-10 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 sm:p-8">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#2563EB] text-white">
                <Rocket className="h-5 w-5" />
              </div>
              <div>
                <span className="text-xs font-bold uppercase tracking-wide text-[#2563EB]">
                  Actividad práctica
                </span>
                <h2 className="text-xl font-bold text-[#0F172A]">
                  {activity.title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#334155]">
                  {activity.instructions}
                </p>
              </div>
            </div>

            {(activity.teacherExample || activity.staffExample) && (
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {activity.teacherExample && (
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <div className="mb-1.5 flex items-center gap-2 text-xs font-bold uppercase text-[#2563EB]">
                      <GraduationCap className="h-4 w-4" />
                      Ejemplo para Docentes
                    </div>
                    <p className="text-sm text-[#334155]">
                      {activity.teacherExample}
                    </p>
                  </div>
                )}
                {activity.staffExample && (
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <div className="mb-1.5 flex items-center gap-2 text-xs font-bold uppercase text-[#0F172A]">
                      <Briefcase className="h-4 w-4 text-[#2563EB]" />
                      Ejemplo para Personal y Administración
                    </div>
                    <p className="text-sm text-[#334155]">
                      {activity.staffExample}
                    </p>
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* AI Tools Action Cards */}
        {tools.length > 0 && (
          <section className="mt-10 border-t border-slate-200 pt-8">
            <div className="mb-4 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-[#2563EB]" />
              <h2 className="text-lg font-bold text-[#0F172A]">
                Herramientas recomendadas para practicar
              </h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {tools.map((tool, idx) => (
                <div
                  key={idx}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5 transition-all hover:border-[#BAE6FD]"
                >
                  <div>
                    <span className="inline-block rounded-lg bg-[#EFF6FF] px-2.5 py-1 text-xs font-bold text-[#2563EB] ring-1 ring-[#BAE6FD]">
                      {tool.name}
                    </span>
                    <p className="mt-3 text-sm leading-relaxed text-[#334155]">
                      {tool.description}
                    </p>
                  </div>
                  <a
                    href={tool.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
                  >
                    Abrir {tool.name}
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Interactive Mini Quiz */}
        {miniQuiz.length > 0 && (
          <LessonMiniQuiz
            lessonId={lesson.id}
            lessonSlug={lesson.slug}
            questions={miniQuiz}
            initialPassed={currentLessonPassed}
          />
        )}

        {/* Attached Resources */}
        {lesson.resources.length > 0 && (
          <section className="mt-10 border-t border-slate-200 pt-8">
            <h2 className="mb-4 text-lg font-bold text-[#0F172A]">
              Materiales descargables ({lesson.resources.length})
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {lesson.resources.map((res) => {
                const isLink = Boolean(res.externalUrl);
                return (
                  <div
                    key={res.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                        {isLink ? (
                          <Link2 className="h-5 w-5" />
                        ) : (
                          <FileText className="h-5 w-5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#0F172A]">
                          {res.title}
                        </p>
                        <p className="text-xs uppercase text-[#64748B]">
                          {isLink
                            ? "ENLACE"
                            : `${res.extension} · ${formatBytes(res.fileSize)}`}
                        </p>
                      </div>
                    </div>

                    {isLink && res.externalUrl ? (
                      <a
                        href={res.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#2563EB] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Abrir enlace
                      </a>
                    ) : (
                      <a
                        href={`/api/files/${res.id}`}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#2563EB] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Descargar
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </article>

      {/* Previous / Next Navigation */}
      <nav className="mt-8 grid gap-4 sm:grid-cols-2">
        {previousLesson ? (
          <Link
            href={`${baseTopicUrl}/${previousLesson.slug}`}
            className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-colors hover:border-[#BAE6FD]"
          >
            <ArrowLeft className="h-5 w-5 shrink-0 text-[#2563EB]" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#64748B]">
                Lección anterior
              </p>
              <p className="truncate text-sm font-bold text-[#0F172A]">
                {previousLesson.title}
              </p>
            </div>
          </Link>
        ) : (
          <div />
        )}

        {nextLesson ? (
          canProceedToNext ? (
            <Link
              href={`${baseTopicUrl}/${nextLesson.slug}`}
              className="flex items-center justify-end gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-right shadow-sm transition-colors hover:border-[#BAE6FD]"
            >
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#64748B]">
                  Siguiente lección
                </p>
                <p className="truncate text-sm font-bold text-[#0F172A]">
                  {nextLesson.title}
                </p>
              </div>
              <ArrowRight className="h-5 w-5 shrink-0 text-[#2563EB]" />
            </Link>
          ) : (
            <div className="flex items-center justify-end gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-right opacity-75">
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-500">
                  Siguiente lección bloqueada
                </p>
                <p className="truncate text-sm font-bold text-slate-600">
                  {nextLesson.title}
                </p>
                <p className="text-[11px] text-slate-500">
                  Aprueba la mini evaluación para continuar
                </p>
              </div>
              <Lock className="h-5 w-5 shrink-0 text-slate-400" />
            </div>
          )
        ) : (
          <Link
            href={baseTopicUrl}
            className="flex items-center justify-end gap-3 rounded-2xl border border-[#BAE6FD] bg-[#EFF6FF] p-4 text-right shadow-sm transition-colors hover:bg-[#BAE6FD]/40"
          >
            <div>
              <p className="text-xs font-medium text-[#2563EB]">
                Tema completado
              </p>
              <p className="text-sm font-bold text-[#0F172A]">
                Volver a {topic.title}
              </p>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 text-[#2563EB]" />
          </Link>
        )}
      </nav>
    </div>
  );
}
