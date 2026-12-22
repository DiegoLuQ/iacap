"use client";

import {
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardCopy,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  Lightbulb,
  X,
  ZoomIn,
} from "lucide-react";
import { useEffect, useState } from "react";
import { formatBytes } from "@/lib/utils";

export interface GuideImageItem {
  url: string;
  caption?: string | null;
}

export type RawGuideImage = string | GuideImageItem;

export interface ResourceUsageGuide {
  toolName?: string | null;
  toolUrl?: string | null;
  summary?: string | null;
  promptExample?: string | null;
  steps?: string[] | null;
  images?: RawGuideImage[] | null;
}

export interface ResourceFileItem {
  id: string;
  filename: string;
  extension: string;
  fileSize: number;
  downloadUrl: string;
  inlineUrl?: string;
}

const IMAGE_EXTS = new Set(["jpg", "jpeg", "png", "webp"]);

export function buildResourceFiles(res: {
  id: string;
  title: string;
  extension: string;
  fileSize: number;
  originalFilename?: string | null;
  storagePath?: string | null;
  attachments?: Array<{
    id: string;
    originalFilename: string;
    extension: string;
    fileSize: number;
  }>;
}): ResourceFileItem[] {
  const list: ResourceFileItem[] = [];
  if (res.storagePath || (res.originalFilename && res.fileSize > 0)) {
    const ext = res.extension.toLowerCase();
    list.push({
      id: "primary",
      filename: res.originalFilename || `${res.title}.${res.extension}`,
      extension: res.extension,
      fileSize: res.fileSize,
      downloadUrl: `/api/files/${res.id}`,
      ...(IMAGE_EXTS.has(ext)
        ? { inlineUrl: `/api/files/${res.id}?inline=1` }
        : {}),
    });
  }
  if (Array.isArray(res.attachments)) {
    for (const att of res.attachments) {
      const ext = att.extension.toLowerCase();
      list.push({
        id: att.id,
        filename: att.originalFilename,
        extension: att.extension,
        fileSize: att.fileSize,
        downloadUrl: `/api/files/${res.id}?attachmentId=${att.id}`,
        ...(IMAGE_EXTS.has(ext)
          ? { inlineUrl: `/api/files/${res.id}?attachmentId=${att.id}&inline=1` }
          : {}),
      });
    }
  }
  return list;
}

export function normalizeGuideImages(images: unknown): GuideImageItem[] {
  if (!Array.isArray(images)) return [];
  return images
    .map((item): GuideImageItem | null => {
      if (typeof item === "string" && item.trim()) {
        return { url: item.trim(), caption: null };
      }
      if (
        item &&
        typeof item === "object" &&
        "url" in item &&
        typeof (item as GuideImageItem).url === "string" &&
        (item as GuideImageItem).url.trim()
      ) {
        const g = item as GuideImageItem;
        return {
          url: g.url.trim(),
          caption:
            typeof g.caption === "string" ? g.caption.trim() || null : null,
        };
      }
      return null;
    })
    .filter((x): x is GuideImageItem => x !== null);
}

function isSingleGuideNonEmpty(g: unknown): g is ResourceUsageGuide {
  if (!g || typeof g !== "object" || Array.isArray(g)) return false;
  const item = g as ResourceUsageGuide;
  return Boolean(
    item.toolName ||
      item.summary ||
      item.promptExample ||
      (Array.isArray(item.steps) && item.steps.length > 0) ||
      normalizeGuideImages(item.images).length > 0
  );
}

export function normalizeUsageGuides(guide: unknown): ResourceUsageGuide[] {
  if (Array.isArray(guide)) {
    return guide.filter(isSingleGuideNonEmpty);
  }
  if (isSingleGuideNonEmpty(guide)) {
    return [guide];
  }
  return [];
}

export function hasUsageGuideContent(guide: unknown): boolean {
  return normalizeUsageGuides(guide).length > 0;
}

