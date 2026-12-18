import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { levelSchema } from "@/lib/validations/schemas";

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  const courseId = request.nextUrl.searchParams.get("courseId") || undefined;

  const levels = await prisma.level.findMany({
    where: {
      deletedAt: null,
      ...(courseId ? { courseId } : {}),
      course: { deletedAt: null },
    },
    orderBy: [{ course: { position: "asc" } }, { position: "asc" }],
    include: {
      course: { select: { id: true, title: true } },
      _count: { select: { topics: { where: { deletedAt: null } } } },
    },
  });

  return NextResponse.json({ levels });
}

export async function POST(request: NextRequest) {
  const csrfError = verifyCsrfOrigin(request);
  if (csrfError) return csrfError;

  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = levelSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Datos inválidos.", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const duplicate = await prisma.level.findUnique({
      where: {
        courseId_slug: {
          courseId: parsed.data.courseId,
          slug: parsed.data.slug,
        },
      },
    });
    if (duplicate) {
      return NextResponse.json(
        { error: "Ya existe un nivel con ese slug en esta capacitación." },
        { status: 409 }
      );
    }

    const level = await prisma.level.create({
      data: parsed.data,
      include: { course: { select: { id: true, title: true } } },
    });

    return NextResponse.json({ level }, { status: 201 });
  } catch (error) {
    console.error("Error en POST /api/admin/levels:", error);
    return NextResponse.json(
      { error: "Error al crear el nivel." },
      { status: 500 }
    );
  }
}
