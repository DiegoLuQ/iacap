import { PublishStatus } from "@prisma/client";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EvaluationRunner } from "@/components/public/EvaluationRunner";
import { getCurrentParticipant } from "@/lib/participant";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const LEVEL_NAMES: Record<string, string> = {
  BASICO: "Básico",
  NORMAL: "Normal",
  AVANZADO: "Avanzado",
};

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default async function EvaluationDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const [evaluation, participant] = await Promise.all([
    prisma.evaluation.findFirst({
      where: {
        slug,
        status: PublishStatus.PUBLISHED,
        deletedAt: null,
      },
      include: {
        questions: {
          orderBy: { position: "asc" },
          select: {
            id: true,
            prompt: true,
            options: {
              orderBy: { position: "asc" },
              select: {
                id: true,
                text: true,
              },
            },
          },
        },
      },
    }),
    getCurrentParticipant(),
  ]);

  if (!evaluation) notFound();

  const randomizedQuestions = evaluation.questions.map((q) => ({
    ...q,
    options: shuffleArray(q.options),
  }));

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <nav className="mb-6 flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
        <Link href="/" className="hover:text-[#2563EB]">
          Inicio
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href="/evaluaciones" className="hover:text-[#2563EB]">
          Evaluaciones
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-[#0F172A]">{evaluation.title}</span>
      </nav>

      <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <span className="inline-block rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#2563EB]">
          Nivel {LEVEL_NAMES[evaluation.level] ?? evaluation.level}
        </span>
        <h1 className="mt-3 text-3xl font-extrabold text-[#0F172A]">
          {evaluation.title}
        </h1>
        <p className="mt-2 text-base text-[#64748B]">
          {evaluation.description}
        </p>
      </div>

      <EvaluationRunner
        slug={evaluation.slug}
        questions={randomizedQuestions}
        initialParticipant={
          participant
            ? { rut: participant.rut, fullName: participant.fullName }
            : null
        }
      />
    </div>
  );
}
