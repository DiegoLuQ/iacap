import { EvaluationLevel, PublishStatus } from "@prisma/client";
import { ArrowRight, ClipboardCheck, HelpCircle } from "lucide-react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Evaluaciones",
};

const LEVEL_ORDER: { key: EvaluationLevel; label: string; desc: string }[] = [
  {
    key: "BASICO",
    label: "Nivel Básico",
    desc: "Evaluaciones iniciales sobre fundamentos de Inteligencia Artificial y primeros pasos.",
  },
  {
    key: "NORMAL",
    label: "Nivel Normal",
    desc: "Evaluaciones intermedias sobre redacción de prompts y uso aplicado en el establecimiento.",
  },
  {
    key: "AVANZADO",
    label: "Nivel Avanzado",
    desc: "Evaluaciones sobre flujos de trabajo, automatización e integración institucional.",
  },
];

export default async function EvaluacionesPage() {
  const evaluations = await prisma.evaluation.findMany({
    where: {
      status: PublishStatus.PUBLISHED,
      deletedAt: null,
    },
    orderBy: [{ createdAt: "desc" }],
    include: {
      course: { select: { title: true } },
      _count: { select: { questions: true } },
    },
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-10 max-w-2xl">
        <span className="inline-flex items-center gap-2 rounded-full bg-[#EFF6FF] px-3.5 py-1 text-xs font-semibold text-[#2563EB] ring-1 ring-[#BAE6FD]">
          <ClipboardCheck className="h-3.5 w-3.5" />
          Evaluación de Aprendizajes
        </span>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#0F172A]">
          Evaluaciones por Nivel
        </h1>
        <p className="mt-2 text-base text-[#64748B]">
          Pon a prueba tus conocimientos. Cada respuesta correcta suma 1 punto y
          recibirás aclaraciones inmediatas si alguna respuesta es incorrecta.
        </p>
      </div>

      {evaluations.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <ClipboardCheck className="mx-auto mb-3 h-10 w-10 text-slate-300" />
          <p className="text-base font-medium text-[#0F172A]">
            No hay evaluaciones publicadas aún
          </p>
          <p className="mt-1 text-sm text-[#64748B]">
            Cuando el administrador publique evaluaciones en Básico, Normal o
            Avanzado aparecerán aquí.
          </p>
        </div>
      ) : (
        <div className="space-y-12">
          {LEVEL_ORDER.map((lvl) => {
            const items = evaluations.filter((e) => e.level === lvl.key);
            if (items.length === 0) return null;

            return (
              <section key={lvl.key}>
                <div className="mb-5 border-b border-slate-200 pb-3">
                  <h2 className="text-xl font-bold text-[#0F172A]">
                    {lvl.label}
                  </h2>
                  <p className="text-sm text-[#64748B]">{lvl.desc}</p>
                </div>

                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((ev) => (
                    <Link
                      key={ev.id}
                      href={`/evaluaciones/${ev.slug}`}
                      className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:border-[#BAE6FD] hover:shadow-md"
                    >
                      <div>
                        <div className="mb-3 flex items-center justify-between gap-2">
                          <span className="rounded-full bg-[#EFF6FF] px-3 py-0.5 text-xs font-semibold text-[#2563EB]">
                            {lvl.label}
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B]">
                            <HelpCircle className="h-3.5 w-3.5 text-[#2563EB]" />
                            {ev._count.questions}{" "}
                            {ev._count.questions === 1
                              ? "pregunta"
                              : "preguntas"}
                          </span>
                        </div>
                        <h3 className="text-lg font-bold text-[#0F172A] group-hover:text-[#2563EB]">
                          {ev.title}
                        </h3>
                        <p className="mt-2 line-clamp-3 text-sm text-[#64748B]">
                          {ev.description}
                        </p>
                      </div>

                      <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB]">
                        Rendir evaluación
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
