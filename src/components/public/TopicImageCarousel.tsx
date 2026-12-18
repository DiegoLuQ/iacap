"use client";

import { ChevronLeft, ChevronRight, Images, X, ZoomIn } from "lucide-react";
import { useEffect, useState } from "react";
import { normalizeGuideImages } from "@/components/public/ResourceUsageButton";

export function TopicImageCarousel({
  topicTitle,
  gallery,
}: {
  topicTitle: string;
  gallery: unknown;
}) {
  const images = normalizeGuideImages(gallery);
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    if (!lightboxOpen || images.length === 0) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setLightboxOpen(false);
      } else if (e.key === "ArrowLeft") {
        setActiveIndex((prev) => (prev - 1 + images.length) % images.length);
      } else if (e.key === "ArrowRight") {
        setActiveIndex((prev) => (prev + 1) % images.length);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxOpen, images.length]);

  if (images.length === 0) return null;

  const safeIndex = activeIndex < images.length ? activeIndex : 0;
  const current = images[safeIndex];

  return (
    <>
      <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
            <Images className="h-4 w-4 text-[#2563EB]" />
            Galería visual ({images.length})
          </div>
          <span className="text-xs font-semibold text-[#64748B]">
            {safeIndex + 1} / {images.length}
          </span>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-950/5">
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            className="group relative block w-full focus:outline-none"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={current.url}
              alt={current.caption || `${topicTitle} - imagen ${safeIndex + 1}`}
              className="mx-auto max-h-[420px] w-full object-contain bg-slate-900/5"
            />
            <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-lg bg-slate-900/75 px-2.5 py-1 text-xs font-semibold text-white opacity-90 transition-opacity group-hover:opacity-100">
              <ZoomIn className="h-3.5 w-3.5" />
              Ampliar
            </span>
          </button>

          {images.length > 1 && (
            <>
              <button
                type="button"
                title="Anterior"
                onClick={() =>
                  setActiveIndex(
                    (safeIndex - 1 + images.length) % images.length
                  )
                }
                className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-[#0F172A] shadow-md backdrop-blur transition-colors hover:bg-white"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                title="Siguiente"
                onClick={() =>
                  setActiveIndex((safeIndex + 1) % images.length)
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-[#0F172A] shadow-md backdrop-blur transition-colors hover:bg-white"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}
        </div>

        {current.caption && (
          <p className="mt-3 rounded-xl border border-slate-200/80 bg-[#F8FAFC] px-4 py-2.5 text-sm leading-relaxed text-[#334155]">
            {current.caption}
          </p>
        )}

        {images.length > 1 && (
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
            {images.map((img, idx) => {
              const active = idx === safeIndex;
              return (
                <button
                  key={`${img.url}-${idx}`}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`relative h-14 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                    active
                      ? "border-[#2563EB] ring-2 ring-[#2563EB]/20"
                      : "border-transparent opacity-70 hover:opacity-100"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.url}
                    alt={img.caption || `Miniatura ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              );
            })}
          </div>
        )}
      </section>

      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            title="Cerrar visor"
            onClick={() => setLightboxOpen(false)}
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
                setActiveIndex(
                  (safeIndex - 1 + images.length) % images.length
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
              src={current.url}
              alt={current.caption || `${topicTitle} - imagen ${safeIndex + 1}`}
              className="max-h-[75vh] w-auto rounded-xl object-contain shadow-2xl"
            />
            {current.caption && (
              <p className="max-w-2xl rounded-xl bg-white/10 px-4 py-2 text-center text-sm leading-relaxed text-white backdrop-blur">
                {current.caption}
              </p>
            )}
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white">
              Imagen {safeIndex + 1} de {images.length}
            </span>
          </div>

          {images.length > 1 && (
            <button
              type="button"
              title="Imagen siguiente"
              onClick={(e) => {
                e.stopPropagation();
                setActiveIndex((safeIndex + 1) % images.length);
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
