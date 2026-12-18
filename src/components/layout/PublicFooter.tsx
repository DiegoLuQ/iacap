import Link from "next/link";
import { Logo } from "@/components/ui/Logo";

export function PublicFooter({
  showEvaluations = false,
}: {
  showEvaluations?: boolean;
}) {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="space-y-2">
          <Logo href="/" subtitle="Plataforma de Aprendizaje" />
          <p className="max-w-md text-xs leading-relaxed text-[#64748B]">
            Espacio institucional diseñado para fortalecer las competencias en
            Inteligencia Artificial y herramientas digitales de docentes,
            asistentes de la educación, equipos administrativos y directivos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#64748B]">
          <Link href="/" className="hover:text-[#2563EB]">
            Inicio
          </Link>
          <Link href="/capacitaciones" className="hover:text-[#2563EB]">
            Catálogo de capacitaciones
          </Link>
          {showEvaluations && (
            <Link href="/evaluaciones" className="hover:text-[#2563EB]">
              Evaluaciones
            </Link>
          )}
        </div>
      </div>
      <div className="border-t border-slate-100 bg-[#F8FAFC] py-4 text-center text-xs text-[#64748B]">
        © {new Date().getFullYear()} AiCap · Plataforma Institucional de
        Capacitación.
      </div>
    </footer>
  );
}
