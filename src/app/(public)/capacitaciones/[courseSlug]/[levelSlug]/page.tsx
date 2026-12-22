import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Link2,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ResourceUsageButton } from "@/components/public/ResourceUsageButton";
import { buildResourceFiles } from "@/lib/resource-utils";
import { getCurrentParticipant } from "@/lib/participant";
import { formatBytes } from "@/lib/utils";
import {
  getParticipantPassedLessonIds,
  getPublishedLevelBySlugs,
} from "@/server/repositories/public-catalog";

export const dynamic = "force-dynamic";

export default async function LevelDetailPage({
  params,
}: {
  params: Promise<{ courseSlug: string; levelSlug: string }>;
}) {
  const { courseSlug, levelSlug } = await params;
  const [data, participant] = await Promise.all([
    getPublishedLevelBySlugs(courseSlug, levelSlug),
    getCurrentParticipant(),
  ]);
  if (!data) notFound();

  const { course, level } = data;

  const levelQuizIds = level.topics.flatMap((t) =>
    t.lessons
      .filter((l) => Array.isArray(l.miniQuiz) && l.miniQuiz.length > 0)
      .map((l) => l.id)
  );
  const passedIds = await getParticipantPassedLessonIds(
    participant?.id,
    levelQuizIds
  );
  const levelTotal = levelQuizIds.length;
  const levelDone = levelQuizIds.filter((id) => passedIds.has(id)).length;
  const levelPct =
    levelTotal > 0 ? Math.round((levelDone / levelTotal) * 100) : 0;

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
        <span className="text-[#0F172A]">{level.title}</span>
      </nav>

      <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <span className="inline-block rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#2563EB]">
          {course.title}
        </span>
        <h1 className="mt-3 text-3xl font-extrabold text-[#0F172A]">
          Nivel {level.title}
        </h1>
        <p className="mt-2 text-base leading-relaxed text-[#64748B]">
          {level.description}
        </p>

        {levelTotal > 0 && (
          <div className="mt-6 rounded-xl border border-[#BAE6FD] bg-[#EFF6FF]/60 p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#0F172A]">
                <CheckCircle2 className="h-4 w-4 text-[#2563EB]" />
                Tu avance en nivel {level.title}
              </span>
              <span className="font-bold text-[#2563EB]">
                {levelPct}% ({levelDone} de {levelTotal} mini evaluaciones)
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-white ring-1 ring-[#BAE6FD]">
              <div
                className="h-full rounded-full bg-[#2563EB] transition-all duration-300"
                style={{ width: `${levelPct}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Ruta de aprendizaje */}
      <section>
        <h2 className="mb-4 text-lg font-bold text-[#0F172A]">
          Ruta de aprendizaje ({level.topics.length}{" "}
          {level.topics.length === 1 ? "tema" : "temas"})
        </h2>

        {level.topics.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-[#64748B]">
            Este nivel aún no tiene temas publicados.
          </div>
        ) : (
          <div className="space-y-4">
            {level.topics.map((topic, index) => {
              const topicQuizIds = topic.lessons
                .filter(
                  (l) => Array.isArray(l.miniQuiz) && l.miniQuiz.length > 0
                )
                .map((l) => l.id);
              const topicTotal = topicQuizIds.length;
              const topicDone = topicQuizIds.filter((id) =>
                passedIds.has(id)
              ).length;
              const topicPct =
                topicTotal > 0 ? Math.round((topicDone / topicTotal) * 100) : 0;
              const topicCompleted = topicTotal > 0 && topicDone === topicTotal;

              return (
                <Link
                  key={topic.id}
                  href={`/capacitaciones/${course.slug}/${level.slug}/${topic.slug}`}
                  className="group flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:border-[#BAE6FD] hover:shadow-md sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-4">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${
                        topicCompleted
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-[#EFF6FF] text-[#2563EB] group-hover:bg-[#2563EB] group-hover:text-white"
                      }`}
                    >
                      {topicCompleted ? (
                        <CheckCircle2 className="h-5 w-5" />
                      ) : (
                        index + 1
                      )}
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-[#0F172A] group-hover:text-[#2563EB]">
                        {topic.title}
                      </h3>
                      <p className="mt-1 text-sm text-[#64748B]">
                        {topic.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    {topicTotal > 0 && (
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          topicCompleted
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-[#EFF6FF] text-[#2563EB]"
                        }`}
                      >
                        {topicPct}% ({topicDone}/{topicTotal})
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-[#0F172A]">
                      <FileText className="h-3.5 w-3.5 text-[#2563EB]" />
                      {topic._count.lessons}{" "}
                      {topic._count.lessons === 1 ? "lección" : "lecciones"}
                    </span>
                    <ArrowRight className="h-4 w-4 text-[#64748B] transition-transform group-hover:translate-x-1 group-hover:text-[#2563EB]" />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Sección de Herramientas del Nivel */}
      {level.tools.length > 0 && (
        <section className="mt-12">
          <div className="mb-4 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
              <Wrench className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#0F172A]">
                Herramientas para {level.title} ({level.tools.length})
              </h2>
              <p className="text-xs text-[#64748B]">
                Plataformas de IA recomendadas para practicar en este nivel.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {level.tools.map((tool) => (
              <div
                key={tool.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-[#BAE6FD] hover:shadow-md"
              >
                <div>
                  <div className="mb-3 flex items-center gap-3">
                    {tool.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={tool.imageUrl}
                        alt={tool.name}
                        className="h-10 w-10 shrink-0 rounded-xl border border-slate-100 object-cover"
                      />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                        <Wrench className="h-5 w-5" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <span className="inline-block rounded-full bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-semibold text-[#2563EB]">
                        {tool.category}
                      </span>
                      <h3 className="truncate text-base font-bold text-[#0F172A]">
                        {tool.name}
                      </h3>
                    </div>
                  </div>
                  <p className="line-clamp-3 text-xs leading-relaxed text-[#64748B]">
                    {tool.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <Link
                    href={`/herramientas/${tool.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
                  >
                    Ver detalle
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <a
                    href={tool.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-[#EFF6FF] px-2.5 py-1 text-xs font-semibold text-[#2563EB] hover:bg-[#BAE6FD]/40"
                  >
                    Abrir
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Sección de Recursos del Nivel */}
      <section className="mt-12">
        <div className="mb-4 flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
            <FolderOpen className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#0F172A]">
              Recursos de {level.title} ({level.resources.length})
            </h2>
            <p className="text-xs text-[#64748B]">
              Documentos PDF, imágenes, guías y archivos de apoyo para este
              nivel.
            </p>
          </div>
        </div>

        {level.resources.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-[#64748B]">
            Aún no hay recursos cargados para el nivel {level.title}.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {level.resources.map((res) => {
              const resFiles = buildResourceFiles(res);
              const isLink = Boolean(res.externalUrl);
              const hasSingleFile =
                !isLink && resFiles.length === 1 && res.extension !== "guide";
              const hasMultipleFiles = !isLink && resFiles.length > 1;
              const firstImage = resFiles.find((f) => Boolean(f.inlineUrl));
              const isImage = resFiles.length === 1 && Boolean(firstImage);
              return (
                <div
                  key={res.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-[#BAE6FD]"
                >
                  <div className="flex items-start gap-4">
                    {firstImage ? (
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={firstImage.inlineUrl}
                          alt={res.title}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                        {isLink ? (
                          <Link2 className="h-5 w-5" />
                        ) : isImage ? (
                          <ImageIcon className="h-5 w-5" />
                        ) : (
                          <FileText className="h-5 w-5" />
                        )}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-base font-bold text-[#0F172A]">
                        {res.title}
                      </h3>
                      {res.description && (
                        <p className="mt-1 line-clamp-2 text-xs text-[#64748B]">
                          {res.description}
                        </p>
                      )}
                      <div className="mt-2 flex items-center gap-2">
                        <span className="rounded-md bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-semibold uppercase text-[#2563EB]">
                          {isLink
                            ? "ENLACE"
                            : hasMultipleFiles
                            ? `${resFiles.length} ARCHIVOS`
                            : res.extension === "guide"
                            ? "GUÍA"
                            : res.extension}
                        </span>
                        {(hasSingleFile || hasMultipleFiles) && (
                          <span className="text-xs text-[#64748B]">
                            {formatBytes(res.fileSize)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
                    <ResourceUsageButton
                      resourceTitle={res.title}
                      usageGuide={res.usageGuide}
                      files={resFiles}
                    />
                    {isImage && firstImage?.inlineUrl && (
                      <a
                        href={firstImage.inlineUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-xl px-3.5 py-2 text-xs font-semibold text-[#0F172A] ring-1 ring-slate-200 hover:bg-slate-50"
                      >
                        Ver imagen
                      </a>
                    )}
                    {isLink && res.externalUrl ? (
                      <a
                        href={res.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Abrir enlace
                      </a>
                    ) : hasSingleFile && resFiles[0] ? (
                      <a
                        href={resFiles[0].downloadUrl}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Descargar
                      </a>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
