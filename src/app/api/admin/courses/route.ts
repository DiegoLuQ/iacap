import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { courseSchema } from "@/lib/validations/schemas";

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  const q = request.nextUrl.searchParams.get("q")?.trim() || "";
  const page = Math.max(1, Number(request.nextUrl.searchParams.get("page") || 1));
  const limit = Math.min(50, Math.max(1, Number(request.nextUrl.searchParams.get("limit") || 20)));

  const where = {
    deletedAt: null,
    ...(q ? { title: { contains: q } } : {}),
  };

  const [courses, total] = await Promise.all([
    prisma.course.findMany({
      where,
      orderBy: [{ position: "asc" }, { createdAt: "desc" }],
      skip: (page - 1) * limit,
      take: limit,
      include: {
        categories: {
          orderBy: { name: "asc" },
          select: { id: true, name: true, slug: true },
        },
        _count: {
          select: { levels: { where: { deletedAt: null } } },
        },
      },
    }),
    prisma.course.count({ where }),
  ]);

  return NextResponse.json({
    courses,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

export async function POST(request: NextRequest) {
  const csrfError = verifyCsrfOrigin(request);
  if (csrfError) return csrfError;

  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = courseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Datos inválidos.", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const existingSlug = await prisma.course.findUnique({
      where: { slug: parsed.data.slug },
    });
    if (existingSlug) {
      return NextResponse.json(
        { error: "Ya existe una capacitación con ese slug." },
        { status: 409 }
      );
    }

    const course = await prisma.course.create({
      data: {
        title: parsed.data.title,
        slug: parsed.data.slug,
        description: parsed.data.description,
        coverImage: parsed.data.coverImage || null,
        status: parsed.data.status,
        position: parsed.data.position,
        ...(parsed.data.categoryIds.length > 0
          ? {
              categories: {
                connect: parsed.data.categoryIds.map((id) => ({ id })),
              },
            }
          : {}),
      },
      include: {
        categories: {
          orderBy: { name: "asc" },
          select: { id: true, name: true, slug: true },
        },
      },
    });

    return NextResponse.json({ course }, { status: 201 });
  } catch (error) {
    console.error("Error en POST /api/admin/courses:", error);
    return NextResponse.json(
      { error: "Error al crear la capacitación." },
      { status: 500 }
    );
  }
}
