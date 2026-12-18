import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/utils";
import { courseCategorySchema } from "@/lib/validations/schemas";

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  const categories = await prisma.courseCategory.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: {
        select: { courses: true },
      },
    },
  });

  return NextResponse.json({ categories });
}

export async function POST(request: NextRequest) {
  const csrfError = verifyCsrfOrigin(request);
  if (csrfError) return csrfError;

  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = courseCategorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Nombre de categoría inválido.", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const name = parsed.data.name;
    const slug = slugify(name);
    if (!slug) {
      return NextResponse.json(
        { error: "No se pudo generar un identificador válido para la categoría." },
        { status: 400 }
      );
    }

    const existing = await prisma.courseCategory.findFirst({
      where: { OR: [{ slug }, { name }] },
    });
    if (existing) {
      return NextResponse.json(
        { error: `La categoría "${existing.name}" ya existe.` },
        { status: 409 }
      );
    }

    const category = await prisma.courseCategory.create({
      data: { name, slug },
    });

    return NextResponse.json({ category }, { status: 201 });
  } catch (error) {
    console.error("Error en POST /api/admin/course-categories:", error);
    return NextResponse.json(
      { error: "Error al crear la categoría." },
      { status: 500 }
    );
  }
}
