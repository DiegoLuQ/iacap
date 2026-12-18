import { ArrowRight, BookOpen } from "lucide-react";
import Link from "next/link";
import { CatalogResourcesSection } from "@/components/public/CatalogResourcesSection";
import { CatalogToolsSection } from "@/components/public/CatalogToolsSection";
import { RepetitiveTaskSection } from "@/components/public/RepetitiveTaskSection";
import { getCurrentParticipant } from "@/lib/participant";
import { prisma } from "@/lib/prisma";
import {
  getPublishedCatalogResources,
  getPublishedCourses,
  getPublishedTools,
} from "@/server/repositories/public-catalog";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Catálogo de Capacitaciones",
};

export default async function CapacitacionesPage() {
  const [courses, tools, resources, participant] = await Promise.all([
    getPublishedCourses(),
    getPublishedTools(),
    getPublishedCatalogResources(),
    getCurrentParticipant(),
  ]);

  const initialTasks = participant
    ? await prisma.repetitiveTask.findMany({
        where: { participantId: participant.id },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          taskText: true,
          frequency: true,
          createdAt: true,
        },
      })
    : [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-10 max-w-2xl">
        <h1 className="text-3xl font-extrabold tracking-tight text-[#0F172A]">
          Catálogo de Capacitaciones
        </h1>
        <p className="mt-2 text-base text-[#64748B]">
          Explora las capacitaciones institucionales disponibles, sus niveles y
          recursos de aprendizaje.
        </p>
      </div>

      {courses.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <BookOpen className="mx-auto mb-3 h-10 w-10 text-slate-300" />
          <p className="text-base font-medium text-[#0F172A]">
            No hay capacitaciones publicadas aún
          </p>
          <p className="mt-1 text-sm text-[#64748B]">
            Vuelve pronto para revisar los nuevos programas disponibles.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <Link
              key={course.id}
              href={`/capacitaciones/${course.slug}`}
              className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:border-[#BAE6FD] hover:shadow-md"
            >
              <div className="relative aspect-square w-full overflow-hidden bg-[#EFF6FF]">
                {course.coverImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={course.coverImage}
                    alt={course.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <BookOpen className="h-14 w-14 text-[#38BDF8]" />
                  </div>
                )}
              </div>
              <div className="flex flex-1 flex-col p-6">
                <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
                  <span className="inline-block w-fit rounded-full bg-[#EFF6FF] px-3 py-0.5 text-xs font-semibold text-[#2563EB]">
                    {course._count.levels}{" "}
                    {course._count.levels === 1 ? "nivel" : "niveles"}
                  </span>
                  {course.categories.map((cat) => (
                    <span
                      key={cat.id}
                      className="rounded-full border border-slate-200 bg-[#F8FAFC] px-2.5 py-0.5 text-xs font-medium text-[#475569]"
                    >
                      {cat.name}
                    </span>
                  ))}
                </div>
                <h2 className="text-lg font-bold text-[#0F172A] group-hover:text-[#2563EB]">
                  {course.title}
                </h2>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-[#64748B]">
                  {course.description}
                </p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB]">
                  Explorar capacitación
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      <CatalogToolsSection tools={tools} />

      <CatalogResourcesSection resources={resources} />

      {participant && (
        <RepetitiveTaskSection
          participantName={participant.fullName}
          initialTasks={initialTasks.map((t) => ({
            ...t,
            createdAt: t.createdAt.toISOString(),
          }))}
        />
      )}
    </div>
  );
}
