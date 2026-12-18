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
  const tool = await prisma.tool.findFirst({
    where: { id, deletedAt: null },
    include: {
      levels: {
        where: { deletedAt: null },
        select: { id: true },
      },
    },
  });

  if (!tool) {
    return NextResponse.json(
      { error: "Herramienta no encontrada." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    _instrucciones:
      "JSON exportado desde AiCap (Módulo Herramientas). Mantén toolId para actualizar esta herramienta al pegarlo en 'Pegar JSON', o quita toolId para crear una nueva.",
    toolId: tool.id,
    name: tool.name,
    slug: tool.slug,
    category: tool.category,
    description: tool.description,
    howToUse: tool.howToUse || "",
    url: tool.url,
    imageUrl: tool.imageUrl || "",
    videoUrl: tool.videoUrl || "",
    images: Array.isArray(tool.images) ? tool.images : [],
    content: tool.content || {
      type: "doc",
      content: [{ type: "paragraph", content: [{ type: "text", text: "" }] }],
    },
    status: tool.status,
    position: tool.position,
    levelIds: tool.levels.map((l) => l.id),
  });
}
