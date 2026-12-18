import { BookOpen, ClipboardCheck } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/ui/Logo";

export function PublicHeader({
  showEvaluations = false,
}: {
  showEvaluations?: boolean;
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Logo href="/" subtitle="Capacitación Institucional" />

        <nav className="flex items-center gap-1.5 sm:gap-4">
          <Link
            href="/"
            className="hidden rounded-lg px-3 py-2 text-sm font-medium text-[#0F172A] transition-colors hover:bg-[#EFF6FF] hover:text-[#2563EB] sm:inline-block"
          >
            Inicio
          </Link>
          <Link
            href="/capacitaciones"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-2.5 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#1D4ED8] sm:px-3.5 sm:text-sm"
          >
            <BookOpen className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            Capacitaciones
          </Link>
          {showEvaluations && (
            <Link
              href="/evaluaciones"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#EFF6FF] px-2.5 py-2 text-xs font-semibold text-[#2563EB] ring-1 ring-[#BAE6FD] transition-colors hover:bg-[#BAE6FD]/40 sm:px-3.5 sm:text-sm"
            >
              <ClipboardCheck className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              Evaluaciones
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
