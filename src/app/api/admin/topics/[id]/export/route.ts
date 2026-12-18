import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;

  const topic = await prisma.topic.findFirst({
    where: { id, deletedAt: null },
    include: {
      level: {
        select: {
          id: true,
          title: true,
          course: { select: { id: true, title: true } },
        },
      },
      lessons: {
        where: { deletedAt: null },
        orderBy: [{ position: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          title: true,
          slug: true,
          summary: true,
          imageUrl: true,
          targetAudience: true,
          learningObjectives: true,
          estimatedMinutes: true,
          position: true,
          status: true,
          content: true,
          activity: true,
          tools: true,
          miniQuiz: true,
        },
      },
    },
  });

  if (!topic) {
    return NextResponse.json({ error: "Tema no encontrado." }, { status: 404 });
  }

  return NextResponse.json({
    _instrucciones:
      "JSON exportado desde AiCap. Puedes analizar o modificar este tema y sus lecciones (manteniendo topicId y los id de lecciones existentes para actualizarlas, o agregando nuevas sin id) y pegarlo en 'Pegar JSON'. Para enlaces con palabra clave o URL en negrita usa marks: [{ type: 'bold' }, { type: 'link', attrs: { href: 'https://...' } }].",
    _contexto: {
      capacitacion: topic.level.course.title,
      nivel: topic.level.title,
    },
    topicId: topic.id,
    levelId: topic.levelId,
    title: topic.title,
    slug: topic.slug,
    description: topic.description,
    coverImage: topic.coverImage || "",
    gallery: Array.isArray(topic.gallery) ? topic.gallery : [],
    status: topic.status,
    position: topic.position,
    lessons: topic.lessons,
  });
}
