import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";

const bulkDeleteSchema = z.object({
  ids: z.array(z.string().min(1)).min(1, "Selecciona al menos un tema."),
});

export async function POST(request: NextRequest) {
  const csrfError = verifyCsrfOrigin(request);
  if (csrfError) return csrfError;

  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = bulkDeleteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Debes seleccionar al menos un tema para eliminar." },
        { status: 400 }
      );
    }

    const ids = Array.from(new Set(parsed.data.ids));
    const now = new Date();
    const suffix = Date.now();

    const deletedCount = await prisma.$transaction(async (tx) => {
      const topics = await tx.topic.findMany({
        where: { id: { in: ids }, deletedAt: null },
        include: {
          lessons: {
            where: { deletedAt: null },
            select: { id: true, slug: true },
          },
        },
      });

      const lessonIds = topics.flatMap((t) => t.lessons.map((l) => l.id));

      if (lessonIds.length > 0) {
        await tx.resource.updateMany({
          where: { lessonId: { in: lessonIds } },
          data: { lessonId: null },
        });

        for (const t of topics) {
          for (const l of t.lessons) {
            await tx.lesson.update({
              where: { id: l.id },
              data: {
                deletedAt: now,
                slug: `${l.slug}-deleted-${suffix}`,
              },
            });
          }
        }
      }

      for (const t of topics) {
        await tx.topic.update({
          where: { id: t.id },
          data: {
            deletedAt: now,
            slug: `${t.slug}-deleted-${suffix}`,
          },
        });
      }

      return topics.length;
    });

    return NextResponse.json({ ok: true, deletedCount });
  } catch (error) {
    console.error("Error en POST /api/admin/topics/bulk-delete:", error);
    return NextResponse.json(
      { error: "Error al eliminar los temas seleccionados." },
      { status: 500 }
    );
  }
}
