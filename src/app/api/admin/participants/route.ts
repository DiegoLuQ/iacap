import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  const q = request.nextUrl.searchParams.get("q")?.trim() || "";
  const page = Math.max(1, Number(request.nextUrl.searchParams.get("page") || 1));
  const limit = Math.min(
    100,
    Math.max(1, Number(request.nextUrl.searchParams.get("limit") || 30))
  );

  const where = q
    ? {
        OR: [{ rut: { contains: q } }, { fullName: { contains: q } }],
      }
    : undefined;

  const [participants, total] = await Promise.all([
    prisma.participant.findMany({
      where,
      orderBy: { lastAccessAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        attempts: {
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            score: true,
            totalQuestions: true,
            createdAt: true,
            evaluation: {
              select: {
                id: true,
                title: true,
                level: true,
              },
            },
          },
        },
        lessonQuizzes: {
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            score: true,
            totalQuestions: true,
            passed: true,
            createdAt: true,
            lesson: {
              select: {
                id: true,
                title: true,
              },
            },
          },
        },
        repetitiveTasks: {
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            taskText: true,
            frequency: true,
            createdAt: true,
          },
        },
      },
    }),
    prisma.participant.count({ where }),
  ]);

  return NextResponse.json({
    participants,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
}
