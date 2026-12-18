import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Clock,
  Lock,
  Paperclip,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TopicImageCarousel } from "@/components/public/TopicImageCarousel";
import { getCurrentParticipant } from "@/lib/participant";
import {
  getParticipantPassedLessonIds,
  getPublishedTopicBySlugs,
} from "@/server/repositories/public-catalog";

export const dynamic = "force-dynamic";

export default async function TopicDetailPage({
  params,
}: {
  params: Promise<{
    courseSlug: string;
    levelSlug: string;
    topicSlug: string;
  }>;
}) {
  const { courseSlug, levelSlug, topicSlug } = await params;
  const [data, participant] = await Promise.all([
    getPublishedTopicBySlugs(courseSlug, levelSlug, topicSlug),
    getCurrentParticipant(),
  ]);
  if (!data) notFound();

  const { course, level, topic } = data;
  const passedIds = await getParticipantPassedLessonIds(
    participant?.id,
    topic.lessons.map((l) => l.id)
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <nav className="mb-6 flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#64748B]">
        <Link href="/" className="hover:text-[#2563EB]">
          Inicio
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href="/capacitaciones" className="hover:text-[#2563EB]">
          Capacitaciones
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
        <span className="text-[#0F172A]">{topic.title}</span>
      </nav>

      <div className="mb-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {topic.coverImage && (
          <div className="w-full border-b border-slate-100 bg-[#050E26]/5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={topic.coverImage}
              alt={topic.title}
              className="mx-auto max-h-[560px] w-full object-contain"
            />
          </div>
        )}
        <div className="p-6 sm:p-8">
          <span className="inline-block rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#2563EB]">
            {course.title} · Nivel {level.title}
          </span>
          <h1 className="mt-3 text-3xl font-extrabold text-[#0F172A]">
            {topic.title}
          </h1>
          <p className="mt-2 text-base leading-relaxed text-[#64748B]">
            {topic.description}
          </p>
        </div>
      </div>

      <TopicImageCarousel topicTitle={topic.title} gallery={topic.gallery} />

      <h2 className="mb-4 text-lg font-bold text-[#0F172A]">
        Lecciones del tema ({topic.lessons.length})
      </h2>

      {topic.lessons.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-[#64748B]">
          Este tema aún no tiene lecciones publicadas.
        </div>
      ) : (
        <div className="space-y-4">
          {topic.lessons.map((lesson, idx) => {
            const prevLesson = idx > 0 ? topic.lessons[idx - 1] : null;
            const prevHasQuiz =
              prevLesson &&
              Array.isArray(prevLesson.miniQuiz) &&
              prevLesson.miniQuiz.length > 0;
            const isUnlocked =
              idx === 0 || !prevHasQuiz || passedIds.has(prevLesson!.id);
            const isPassed = passedIds.has(lesson.id);

            if (!isUnlocked) {
              return (
                <div
                  key={lesson.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-6 opacity-75 sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-slate-500">
                      <Lock className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-slate-600">
                        {lesson.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Aprueba la mini evaluación de la lección anterior para
                        desbloquear esta lección.
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-600">
                    <Lock className="h-3.5 w-3.5" />
                    Bloqueada
                  </span>
                </div>
              );
            }

            return (
              <Link
                key={lesson.id}
                href={`/capacitaciones/${course.slug}/${level.slug}/${topic.slug}/${lesson.slug}`}
                className="group flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:border-[#BAE6FD] hover:shadow-md sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-4">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${
                      isPassed
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-[#EFF6FF] text-[#2563EB] group-hover:bg-[#2563EB] group-hover:text-white"
                    }`}
                  >
                    {isPassed ? (
                      <CheckCircle2 className="h-5 w-5" />
                    ) : (
                      idx + 1
                    )}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-[#0F172A] group-hover:text-[#2563EB]">
                      {lesson.title}
                    </h3>
                    <p className="mt-1 text-sm text-[#64748B]">
                      {lesson.summary}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-3 text-xs text-[#64748B]">
                  {isPassed && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Completada
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 font-medium text-[#0F172A]">
                    <Clock className="h-3.5 w-3.5 text-[#2563EB]" />
                    {lesson.estimatedMinutes} min
                  </span>
                  {lesson._count.resources > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] px-2.5 py-1 font-medium text-[#2563EB]">
                      <Paperclip className="h-3.5 w-3.5" />
                      {lesson._count.resources}
                    </span>
                  )}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1 group-hover:text-[#2563EB]" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