export function ResourceUsageButton({
  resourceTitle,
  usageGuide,
  files = [],
}: {
  resourceTitle: string;
  usageGuide: unknown;
  files?: ResourceFileItem[];
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const guides = normalizeUsageGuides(usageGuide);
  const safeIndex = activeIndex < guides.length ? activeIndex : 0;
  const guide = guides[safeIndex];
  const steps = guide && Array.isArray(guide.steps) ? guide.steps : [];
  const images = guide ? normalizeGuideImages(guide.images) : [];

  useEffect(() => {
    if (lightboxIndex === null || images.length === 0) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setLightboxIndex(null);
      } else if (e.key === "ArrowLeft") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + images.length) % images.length
        );
      } else if (e.key === "ArrowRight") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % images.length
        );
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxIndex, images.length]);

  if (guides.length === 0 && files.length <= 1) return null;

  async function handleCopyPrompt() {
    if (!guide?.promptExample) return;
    try {
      await navigator.clipboard.writeText(guide.promptExample);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setActiveIndex(0);
          setLightboxIndex(null);
          setOpen(true);
        }}
        className="inline-flex items-center gap-1.5 rounded-xl bg-[#EFF6FF] px-3 py-1.5 text-xs font-semibold text-[#2563EB] ring-1 ring-[#BAE6FD] transition-colors hover:bg-[#BAE6FD]/40"
      >
        <Lightbulb className="h-3.5 w-3.5" />
        {guides.length > 1
          ? `Ejemplos de uso (${guides.length})`
          : guides.length === 1
          ? "Ejemplo de uso"
          : `Ver archivos (${files.length})`}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-bold text-[#2563EB]">
                  <Lightbulb className="h-3 w-3" />
                  Instructivo de uso
                </span>
                <h3 className="mt-1.5 text-lg font-bold text-[#0F172A]">
                  {resourceTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setLightboxIndex(null);
                  setOpen(false);
                }}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {guides.length > 1 && (
              <div className="flex flex-wrap gap-2 border-b border-slate-100 bg-[#F8FAFC] px-6 py-3">
                {guides.map((g, idx) => {
                  const active = idx === safeIndex;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setActiveIndex(idx);
                        setLightboxIndex(null);
                        setCopiedPrompt(false);
                      }}
                      className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? "bg-[#2563EB] text-white shadow-sm"
                          : "bg-white text-[#475569] ring-1 ring-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      Ejemplo {idx + 1}
                      {g.toolName ? ` · ${g.toolName}` : ""}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              {files.length > 0 && (
                <div>
                  <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#64748B]">
                    <FolderOpen className="h-3.5 w-3.5 text-[#2563EB]" />
                    Archivos del recurso ({files.length})
                  </h4>
                  <div className="space-y-2">
                    {files.map((f) => (
                      <div
                        key={f.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          {f.inlineUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={f.inlineUrl}
                              alt={f.filename}
                              className="h-11 w-11 shrink-0 rounded-lg border border-slate-200 object-cover bg-white"
                            />
                          ) : (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-[#2563EB] ring-1 ring-slate-200">
                              <FileText className="h-4 w-4" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#0F172A]">
                              {f.filename}
                            </p>
                            <p className="text-[11px] text-[#64748B]">
                              {f.extension.toUpperCase()} ·{" "}
                              {formatBytes(f.fileSize)}
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          {f.inlineUrl && (
                            <a
                              href={f.inlineUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded-lg bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] ring-1 ring-slate-200 hover:bg-slate-50"
                            >
                              Ver
                            </a>
                          )}
                          <a
                            href={f.downloadUrl}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                          >
                            <Download className="h-3.5 w-3.5" />
                            Descargar
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {guide && (guide.toolName || guide.toolUrl) && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#BAE6FD] bg-[#EFF6FF]/60 p-4">
                  <div>
                    <p className="text-xs font-medium text-[#64748B]">
                      Dónde ocuparlo
                    </p>
                    <p className="text-sm font-bold text-[#0F172A]">
                      {guide.toolName || "Herramienta recomendada"}
                    </p>
                  </div>
                  {guide.toolUrl && (
                    <a
                      href={guide.toolUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                    >
                      Abrir {guide.toolName || "herramienta"}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              )}

              {guide?.summary && (
                <div>
                  <h4 className="mb-1 text-xs font-bold uppercase tracking-wide text-[#64748B]">
                    Descripción del ejemplo
                  </h4>
                  <p className="text-sm leading-relaxed text-[#334155]">
                    {guide.summary}
                  </p>
                </div>
              )}

              {steps.length > 0 && (
                <div>
                  <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wide text-[#64748B]">
                    Paso a paso
                  </h4>
                  <ol className="space-y-2">
                    {steps.map((step, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 text-sm text-[#0F172A]"
                      >
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-xs font-bold text-white">
                          {idx + 1}
                        </span>
                        <span className="pt-0.5 leading-relaxed">{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {guide?.promptExample && (
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
                      Prompt sugerido
                    </h4>
                    <button
                      type="button"
                      onClick={handleCopyPrompt}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
                    >
                      {copiedPrompt ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ¡Prompt copiado!
                        </>
                      ) : (
                        <>
                          <ClipboardCopy className="h-3.5 w-3.5" />
                          Copiar prompt
                        </>
                      )}
                    </button>
                  </div>
                  <div className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-900 p-4 font-mono text-xs leading-relaxed text-slate-100">
                    {guide.promptExample}
                  </div>
                </div>
              )}

              {images.length > 0 && (
                <div>
                  <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wide text-[#64748B]">
                    Imágenes de referencia (clic para ampliar)
                  </h4>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {images.map((img, idx) => (
                      <figure
                        key={idx}
                        className="overflow-hidden rounded-xl border border-slate-200 bg-[#F8FAFC]"
                      >
                        <button
                          type="button"
                          onClick={() => setLightboxIndex(idx)}
                          className="group relative block w-full overflow-hidden bg-slate-50 text-left focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={img.url}
                            alt={
                              img.caption || `Paso ${idx + 1} - ${resourceTitle}`
                            }
                            className="aspect-video w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                          />
                          <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-lg bg-slate-900/75 px-2 py-1 text-[11px] font-semibold text-white opacity-90 transition-opacity group-hover:opacity-100">
                            <ZoomIn className="h-3 w-3" />
                            {idx + 1}/{images.length}
                          </span>
                        </button>
                        {img.caption && (
                          <figcaption className="border-t border-slate-200/80 px-3 py-2 text-xs leading-relaxed text-[#334155]">
                            {img.caption}
                          </figcaption>
                        )}
                      </figure>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end border-t border-slate-100 bg-[#F8FAFC] px-6 py-3.5">
              <button
                type="button"
                onClick={() => {
                  setLightboxIndex(null);
                  setOpen(false);
                }}
                className="rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* In-modal Lightbox */}
      {open && lightboxIndex !== null && images[lightboxIndex] && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/90 p-4"
          onClick={() => setLightboxIndex(null)}
        >
          <button
            type="button"
            title="Cerrar visor"
            onClick={() => setLightboxIndex(null)}
            className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white backdrop-blur hover:bg-white/20"
          >
            <X className="h-6 w-6" />
          </button>

          {images.length > 1 && (
            <button
              type="button"
              title="Imagen anterior"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIndex(
                  (lightboxIndex - 1 + images.length) % images.length
                );
              }}
              className="absolute left-3 sm:left-6 rounded-full bg-white/15 p-2.5 text-white backdrop-blur hover:bg-white/25"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
          )}

          <div
            className="flex max-h-[88vh] max-w-5xl flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={images[lightboxIndex].url}
              alt={
                images[lightboxIndex].caption ||
                `Captura ${lightboxIndex + 1} - ${resourceTitle}`
              }
              className="max-h-[75vh] w-auto rounded-xl object-contain shadow-2xl"
            />
            {images[lightboxIndex].caption && (
              <p className="max-w-2xl rounded-xl bg-white/10 px-4 py-2 text-center text-sm leading-relaxed text-white backdrop-blur">
                {images[lightboxIndex].caption}
              </p>
            )}
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white">
              Imagen {lightboxIndex + 1} de {images.length}
            </span>
          </div>

          {images.length > 1 && (
            <button
              type="button"
              title="Imagen siguiente"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIndex((lightboxIndex + 1) % images.length);
              }}
              className="absolute right-3 sm:right-6 rounded-full bg-white/15 p-2.5 text-white backdrop-blur hover:bg-white/25"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          )}
        </div>
      )}
    </>
  );
}
