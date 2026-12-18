import { ArrowRight, ExternalLink, Sparkles, Wrench } from "lucide-react";
import Link from "next/link";

export interface PublicToolItem {
  id: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  howToUse: string | null;
  url: string;
  imageUrl: string | null;
}

export function CatalogToolsSection({ tools }: { tools: PublicToolItem[] }) {
  return (
    <section className="mt-16 border-t border-slate-200 pt-12">
      <div className="mb-6 flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
          <Wrench className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-[#0F172A]">
            Herramientas
          </h2>
          <p className="mt-1 text-sm text-[#64748B]">
            Plataformas de Inteligencia Artificial y herramientas digitales
            recomendadas para potenciar tu trabajo diario.
          </p>
        </div>
      </div>

      {tools.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Wrench className="mx-auto mb-3 h-9 w-9 text-slate-300" />
          <p className="text-sm font-medium text-[#0F172A]">
            Aún no hay herramientas publicadas
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            Las herramientas que publiques desde el panel administrativo
            aparecerán aquí.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map((tool) => (
            <div
              key={tool.id}
              className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:border-[#BAE6FD] hover:shadow-md"
            >
              <div>
                {tool.imageUrl && (
                  <Link href={`/herramientas/${tool.slug}`} className="block h-40 w-full bg-[#EFF6FF]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={tool.imageUrl}
                      alt={tool.name}
                      className="h-full w-full object-cover"
                    />
                  </Link>
                )}

                <div className="p-6">
                  <span className="inline-block rounded-full bg-[#EFF6FF] px-3 py-0.5 text-xs font-semibold text-[#2563EB]">
                    {tool.category}
                  </span>
                  <Link href={`/herramientas/${tool.slug}`}>
                    <h3 className="mt-3 text-lg font-bold text-[#0F172A] hover:text-[#2563EB]">
                      {tool.name}
                    </h3>
                  </Link>
                  <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
                    {tool.description}
                  </p>

                  {tool.howToUse && (
                    <div className="mt-4 rounded-xl border border-[#BAE6FD] bg-[#EFF6FF]/60 p-3 text-xs text-[#0F172A]">
                      <p className="mb-1 flex items-center gap-1 font-bold text-[#2563EB]">
                        <Sparkles className="h-3.5 w-3.5" />
                        Cómo usarla
                      </p>
                      <p className="line-clamp-3 leading-relaxed text-[#334155]">
                        {tool.howToUse}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 border-t border-slate-100 px-5 py-4">
                <Link
                  href={`/herramientas/${tool.slug}`}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#EFF6FF] px-3 py-2 text-xs font-semibold text-[#2563EB] ring-1 ring-[#BAE6FD] transition-colors hover:bg-[#BAE6FD]/40"
                >
                  Ver guía
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <a
                  href={tool.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
                >
                  Abrir
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
