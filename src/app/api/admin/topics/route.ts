import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { topicSchema } from "@/lib/validations/schemas";

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  const levelId = request.nextUrl.searchParams.get("levelId") || undefined;

  const topics = await prisma.topic.findMany({
    where: {
      deletedAt: null,
      ...(levelId ? { levelId } : {}),
      level: { deletedAt: null, course: { deletedAt: null } },
    },
    orderBy: [{ level: { position: "asc" } }, { position: "asc" }],
    include: {
      level: {
        select: {
          id: true,
          title: true,
          course: { select: { id: true, title: true } },
        },
      },
      _count: { select: { lessons: { where: { deletedAt: null } } } },
    },
  });

  return NextResponse.json({ topics });
}

export async function POST(request: NextRequest) {
  const csrfError = verifyCsrfOrigin(request);
  if (csrfError) return csrfError;

  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = topicSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Datos inválidos.", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const duplicate = await prisma.topic.findUnique({
      where: {
        levelId_slug: {
          levelId: parsed.data.levelId,
          slug: parsed.data.slug,
        },
      },
    });
    if (duplicate) {
      return NextResponse.json(
        { error: "Ya existe un tema con ese slug en este nivel." },
        { status: 409 }
      );
    }

    const topic = await prisma.topic.create({
      data: {
        levelId: parsed.data.levelId,
        title: parsed.data.title,
        slug: parsed.data.slug,
        description: parsed.data.description,
        coverImage: parsed.data.coverImage || null,
        gallery: parsed.data.gallery
          ? (parsed.data.gallery as Prisma.InputJsonValue)
          : Prisma.JsonNull,
        status: parsed.data.status,
        position: parsed.data.position,
      },
    });

    return NextResponse.json({ topic }, { status: 201 });
  } catch (error) {
    console.error("Error en POST /api/admin/topics:", error);
    return NextResponse.json(
      { error: "Error al crear el tema." },
      { status: 500 }
    );
  }
}
