import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  GraduationCap,
  Info,
  Layers,
  Play,
  Sparkles,
  Users,
} from "lucide-react";
import Link from "next/link";
import { getPublishedCourses } from "@/server/repositories/public-catalog";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const courses = await getPublishedCourses();

  const benefits = [
    {
      icon: Sparkles,
      title: "Acceso libre y directo",
      description:
        "Todo el personal del establecimiento puede explorar cursos y descargar guías sin necesidad de crear cuentas ni contraseñas.",
    },
    {
      icon: Layers,
      title: "Aprendizaje por niveles",
      description:
        "Contenidos organizados desde fundamentos básicos hasta aplicaciones prácticas e integración institucional.",
    },
    {
      icon: Users,
      title: "Pensado para la comunidad escolar",
      description:
        "Ejemplos reales para docentes, asistentes de la educación, inspectoría, equipos administrativos y directivos.",
    },
    {
      icon: Clock,
      title: "A tu propio ritmo",
      description:
        "Lecciones breves y claras con recursos descargables para consultar cuando los necesites en tu jornada.",
    },
  ];

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-[#050E26]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/hero-ia.webp"
          alt="Capacitación en Inteligencia Artificial AiCap"
          className="absolute inset-0 h-full w-full object-cover object-[20%_center] md:object-center"
        />
        {/* Solo en móvil para legibilidad; en tablet/desktop completamente claro */}
        <div className="absolute inset-0 bg-[#050E26]/65 md:hidden" />

        <div className="relative mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-24">
          <div className="max-w-xl lg:max-w-[560px]">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white ring-1 ring-white/25 backdrop-blur-md sm:px-3.5 sm:text-xs">
              <GraduationCap className="h-4 w-4 shrink-0 text-[#38BDF8]" />
              Portal Institucional de Capacitación
            </span>

            <h1 className="mt-4 text-3xl font-extrabold leading-[1.15] tracking-tight text-white sm:mt-5 sm:text-4xl lg:text-5xl">
              Desarrolla habilidades con{" "}
              <span className="relative inline-block text-[#38BDF8]">
                Inteligencia Artificial
                <span className="absolute -bottom-1 left-0 h-1 w-full rounded-full bg-[#38BDF8]/70" />
              </span>{" "}
              para tu trabajo
            </h1>

            <p className="mt-4 text-sm leading-relaxed text-slate-200 sm:mt-5 sm:text-base lg:text-lg">
              Capacitaciones prácticas y actualizadas con las principales
              herramientas de IA. Aprende, aplica y mejora tu productividad en
              el ámbito educativo, administrativo y profesional.
            </p>

            {/* AI Tool Cards (logos ya incluyen borde y nombre) */}
            <div className="mt-6 flex max-w-md items-center gap-3 sm:mt-7 sm:gap-4">
              {[
                {
                  name: "ChatGPT",
                  logo: "/images/logos/chatgpt.webp",
                  href: "/herramientas/chatgpt",
                },
                {
                  name: "Gemini",
                  logo: "/images/logos/gemini.webp",
                  href: "/herramientas/gemini",
                },
                {
                  name: "Claude",
                  logo: "/images/logos/claude.webp",
                  href: "/herramientas/claude",
                },
              ].map((tool) => (
                <Link
                  key={tool.name}
                  href={tool.href}
                  title={`Ir a ${tool.name}`}
                  className="group block w-24 overflow-hidden rounded-2xl bg-[#050E26]/85 shadow-[0_0_24px_rgba(56,189,248,0.22)] backdrop-blur-md transition-transform hover:-translate-y-0.5 hover:scale-[1.03] sm:w-28"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={tool.logo}
                    alt={tool.name}
                    className="h-auto w-full object-contain"
                  />
                </Link>
              ))}
            </div>

            {/* CTAs */}
            <div className="mt-7 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5">
              <Link
                href="/capacitaciones"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-950/50 transition-colors hover:bg-[#1D4ED8] sm:w-auto"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Explorar capacitaciones
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#programas"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20 sm:w-auto"
              >
                <Info className="h-4 w-4 text-[#BAE6FD]" />
                Ver programas
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Cursos disponibles */}
      <section
        id="programas"
        className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-[#0F172A]">
              Capacitaciones disponibles
            </h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Selecciona una capacitación para revisar sus niveles, temas y
              materiales.
            </p>
          </div>
          <Link
            href="/capacitaciones"
            className="text-sm font-semibold text-[#2563EB] hover:underline"
          >
            Ver catálogo completo →
          </Link>
        </div>

        {courses.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-[#64748B]">
            Próximamente se publicarán nuevas capacitaciones en la plataforma.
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
                      <BookOpen className="h-12 w-12 text-[#38BDF8]" />
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-xs font-semibold text-[#2563EB]">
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
                  <h3 className="text-lg font-bold text-[#0F172A] group-hover:text-[#2563EB]">
                    {course.title}
                  </h3>
                  <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-[#64748B]">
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
      </section>

      {/* Beneficios */}
      <section className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold text-[#0F172A]">
              Diseñada para el trabajo real en establecimientos educacionales
            </h2>
            <p className="mt-2 text-sm text-[#64748B]">
              AiCap reúne guías prácticas, ejemplos aplicados y documentos
              descargables para acompañar la transformación digital de tu equipo.
            </p>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {benefits.map((b) => {
              const Icon = b.icon;
              return (
                <div
                  key={b.title}
                  className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6"
                >
                  <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-[#0F172A]">
                    {b.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
                    {b.description}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-12 rounded-2xl border border-[#BAE6FD] bg-[#EFF6FF] p-6 sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#2563EB]" />
                <div>
                  <h3 className="text-base font-bold text-[#0F172A]">
                    ¿Listo para comenzar tu capacitación?
                  </h3>
                  <p className="mt-1 text-sm text-[#64748B]">
                    Revisa los cursos disponibles y accede de inmediato a las
                    lecciones y materiales.
                  </p>
                </div>
              </div>
              <Link
                href="/capacitaciones"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
              >
                Ir al catálogo
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
