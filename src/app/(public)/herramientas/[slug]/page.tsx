import {
  ArrowLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  Link2,
  Sparkles,
  Video,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TiptapRenderer } from "@/components/editor/TiptapRenderer";
import { ResourceUsageButton } from "@/components/public/ResourceUsageButton";
import { buildResourceFiles } from "@/lib/resource-utils";
import { formatBytes } from "@/lib/utils";
import { getPublishedToolBySlug } from "@/server/repositories/public-catalog";

export const dynamic = "force-dynamic";

function getVideoEmbedUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (
      parsed.hostname.includes("youtube.com") &&
      parsed.searchParams.get("v")
    ) {
      return `https://www.youtube.com/embed/${parsed.searchParams.get("v")}`;
    }
    if (parsed.hostname === "youtu.be") {
      const id = parsed.pathname.replace("/", "");
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (parsed.hostname.includes("vimeo.com")) {
      const id = parsed.pathname.split("/").filter(Boolean).pop();
      return id ? `https://player.vimeo.com/video/${id}` : null;
    }
    return null;
  } catch {
    return null;
  }
}

export default async function ToolDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tool = await getPublishedToolBySlug(slug);
  if (!tool) notFound();

  const gallery = Array.isArray(tool.images)
    ? (tool.images as unknown as string[]).slice(0, 3)
    : [];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Breadcrumbs */}
      <nav className="mb-6 flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#64748B]">
        <Link href="/" className="hover:text-[#2563EB]">
          Inicio
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href="/capacitaciones" className="hover:text-[#2563EB]">
          Capacitaciones
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-[#0F172A]">{tool.name}</span>
      </nav>

      <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {tool.imageUrl && (
          <div className="h-56 w-full bg-[#EFF6FF] sm:h-72">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={tool.imageUrl}
              alt={tool.name}
              className="h-full w-full object-cover"
            />
          </div>
        )}

        <div className="p-6 sm:p-10">
          <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#2563EB]">
                <Wrench className="h-3.5 w-3.5" />
                {tool.category}
              </span>
              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#0F172A]">
                {tool.name}
              </h1>
              <p className="mt-2 text-base leading-relaxed text-[#64748B]">
                {tool.description}
              </p>
            </div>

            <a
              href={tool.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#1D4ED8]"
            >
              Abrir {tool.name}
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>

          {tool.howToUse && (
            <div className="mt-6 rounded-2xl border border-[#BAE6FD] bg-[#EFF6FF]/60 p-5">
              <div className="mb-1.5 flex items-center gap-2 text-sm font-bold text-[#2563EB]">
                <Sparkles className="h-4 w-4" />
                Cómo usarla en tu establecimiento
              </div>
              <p className="text-sm leading-relaxed text-[#0F172A]">
                {tool.howToUse}
              </p>
            </div>
          )}

          {tool.videoUrl && (
            <section className="mt-8">
              <div className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-[#64748B]">
                <Video className="h-4 w-4 text-[#2563EB]" />
                Video tutorial de uso
              </div>
              {(() => {
                const embedUrl = getVideoEmbedUrl(tool.videoUrl);
                if (embedUrl) {
                  return (
                    <div className="aspect-video w-full overflow-hidden rounded-2xl border border-slate-200 bg-black">
                      <iframe
                        src={embedUrl}
                        title={`Tutorial de ${tool.name}`}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="h-full w-full"
                      />
                    </div>
                  );
                }
                if (
                  tool.videoUrl.startsWith("/api/media/") ||
                  /\.(mp4|webm)(\?|$)/i.test(tool.videoUrl)
                ) {
                  return (
                    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-black">
                      <video
                        src={tool.videoUrl}
                        controls
                        playsInline
                        preload="metadata"
                        className="max-h-[480px] w-full"
                      />
                    </div>
                  );
                }
                return (
                  <a
                    href={tool.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-2.5 text-sm font-semibold text-[#2563EB] hover:bg-[#EFF6FF]"
                  >
                    <Video className="h-4 w-4" />
                    Ver video tutorial
                    <ExternalLink className="h-4 w-4" />
                  </a>
                );
              })()}
            </section>
          )}

          {/* Gallery up to 3 optional optimized photos */}
          {gallery.length > 0 && (
            <section className="mt-8">
              <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-[#64748B]">
                Capturas y ejemplos visuales
              </h2>
              <div
                className={`grid gap-4 ${
                  gallery.length === 1
                    ? "grid-cols-1"
                    : gallery.length === 2
                    ? "sm:grid-cols-2"
                    : "sm:grid-cols-3"
                }`}
              >
                {gallery.map((imgUrl, idx) => (
                  <a
                    key={idx}
                    href={imgUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 transition-transform hover:scale-[1.01]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imgUrl}
                      alt={`${tool.name} captura ${idx + 1}`}
                      className="aspect-video w-full object-cover"
                    />
                  </a>
                ))}
              </div>
            </section>
          )}

          {/* Rich Tiptap Content */}
          {tool.content && (
            <div className="mt-8 border-t border-slate-200 pt-8">
              <TiptapRenderer content={tool.content} />
            </div>
          )}

          {/* Tool Resources Section */}
          <section className="mt-10 border-t border-slate-200 pt-8">
            <div className="mb-4 flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
                <FolderOpen className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#0F172A]">
                  Recursos para {tool.name} ({tool.resources.length})
                </h2>
                <p className="text-xs text-[#64748B]">
                  Tablas Excel, documentos PDF, imágenes y materiales listos para
                  practicar en {tool.name}.
                </p>
              </div>
            </div>

            {tool.resources.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-[#F8FAFC] p-8 text-center text-sm text-[#64748B]">
                Aún no hay recursos asignados a {tool.name}. Puedes asociarlos
                desde el panel de Recursos.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {tool.resources.map((res, idx) => {
                  const resFiles = buildResourceFiles(res);
                  const isLink = Boolean(res.externalUrl);
                  const hasSingleFile =
                    !isLink && resFiles.length === 1 && res.extension !== "guide";
                  const hasMultipleFiles = !isLink && resFiles.length > 1;
                  const firstImage = resFiles.find((f) => Boolean(f.inlineUrl));
                  return (
                    <div
                      key={res.id}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5"
                    >
                      <div className="flex items-start gap-3.5">
                        {firstImage ? (
                          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={firstImage.inlineUrl}
                              alt={res.title}
                              className="h-full w-full object-cover"
                            />
                          </div>
                        ) : (
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#2563EB] ring-1 ring-slate-200">
                            {isLink ? (
                              <Link2 className="h-5 w-5" />
                            ) : (
                              <FileText className="h-5 w-5" />
                            )}
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <h3 className="truncate text-sm font-bold text-[#0F172A]">
                            {res.title}
                          </h3>
                          {res.description && (
                            <p className="mt-1 line-clamp-2 text-xs text-[#64748B]">
                              {res.description}
                            </p>
                          )}
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            {tool.resources.length > 1 && (
                              <span className="rounded-md bg-[#2563EB] px-2 py-0.5 text-[11px] font-bold text-white">
                                #{idx + 1}
                              </span>
                            )}
                            {res.category && (
                              <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                                {res.category}
                              </span>
                            )}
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

                      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200/70 pt-3">
                        <ResourceUsageButton
                          resourceTitle={res.title}
                          usageGuide={res.usageGuide}
                          files={resFiles}
                        />
                        {isLink && res.externalUrl ? (
                          <a
                            href={res.externalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Abrir enlace
                          </a>
                        ) : hasSingleFile && resFiles[0] ? (
                          <a
                            href={resFiles[0].downloadUrl}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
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
      </article>

      <div className="mt-8">
        <Link
          href="/capacitaciones"
          className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#0F172A] shadow-sm ring-1 ring-slate-200 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4 text-[#2563EB]" />
          Volver al catálogo
        </Link>
      </div>
    </div>
  );
}
