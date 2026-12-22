"use client";

import { Download, ExternalLink, FileText, FolderOpen, Link2 } from "lucide-react";
import { useMemo, useState } from "react";
import { ResourceUsageButton } from "@/components/public/ResourceUsageButton";
import { buildResourceFiles } from "@/lib/resource-utils";
import { formatBytes } from "@/lib/utils";

export interface PublicCatalogResource {
  id: string;
  title: string;
  description: string | null;
  externalUrl: string | null;
  usageGuide?: unknown;
  resourceCategory?: string | null;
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
  category: string;
  categoryOrder: number;
  courseTitle: string;
  lessonTitle: string | null;
}

export function CatalogResourcesSection({
  resources,
}: {
  resources: PublicCatalogResource[];
}) {
  const categories = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of resources) {
      const prev = map.get(r.category);
      if (prev === undefined || r.categoryOrder < prev) {
        map.set(r.category, r.categoryOrder);
      }
    }
    return Array.from(map.entries())
      .sort((a, b) => a[1] - b[1])
      .map(([name]) => name);
  }, [resources]);

  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");

  const grouped = useMemo(() => {
    const visibleCategories =
      selectedCategory === "ALL"
        ? categories
        : categories.filter((c) => c === selectedCategory);

    return visibleCategories.map((cat) => ({
      category: cat,
      items: resources.filter((r) => r.category === cat),
    }));
  }, [categories, resources, selectedCategory]);

  return (
    <section className="mt-16 border-t border-slate-200 pt-12">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
            <FolderOpen className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-[#0F172A]">
              Recursos
            </h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Materiales descargables organizados por categoría (PDF, imágenes,
              documentos y guías).
            </p>
          </div>
        </div>

        {categories.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory("ALL")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                selectedCategory === "ALL"
                  ? "bg-[#2563EB] text-white"
                  : "bg-white text-[#0F172A] ring-1 ring-slate-200 hover:bg-slate-50"
              }`}
            >
              Todas ({resources.length})
            </button>
            {categories.map((cat) => {
              const count = resources.filter((r) => r.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    selectedCategory === cat
                      ? "bg-[#2563EB] text-white"
                      : "bg-white text-[#0F172A] ring-1 ring-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {cat} ({count})
                </button>
              );
            })}
          </div>
        )}
      </div>

      {resources.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <FolderOpen className="mx-auto mb-3 h-9 w-9 text-slate-300" />
          <p className="text-sm font-medium text-[#0F172A]">
            Aún no hay recursos publicados
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            Los archivos que subas en el panel administrativo asociados a un
            nivel publicado (por ejemplo, Básico) aparecerán aquí por categoría.
          </p>
        </div>
      ) : (
        <div className="space-y-10">
          {grouped.map((group) => (
            <div key={group.category}>
              <div className="mb-4 flex items-center gap-2">
                <span className="rounded-lg bg-[#EFF6FF] px-3 py-1 text-xs font-bold uppercase tracking-wide text-[#2563EB] ring-1 ring-[#BAE6FD]">
                  {group.category}
                </span>
                <span className="text-xs text-[#64748B]">
                  {group.items.length}{" "}
                  {group.items.length === 1 ? "recurso" : "recursos"}
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {group.items.map((res) => {
                  const resFiles = buildResourceFiles(res);
                  const isLink = Boolean(res.externalUrl);
                  const hasSingleFile =
                    !isLink && resFiles.length === 1 && res.extension !== "guide";
                  const hasMultipleFiles = !isLink && resFiles.length > 1;
                  const firstImage = resFiles.find((f) => Boolean(f.inlineUrl));
                  const isImage =
                    resFiles.length === 1 && Boolean(firstImage);
                  return (
                    <div
                      key={res.id}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-[#BAE6FD] hover:shadow-md"
                    >
                      <div className="flex items-start gap-3.5">
                        {firstImage ? (
                          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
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
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            {res.resourceCategory && (
                              <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                                {res.resourceCategory}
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

                      <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                        <span className="truncate text-[11px] text-[#64748B]">
                          {res.courseTitle}
                        </span>
                        <div className="flex flex-wrap shrink-0 items-center gap-2">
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
                              className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] ring-1 ring-slate-200 hover:bg-slate-50"
                            >
                              Ver
                            </a>
                          )}
                          {isLink && res.externalUrl ? (
                            <a
                              href={res.externalUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              Abrir enlace
                            </a>
                          ) : hasSingleFile && resFiles[0] ? (
                            <a
                              href={resFiles[0].downloadUrl}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
                            >
                              <Download className="h-3.5 w-3.5" />
                              Descargar
                            </a>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
